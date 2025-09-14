import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST() {
  try {
    // セッションCookieを削除
    const cookieStore = await cookies()
    cookieStore.set('session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    })
    
    return NextResponse.json({ ok: true })
  } catch (error: any) {
    console.error('ログアウトエラー:', error)
    return NextResponse.json(
      { error: 'logout_failed', message: error.message }, 
      { status: 500 }
    )
  }
}
