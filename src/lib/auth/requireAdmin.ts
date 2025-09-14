import { NextRequest } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

export interface AdminAuthResult {
  uid: string
  email: string
  role: string
}

export interface AuthError {
  error: 'missing_token' | 'invalid_token' | 'forbidden' | 'internal_error'
  message: string
  status: number
}

/**
 * 統一された管理者認証関数
 * すべてのAPIエンドポイントで使用する標準的な認証処理
 */
export async function requireAdmin(request: NextRequest): Promise<AdminAuthResult | AuthError> {
  try {
    // Authorizationヘッダーの取得
    const authHeader = request.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return {
        error: 'missing_token',
        message: '認証トークンが必要です',
        status: 401
      }
    }

    // IDトークンの抽出
    const idToken = authHeader.slice(7)
    if (!idToken) {
      return {
        error: 'missing_token',
        message: '認証トークンが無効です',
        status: 401
      }
    }

    // Firebase Admin SDKでトークンを検証
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    
    // 管理者権限の確認
    if (decodedToken.role !== 'admin') {
      return {
        error: 'forbidden',
        message: '管理者権限が必要です',
        status: 403
      }
    }

    // 成功時のレスポンス
    return {
      uid: decodedToken.uid,
      email: decodedToken.email || '',
      role: decodedToken.role
    }

  } catch (error: any) {
    console.error('認証エラー:', error)
    
    // Firebase認証エラーの分類
    if (error.code === 'auth/id-token-expired') {
      return {
        error: 'invalid_token',
        message: '認証トークンの有効期限が切れています',
        status: 401
      }
    }
    
    if (error.code === 'auth/invalid-id-token') {
      return {
        error: 'invalid_token',
        message: '無効な認証トークンです',
        status: 401
      }
    }

    // その他のエラー
    return {
      error: 'internal_error',
      message: '認証処理中にエラーが発生しました',
      status: 500
    }
  }
}

/**
 * 認証結果をNextResponseに変換するヘルパー関数
 */
export function createAuthErrorResponse(authError: AuthError) {
  return {
    error: authError.error,
    message: authError.message,
    status: authError.status
  }
}