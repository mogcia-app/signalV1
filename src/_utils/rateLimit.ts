interface RateLimitEntry {
  count: number
  resetTime: number
  blocked: boolean
  blockExpiry: number
}

const rateLimitStore = new Map<string, RateLimitEntry>()

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 100,
  windowMs: number = 60000,
  blockDuration: number = 300000 // 5分間ブロック
): boolean {
  const now = Date.now()
  const entry = rateLimitStore.get(identifier)

  // エントリが存在しない場合は新規作成
  if (!entry) {
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
      blocked: false,
      blockExpiry: 0
    })
    return true
  }

  // ブロック期間中かチェック
  if (entry.blocked && now < entry.blockExpiry) {
    console.log(`[RateLimit] ${identifier} はブロック中: ${Math.ceil((entry.blockExpiry - now) / 1000)}秒残り`)
    return false
  }

  // ブロック期間が終了した場合はブロック状態を解除
  if (entry.blocked && now >= entry.blockExpiry) {
    entry.blocked = false
    entry.count = 0
    entry.resetTime = now + windowMs
  }

  // ウィンドウがリセットされている場合はカウントをリセット
  if (now > entry.resetTime) {
    entry.count = 1
    entry.resetTime = now + windowMs
  } else {
    entry.count++
  }

  // 制限を超えた場合
  if (entry.count > maxRequests) {
    entry.blocked = true
    entry.blockExpiry = now + blockDuration
    
    console.log(`[RateLimit] ${identifier} をブロック: ${blockDuration / 1000}秒間`)
    
    // 古いエントリをクリーンアップ
    cleanupOldEntries()
    
    return false
  }

  return true
}

export function getRateLimitInfo(identifier: string): {
  remaining: number
  resetTime: number
  blocked: boolean
  blockExpiry: number
} | null {
  const entry = rateLimitStore.get(identifier)
  if (!entry) return null

  const now = Date.now()
  
  return {
    remaining: Math.max(0, 100 - entry.count),
    resetTime: entry.resetTime,
    blocked: entry.blocked && now < entry.blockExpiry,
    blockExpiry: entry.blockExpiry
  }
}

export function resetRateLimit(identifier: string): boolean {
  return rateLimitStore.delete(identifier)
}

// 古いエントリをクリーンアップ
function cleanupOldEntries(): void {
  const now = Date.now()
  const maxAge = 24 * 60 * 60 * 1000 // 24時間
  
  for (const [identifier, entry] of rateLimitStore.entries()) {
    if (now > entry.resetTime + maxAge) {
      rateLimitStore.delete(identifier)
    }
  }
}

// 定期的なクリーンアップ（5分ごと）
setInterval(cleanupOldEntries, 5 * 60 * 1000)

// メモリ使用量の監視
setInterval(() => {
  const size = rateLimitStore.size
  if (size > 10000) {
    console.warn(`[RateLimit] ストアサイズが大きすぎます: ${size}`)
    // 古いエントリを強制クリーンアップ
    cleanupOldEntries()
  }
}, 10 * 60 * 1000) // 10分ごと
