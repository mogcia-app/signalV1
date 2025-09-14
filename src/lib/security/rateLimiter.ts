/**
 * レート制限システム
 * ブルートフォース攻撃やDDoS攻撃を防ぐ
 */

import { NextRequest } from 'next/server'

export interface RateLimitConfig {
  windowMs: number // 時間窓（ミリ秒）
  maxRequests: number // 最大リクエスト数
  blockDurationMs?: number // ブロック期間（ミリ秒）
  skipSuccessfulRequests?: boolean // 成功したリクエストをスキップするか
  skipFailedRequests?: boolean // 失敗したリクエストをスキップするか
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetTime: number
  retryAfter?: number
}

// デフォルトのレート制限設定
export const RATE_LIMIT_CONFIGS = {
  // ログイン試行
  LOGIN: {
    windowMs: 15 * 60 * 1000, // 15分
    maxRequests: 5, // 5回まで
    blockDurationMs: 30 * 60 * 1000, // 30分ブロック
    skipSuccessfulRequests: true
  },
  
  // パスワードリセット
  PASSWORD_RESET: {
    windowMs: 60 * 60 * 1000, // 1時間
    maxRequests: 3, // 3回まで
    blockDurationMs: 2 * 60 * 60 * 1000, // 2時間ブロック
    skipSuccessfulRequests: true
  },
  
  // 管理者操作
  ADMIN_OPERATIONS: {
    windowMs: 60 * 1000, // 1分
    maxRequests: 30, // 30回まで
    blockDurationMs: 5 * 60 * 1000 // 5分ブロック
  },
  
  // 一般API
  API: {
    windowMs: 60 * 1000, // 1分
    maxRequests: 100, // 100回まで
    blockDurationMs: 5 * 60 * 1000 // 5分ブロック
  },
  
  // ファイルアップロード
  FILE_UPLOAD: {
    windowMs: 60 * 1000, // 1分
    maxRequests: 10, // 10回まで
    blockDurationMs: 10 * 60 * 1000 // 10分ブロック
  }
}

// メモリベースのレート制限ストア（本番環境ではRedis等を使用）
class RateLimitStore {
  private store = new Map<string, { count: number; resetTime: number; blockedUntil?: number }>()

  get(key: string): { count: number; resetTime: number; blockedUntil?: number } | null {
    const data = this.store.get(key)
    if (!data) return null

    const now = Date.now()
    
    // ブロック期間チェック
    if (data.blockedUntil && now < data.blockedUntil) {
      return data
    }
    
    // 時間窓リセット
    if (now >= data.resetTime) {
      this.store.delete(key)
      return null
    }
    
    return data
  }

  set(key: string, data: { count: number; resetTime: number; blockedUntil?: number }): void {
    this.store.set(key, data)
  }

  increment(key: string, windowMs: number, blockDurationMs?: number): RateLimitResult {
    const now = Date.now()
    const resetTime = now + windowMs
    const existing = this.get(key)
    
    if (existing) {
      // ブロック中の場合
      if (existing.blockedUntil && now < existing.blockedUntil) {
        return {
          allowed: false,
          remaining: 0,
          resetTime: existing.resetTime,
          retryAfter: Math.ceil((existing.blockedUntil - now) / 1000)
        }
      }
      
      // カウントを増加
      const newCount = existing.count + 1
      this.set(key, {
        count: newCount,
        resetTime: existing.resetTime,
        blockedUntil: existing.blockedUntil
      })
      
      return {
        allowed: true,
        remaining: Math.max(0, RATE_LIMIT_CONFIGS.API.maxRequests - newCount),
        resetTime: existing.resetTime
      }
    } else {
      // 新しいエントリ
      this.set(key, {
        count: 1,
        resetTime
      })
      
      return {
        allowed: true,
        remaining: RATE_LIMIT_CONFIGS.API.maxRequests - 1,
        resetTime
      }
    }
  }

