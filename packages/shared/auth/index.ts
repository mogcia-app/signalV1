// 基本的な認証ロジック（共通部分のみ）
import { adminAuth } from '../../lib/firebase/admin'

export interface AuthResult {
  user: {
    uid: string
    email: string
    role: string
  }
  success: boolean
  error?: string
}

export async function verifyToken(idToken: string): Promise<AuthResult> {
  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    return {
      user: {
        uid: decodedToken.uid,
        email: decodedToken.email || '',
        role: decodedToken.role || 'user'
      },
      success: true
    }
  } catch (error) {
    return {
      user: { uid: '', email: '', role: 'user' },
      success: false,
      error: 'Invalid token'
    }
  }
}

export function extractTokenFromHeader(authHeader: string | null): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null
  }
  return authHeader.slice(7)
}
