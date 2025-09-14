/**
 * セッション管理システム
 * セキュアなセッション管理とタイムアウト処理
 */

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'

export interface SessionData {
  uid: string
  email: string
  role: string
  loginTime: number
  lastActivity: number
  ipAddress: string
  userAgent: string
  sessionId: string
}

export interface SessionConfig {
  maxAge: number // セッション有効期限（ミリ秒）
  idleTimeout: number // アイドルタイムアウト（ミリ秒）
  refreshThreshold: number // リフレッシュ閾値（ミリ秒）
  secure: boolean // HTTPS必須
  httpOnly: boolean // JavaScriptからアクセス不可
  sameSite: 'strict' | 'lax' | 'none'
}

// デフォルトのセッション設定
export const SESSION_CONFIG: SessionConfig = {
  maxAge: 24 * 60 * 60 * 1000, // 24時間
  idleTimeout: 2 * 60 * 60 * 1000, // 2時間
  refreshThreshold: 30 * 60 * 1000, // 30分
  secure: process.env.NODE_ENV === 'production',
  httpOnly: true,
  sameSite: 'strict'
}

// 管理者用の厳格なセッション設定
export const ADMIN_SESSION_CONFIG: SessionConfig = {
  maxAge: 8 * 60 * 60 * 1000, // 8時間
  idleTimeout: 30 * 60 * 1000, // 30分
  refreshThreshold: 15 * 60 * 1000, // 15分
  secure: process.env.NODE_ENV === 'production',
  httpOnly: true,
  sameSite: 'strict'
}

// JWT秘密鍵（本番環境では環境変数から取得）
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production'
)

/**
 * セッションを作成する
 */
export async function createSession(
  sessionData: Omit<SessionData, 'loginTime' | 'lastActivity' | 'sessionId'>,
  config: SessionConfig = SESSION_CONFIG
): Promise<string> {
  const now = Date.now()
  const sessionId = generateSessionId()
  
  const fullSessionData: SessionData = {
    ...sessionData,
    loginTime: now,
    lastActivity: now,
    sessionId
  }
  
  const token = await new SignJWT(fullSessionData)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(new Date(now + config.maxAge))
    .setJti(sessionId)
    .sign(JWT_SECRET)
  
  return token
}

/**
 * セッションを検証する
 */
export async function verifySession(
  token: string,
  config: SessionConfig = SESSION_CONFIG
): Promise<{ valid: boolean; session?: SessionData; error?: string }> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    const sessionData = payload as unknown as SessionData
    
    const now = Date.now()
    
    // セッション有効期限チェック
    if (now > sessionData.loginTime + config.maxAge) {
      return { valid: false, error: 'session_expired' }
    }
    
    // アイドルタイムアウトチェック
    if (now > sessionData.lastActivity + config.idleTimeout) {
      return { valid: false, error: 'session_idle_timeout' }
    }
    
    return { valid: true, session: sessionData }
  } catch (error) {
    return { valid: false, error: 'invalid_session' }
  }
}

/**
 * セッションを更新する
 */
export async function updateSession(
  token: string,
  updates: Partial<SessionData>,
  config: SessionConfig = SESSION_CONFIG
): Promise<string | null> {
  const verification = await verifySession(token, config)
  
  if (!verification.valid || !verification.session) {
    return null
  }
  
  const updatedSession = {
    ...verification.session,
    ...updates,
    lastActivity: Date.now()
  }
  
  return await createSession(updatedSession, config)
}

/**
 * セッションを無効化する
 */
export function invalidateSession(token: string): void {
  // JWTはステートレスなので、クライアント側で削除する必要がある
  // 本番環境では、無効化されたトークンのブラックリストを管理する
}

/**
 * セッションIDを生成する
 */
function generateSessionId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * セッションクッキーを設定する
 */
export function setSessionCookie(
  response: NextResponse,
  token: string,
  config: SessionConfig = SESSION_CONFIG
): void {
  response.cookies.set('session', token, {
    maxAge: Math.floor(config.maxAge / 1000),
    secure: config.secure,
    httpOnly: config.httpOnly,
    sameSite: config.sameSite,
    path: '/'
  })
}

/**
 * セッションクッキーを削除する
 */
export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set('session', '', {
    maxAge: 0,
    secure: SESSION_CONFIG.secure,
    httpOnly: SESSION_CONFIG.httpOnly,
    sameSite: SESSION_CONFIG.sameSite,
    path: '/'
  })
}

/**
 * リクエストからセッションを取得する
 */
export async function getSessionFromRequest(
  req: NextRequest,
  config: SessionConfig = SESSION_CONFIG
): Promise<{ valid: boolean; session?: SessionData; error?: string }> {
  const token = req.cookies.get('session')?.value
  
  if (!token) {
    return { valid: false, error: 'no_session' }
  }
  
  return await verifySession(token, config)
}

/**
 * セッションの有効性をチェックし、必要に応じてリフレッシュする
 */
export async function checkAndRefreshSession(
  req: NextRequest,
  config: SessionConfig = SESSION_CONFIG
): Promise<{ 
  valid: boolean
  session?: SessionData
  newToken?: string
  error?: string
}> {
  const verification = await getSessionFromRequest(req, config)
  
  if (!verification.valid || !verification.session) {
    return verification
  }
  
  const now = Date.now()
  const timeSinceLastActivity = now - verification.session.lastActivity
  
  // リフレッシュが必要かチェック
  if (timeSinceLastActivity > config.refreshThreshold) {
    const newToken = await updateSession(
      req.cookies.get('session')?.value || '',
      { lastActivity: now },
      config
    )
    
    if (newToken) {
      return {
        valid: true,
        session: { ...verification.session, lastActivity: now },
        newToken
      }
    }
  }
  
  return verification
}

/**
 * セッションの統計情報を取得する
 */
export function getSessionStats(session: SessionData): {
  loginDuration: number
  idleDuration: number
  isIdle: boolean
  needsRefresh: boolean
} {
  const now = Date.now()
  const loginDuration = now - session.loginTime
  const idleDuration = now - session.lastActivity
  
  return {
    loginDuration,
    idleDuration,
    isIdle: idleDuration > SESSION_CONFIG.idleTimeout,
    needsRefresh: idleDuration > SESSION_CONFIG.refreshThreshold
  }
}

/**
 * セッションミドルウェア
 */
export function withSession(
  config: SessionConfig = SESSION_CONFIG,
  requireRole?: string
) {
  return async function sessionMiddleware(req: NextRequest) {
    const sessionCheck = await checkAndRefreshSession(req, config)
    
    if (!sessionCheck.valid) {
      return {
        success: false,
        error: sessionCheck.error,
        status: 401
      }
    }
    
    if (requireRole && sessionCheck.session?.role !== requireRole) {
      return {
        success: false,
        error: 'insufficient_permissions',
        status: 403
      }
    }
    
    return {
      success: true,
      session: sessionCheck.session,
      newToken: sessionCheck.newToken
    }
  }
}