  block(key: string, durationMs: number): void {
    const existing = this.get(key)
    if (existing) {
      existing.blockedUntil = Date.now() + durationMs
      this.set(key, existing)
    }
  }

  clear(key: string): void {
    this.store.delete(key)
  }

  // クリーンアップ（古いエントリを削除）
  cleanup(): void {
    const now = Date.now()
    for (const [key, data] of this.store.entries()) {
      if (now >= data.resetTime && (!data.blockedUntil || now >= data.blockedUntil)) {
        this.store.delete(key)
      }
    }
  }
}

const rateLimitStore = new RateLimitStore()

// 定期的なクリーンアップ（5分ごと）
setInterval(() => {
  rateLimitStore.cleanup()
}, 5 * 60 * 1000)

/**
 * レート制限をチェックする
 */
export function checkRateLimit(
  identifier: string,
  config: RateLimitConfig = RATE_LIMIT_CONFIGS.API
): RateLimitResult {
  const result = rateLimitStore.increment(identifier, config.windowMs, config.blockDurationMs)
  
  // 制限を超えた場合はブロック
  if (result.remaining < 0) {
    rateLimitStore.block(identifier, config.blockDurationMs || config.windowMs)
    return {
      allowed: false,
      remaining: 0,
      resetTime: result.resetTime,
      retryAfter: Math.ceil((config.blockDurationMs || config.windowMs) / 1000)
    }
  }
  
  return result
}

/**
 * リクエストから識別子を取得する
 */
export function getRateLimitIdentifier(req: NextRequest): string {
  // IPアドレスを基本識別子として使用
  const ip = req.ip || 
    req.headers.get('x-forwarded-for')?.split(',')[0] || 
    req.headers.get('x-real-ip') || 
    'unknown'
  
  // ユーザーエージェントも含める（より正確な識別）
  const userAgent = req.headers.get('user-agent') || 'unknown'
  
  return `${ip}:${userAgent.slice(0, 50)}`
}

/**
 * レート制限ミドルウェア
 */
export function withRateLimit(
  config: RateLimitConfig = RATE_LIMIT_CONFIGS.API
) {
  return function rateLimitMiddleware(req: NextRequest) {
    const identifier = getRateLimitIdentifier(req)
    const result = checkRateLimit(identifier, config)
    
    if (!result.allowed) {
      return {
        success: false,
        error: 'rate_limit_exceeded',
        message: 'リクエストが多すぎます。しばらく待ってから再試行してください。',
        retryAfter: result.retryAfter
      }
    }
    
    return {
      success: true,
      remaining: result.remaining,
      resetTime: result.resetTime
    }
  }
}

/**
 * 特定の操作用のレート制限
 */
export const rateLimiters = {
  login: withRateLimit(RATE_LIMIT_CONFIGS.LOGIN),
  passwordReset: withRateLimit(RATE_LIMIT_CONFIGS.PASSWORD_RESET),
  adminOperations: withRateLimit(RATE_LIMIT_CONFIGS.ADMIN_OPERATIONS),
  api: withRateLimit(RATE_LIMIT_CONFIGS.API),
  fileUpload: withRateLimit(RATE_LIMIT_CONFIGS.FILE_UPLOAD)
}

/**
 * レート制限の状態をリセット（管理者用）
 */
export function resetRateLimit(identifier: string): void {
  rateLimitStore.clear(identifier)
}

/**
 * レート制限の統計を取得（管理者用）
 */
export function getRateLimitStats(): {
  totalEntries: number
  blockedEntries: number
  activeEntries: number
} {
  const now = Date.now()
  let totalEntries = 0
  let blockedEntries = 0
  let activeEntries = 0
  
  for (const [key, data] of rateLimitStore['store'].entries()) {
    totalEntries++
    
    if (data.blockedUntil && now < data.blockedUntil) {
      blockedEntries++
    } else if (now < data.resetTime) {
      activeEntries++
    }
  }
  
  return {
    totalEntries,
    blockedEntries,
    activeEntries
  }
}
