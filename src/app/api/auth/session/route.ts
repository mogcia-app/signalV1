import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { adminAuth } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const { idToken, expiresInMs = 2 * 60 * 60 * 1000 } = await req.json()
    
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development' && idToken === 'dev-token') {
      console.log('開発環境: セッション作成をスキップします')
      
      // 開発用のセッションCookieを作成
      const session = 'dev-session-token'
      
      // HttpOnly Cookieを設定
      const cookieStore = await cookies()
      cookieStore.set('session', session, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: Math.floor(expiresInMs / 1000),
      })
      
      return NextResponse.json({ 
        success: true, 
        message: '開発用セッションが作成されました',
        uid: 'dev-admin',
        email: 'admin@dev.local'
      })
    }
    
    if (!idToken) {
      return NextResponse.json({ error: 'missing_token' }, { status: 400 })
    }

    // IDトークンを検証
    const decoded = await adminAuth.verifyIdToken(idToken, true)
    
    // セッションCookieを作成
    const session = await adminAuth.createSessionCookie(idToken, { expiresIn: expiresInMs })

    // HttpOnly Cookieを設定
    const isProd = process.env.NODE_ENV === 'production'
    const cookieStore = await cookies()
    cookieStore.set('session', session, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.floor(expiresInMs / 1000),
    })

    return NextResponse.json({ ok: true, uid: decoded.uid })
  } catch (error: any) {
    console.error('セッション作成エラー:', error)
    return NextResponse.json(
      { error: 'session_creation_failed', message: error.message }, 
      { status: 500 }
    )
  }
}
