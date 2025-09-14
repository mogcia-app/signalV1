'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import AuthLoading from './ui/AuthLoading'
import ReloadLoading from './ui/ReloadLoading'

interface ProtectedRouteProps {
  children: React.ReactNode
  requireAdmin?: boolean
}

export default function ProtectedRoute({ children, requireAdmin = true }: ProtectedRouteProps) {
  const { user, loading, isReloading } = useAuth()
  const router = useRouter()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    const checkAuthorization = async () => {
      try {
        console.log('[ProtectedRoute] 認証チェック開始')
        
        // 開発環境では認証をスキップ
        if (process.env.NODE_ENV === 'development') {
          console.log('[ProtectedRoute] 開発環境のため認証をスキップ')
          setIsAuthorized(true)
          setCheckingAuth(false)
          setAuthError(null)
          return
        }
        
        // Firebase Authの状態を確認
        if (!user) {
          console.log('[ProtectedRoute] ユーザーが認証されていません')
          setIsAuthorized(false)
          setCheckingAuth(false)
          setAuthError('ログインが必要です。')
          setTimeout(() => {
            router.push('/admin/login')
          }, 100)
          return
        }
        
        console.log('[ProtectedRoute] Firebase Authユーザー確認')
        
        try {
          const idToken = await user.getIdToken(true)
          console.log('[ProtectedRoute] IDトークン取得成功')
          
          // Authorizationヘッダーで認証チェック
          const response = await fetch('/api/auth/me', {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${idToken}`,
              'Content-Type': 'application/json'
            }
          })

          console.log('[ProtectedRoute] /api/auth/me レスポンス:', {
            status: response.status,
            ok: response.ok
          })

          if (response.ok) {
            console.log('[ProtectedRoute] 認証成功')
            setIsAuthorized(true)
            setCheckingAuth(false)
            setAuthError(null)
            return
          } else {
            console.log('[ProtectedRoute] 認証失敗:', response.status)
          }
        } catch (tokenError) {
          console.error('[ProtectedRoute] IDトークン取得エラー:', tokenError)
        }

        // 認証失敗
        console.log('[ProtectedRoute] 認証失敗 - ログインページへリダイレクト')
        setIsAuthorized(false)
        setCheckingAuth(false)
        setAuthError('認証に失敗しました。再度ログインしてください。')
        
        // 少し待ってからリダイレクト（UIの更新を待つ）
        setTimeout(() => {
          router.push('/admin/login')
        }, 100)
        
      } catch (error) {
        console.error('[ProtectedRoute] 認証チェックエラー:', error)
        setIsAuthorized(false)
        setCheckingAuth(false)
        setAuthError('認証チェック中にエラーが発生しました。')
        
        setTimeout(() => {
          router.push('/admin/login')
        }, 100)
      }
    }

    if (!loading) {
      checkAuthorization()
    }
  }, [user, loading, router])

  // リロード中は特別な表示
  if (isReloading) {
    return <ReloadLoading message="認証を確認中..." />
  }

  // ローディング中は何も表示しない
  if (loading || checkingAuth) {
    return <AuthLoading message="認証確認中..." />
  }

  // 認証エラーがある場合はエラーメッセージを表示
  if (authError) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-red-50 to-pink-100 dark:from-gray-900 dark:via-red-900/20 dark:to-pink-900/20 flex items-center justify-center z-50">
        {/* 背景装飾 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-red-400/20 to-pink-600/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-orange-400/20 to-red-600/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="relative z-10 text-center space-y-6">
          {/* エラーアイコン */}
          <div className="flex justify-center">
            <div className="p-4 bg-gradient-to-br from-red-500 to-pink-600 rounded-full shadow-lg">
              <svg className="h-12 w-12 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>

          {/* エラーメッセージ */}
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">認証エラー</h2>
            <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 dark:border-gray-700/50 p-6 max-w-md mx-auto">
              <p className="text-gray-700 dark:text-gray-300 font-medium">{authError}</p>
            </div>
            <p className="text-gray-600 dark:text-gray-400">ログインページにリダイレクトしています...</p>
          </div>

          {/* ローディングアニメーション */}
          <div className="flex justify-center space-x-1">
            <div className="h-2 w-2 bg-red-500 rounded-full animate-bounce"></div>
            <div className="h-2 w-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="h-2 w-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    )
  }

  // 開発環境では認証をスキップ（認証チェック完了後）
  if (process.env.NODE_ENV === 'development') {
    return <>{children}</>
  }

  // 未認証の場合は何も表示しない（リダイレクト中）
  if (!isAuthorized) {
    return null
  }

  return <>{children}</>
}
