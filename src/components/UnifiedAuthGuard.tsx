'use client'

import React, { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useUnifiedAuth } from '@/contexts/UnifiedAuthContext'

interface AuthGuardProps {
  children: React.ReactNode
  requiredRole?: 'admin' | 'user'
  requiredPermissions?: string[]
  fallbackPath?: string
}

export default function UnifiedAuthGuard({ 
  children, 
  requiredRole,
  requiredPermissions = [],
  fallbackPath
}: AuthGuardProps) {
  const { user, userInfo, loading, isAdmin } = useUnifiedAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)

  useEffect(() => {
    const checkAuthorization = async () => {
      if (loading) return

      // ログインしていない場合
      if (!user || !userInfo) {
        const loginPath = pathname?.startsWith('/admin') ? '/admin/login' : '/tool/login'
        router.push(loginPath)
        return
      }

      // 役割チェック
      if (requiredRole && userInfo.role !== requiredRole) {
        const fallback = fallbackPath || (userInfo.role === 'admin' ? '/admin/dashboard' : '/tool')
        router.push(fallback)
        return
      }

      // 権限チェック
      if (requiredPermissions.length > 0) {
        const hasAllPermissions = requiredPermissions.every(permission => 
          userInfo.permissions.includes(permission)
        )
        
        if (!hasAllPermissions) {
          const fallback = fallbackPath || (userInfo.role === 'admin' ? '/admin/dashboard' : '/tool')
          router.push(fallback)
          return
        }
      }

      setIsAuthorized(true)
      setCheckingAuth(false)
    }

    checkAuthorization()
  }, [user, userInfo, loading, requiredRole, requiredPermissions, pathname, router, fallbackPath])

  // ローディング中
  if (loading || checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">認証中...</p>
        </div>
      </div>
    )
  }

  // 認証されていない場合
  if (!isAuthorized) {
    return null
  }

  return <>{children}</>
}

// 管理者専用ガード
export function AdminGuard({ children }: { children: React.ReactNode }) {
  return (
    <UnifiedAuthGuard requiredRole="admin" fallbackPath="/tool">
      {children}
    </UnifiedAuthGuard>
  )
}

// ユーザー専用ガード
export function UserGuard({ children }: { children: React.ReactNode }) {
  return (
    <UnifiedAuthGuard requiredRole="user" fallbackPath="/admin/dashboard">
      {children}
    </UnifiedAuthGuard>
  )
}

// 権限ベースガード
export function PermissionGuard({ 
  children, 
  permissions 
}: { 
  children: React.ReactNode
  permissions: string[]
}) {
  return (
    <UnifiedAuthGuard requiredPermissions={permissions}>
      {children}
    </UnifiedAuthGuard>
  )
}
