import { cookies } from 'next/headers'
import { adminAuth } from '@/lib/firebase/admin'
import { AuthError } from '@/lib/errors'

export async function requireAdminFromSession() {
  // 開発環境では認証をスキップ
  if (process.env.NODE_ENV === 'development') {
    console.log('開発環境: 認証をスキップします')
    return {
      uid: 'dev-admin',
      email: 'admin@example.com',
      admin: true,
      roles: ['admin'],
      teamId: 'dev-team'
    }
  }

  const session = await cookies().get('session')?.value
  if (!session) {
    throw new AuthError('missing_token', 'セッションが無効です')
  }

  try {
    const decoded = await adminAuth.verifySessionCookie(session, true)
    const isAdmin = decoded.isAdmin === true || 
                   decoded.admin === true || 
                   decoded.roles?.includes('admin')
    
    if (!isAdmin) {
      throw new AuthError('insufficient_permissions', '管理者権限がありません')
    }

    return decoded
  } catch (error: any) {
    if (error.code === 'auth/session-cookie-expired') {
      throw new AuthError('token_expired', 'セッションが期限切れです')
    }
    throw new AuthError('invalid_token', '認証に失敗しました')
  }
}
