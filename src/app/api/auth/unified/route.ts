import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { cookies } from 'next/headers'
import { rateLimiters } from '@/lib/security/rateLimiter'
import { createSession, setSessionCookie, ADMIN_SESSION_CONFIG } from '@/lib/security/sessionManager'
import { validatePassword, ADMIN_PASSWORD_POLICY } from '@/lib/security/passwordPolicy'
import { logger } from '@/lib/logger'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface AuthResult {
  success: boolean
  user: {
    uid: string
    email: string
    displayName: string
    role: 'admin' | 'user'
    permissions: string[]
  }
  token?: string
  sessionCookie?: string
}

export async function POST(req: NextRequest) {
  try {
    const { idToken, clientType = 'web' } = await req.json()
    
    if (!idToken) {
      return NextResponse.json({ error: 'Missing ID token' }, { status: 400 })
    }

    // IDトークンを検証
    const decodedToken = await adminAuth.verifyIdToken(idToken, true)
    const uid = decodedToken.uid

    // Firestoreからユーザー情報を取得
    const userDoc = await adminDb.collection('users').doc(uid).get()
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const userData = userDoc.data()
    
    // ユーザーの役割を決定（カスタムクレーム優先、次にFirestoreデータ）
    const customClaims = decodedToken
    const role = customClaims.role || userData?.role || 'user'
    
    // 権限を決定
    const permissions = getPermissions(role, userData)
    
    // ユーザー情報を構築
    const user = {
      uid,
      email: decodedToken.email || userData?.email,
      displayName: userData?.displayName || decodedToken.name,
      role,
      permissions
    }

    const result: AuthResult = {
      success: true,
      user
    }

    // クライアントタイプに応じて認証方式を選択
    if (clientType === 'admin') {
      // Admin側：セッションCookieを作成
      const sessionCookie = await adminAuth.createSessionCookie(idToken, {
        expiresIn: 2 * 60 * 60 * 1000 // 2時間
      })
      
      const cookieStore = await cookies()
      const isProd = process.env.NODE_ENV === 'production'
      
      cookieStore.set('session', sessionCookie, {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 2 * 60 * 60 // 2時間
      })
      
      result.sessionCookie = sessionCookie
    } else {
      // Tool側：JWTトークンを返す
      result.token = idToken
    }

    // 最終ログイン時刻を更新
    await adminDb.collection('users').doc(uid).update({
      lastLoginAt: new Date(),
      updatedAt: new Date()
    })

    return NextResponse.json(result)

  } catch (error: any) {
    console.error('統一認証エラー:', error)
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Token expired' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Authentication failed', message: error.message },
      { status: 500 }
    )
  }
}

// 権限を決定する関数
function getPermissions(role: string, userData: any): string[] {
  const basePermissions = ['read:profile']
  
  switch (role) {
    case 'admin':
      return [
        ...basePermissions,
        'read:all',
        'write:all',
        'admin:users',
        'admin:system',
        'admin:reports'
      ]
    case 'user':
      const permissions = [...basePermissions, 'read:own', 'write:own']
      
      // SNS権限を追加
      if (userData?.sns) {
        userData.sns.forEach((sns: string) => {
          permissions.push(`sns:${sns}`)
        })
      }
      
      return permissions
    default:
      return basePermissions
  }
}

// セッション検証用のGETエンドポイント
export async function GET(req: NextRequest) {
  try {
    const cookieStore = await cookies()
    const sessionCookie = cookieStore.get('session')?.value
    
    if (!sessionCookie) {
      return NextResponse.json({ error: 'No session' }, { status: 401 })
    }

    // セッションCookieを検証
    const decodedToken = await adminAuth.verifySessionCookie(sessionCookie, true)
    
    // ユーザー情報を取得
    const userDoc = await adminDb.collection('users').doc(decodedToken.uid).get()
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const userData = userDoc.data()
    const role = decodedToken.role || userData?.role || 'user'
    
    return NextResponse.json({
      success: true,
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email,
        displayName: userData?.displayName,
        role,
        permissions: getPermissions(role, userData)
      }
    })

  } catch (error: any) {
    console.error('セッション検証エラー:', error)
    return NextResponse.json({ error: 'Invalid session' }, { status: 401 })
  }
}
