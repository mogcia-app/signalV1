'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { ErrorBoundary } from '@/components/ux/ErrorBoundary'
import { ToastProvider } from '@/components/ux/ToastNotification'
import { useScrollRestoration } from '@/hooks/useScrollRestoration'

interface AdminLayoutProps {
  children: React.ReactNode
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const { user, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  
  // スクロール復元フックを使用
  useScrollRestoration()

  // ログインページの場合は認証チェックをスキップ
  const isLoginPage = pathname === '/admin/login'

  useEffect(() => {
    // ログインページの場合は認証チェックをスキップ
    if (isLoginPage) {
      setIsCheckingAuth(false)
      return
    }

    const checkAdminAuth = async () => {
      try {
        console.log('🔍 AdminLayout 認証チェック開始')
        
        if (!user) {
          console.log('❌ ユーザーが認証されていません')
          router.push('/admin/login')
          return
        }
        
        const idToken = await user.getIdToken()
        console.log('🔍 IDトークン取得成功:', idToken.slice(0, 20) + '...')
        
        // セッションの確認
        const response = await fetch('/api/auth/me', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
          }
        })

        console.log('🔍 /api/auth/me レスポンス:', {
          status: response.status,
          ok: response.ok
        })

        if (!response.ok) {
          // 認証されていない場合はログインページにリダイレクト
          console.log('❌ 認証に失敗しました')
          router.push('/admin/login')
          return
        }

        const data = await response.json()
        console.log('🔍 認証データ:', data)
        
        // 管理者権限の確認
        if (data.user?.role !== 'admin') {
          // 管理者権限がない場合はエラーページにリダイレクト
          console.log('❌ 管理者権限がありません')
          router.push('/admin/unauthorized')
          return
        }

        console.log('✅ 管理者認証成功')
        setIsCheckingAuth(false)
      } catch (error) {
        console.error('❌ Admin auth check failed:', error)
        router.push('/admin/login')
      }
    }

    if (!loading) {
      checkAdminAuth()
    }
  }, [user, loading, router, isLoginPage])

  // ログインページの場合は認証チェックをスキップ
  if (isLoginPage) {
    return (
      <ErrorBoundary>
        <ToastProvider>
          <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
            {children}
          </div>
        </ToastProvider>
      </ErrorBoundary>
    )
  }

  // ローディング中
  if (loading || isCheckingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <LoadingSpinner size="lg" text="認証確認中..." />
          <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
            管理者権限を確認しています...
          </p>
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <ToastProvider>
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
          {children}
        </div>
      </ToastProvider>
    </ErrorBoundary>
  )
}
