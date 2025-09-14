'use client'

import React, { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import jwt from 'jsonwebtoken'

interface AdminAccessPayload {
  type: 'admin_access'
  teamId: string
  sns: string
  accessMode: 'view' | 'demo'
  adminUid: string
  adminEmail: string
  iat: number
  exp: number
}

interface AdminAccessGuardProps {
  children: React.ReactNode
  requiredSNS?: string
}

export default function AdminAccessGuard({ children, requiredSNS }: AdminAccessGuardProps) {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isValidAccess, setIsValidAccess] = useState(false)
  const [accessInfo, setAccessInfo] = useState<AdminAccessPayload | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkAdminAccess = () => {
      const accessToken = searchParams.get('admin_access')
      const teamId = searchParams.get('team')
      const mode = searchParams.get('mode')

      if (!accessToken || !teamId || !mode) {
        setLoading(false)
        return
      }

      try {
        // JWTトークンを検証
        const payload = jwt.verify(accessToken, process.env.NEXT_PUBLIC_JWT_SECRET || 'fallback-secret-for-development') as AdminAccessPayload

        // トークンの有効性チェック
        if (payload.type !== 'admin_access') {
          throw new Error('Invalid token type')
        }

        if (payload.exp < Math.floor(Date.now() / 1000)) {
          throw new Error('Token expired')
        }

        // SNSの一致チェック
        if (requiredSNS && payload.sns !== requiredSNS) {
          throw new Error('SNS mismatch')
        }

        setAccessInfo(payload)
        setIsValidAccess(true)

      } catch (error) {
        console.error('Admin access token validation failed:', error)
        setIsValidAccess(false)
      } finally {
        setLoading(false)
      }
    }

    checkAdminAccess()
  }, [searchParams, requiredSNS])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">アクセスを確認中...</p>
        </div>
      </div>
    )
  }

  if (!isValidAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">🚫</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            アクセスが無効です
          </h3>
          <p className="text-gray-600 mb-4">
            運営側アクセストークンが無効または期限切れです
          </p>
          <button
            onClick={() => router.push('/admin/teams')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            管理画面に戻る
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* 運営アクセスバナー */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
              <span className="text-sm">👨‍💼</span>
            </div>
            <div>
              <div className="font-semibold">運営側アクセス</div>
              <div className="text-sm opacity-90">
                {accessInfo?.accessMode === 'demo' ? 'デモモード' : '閲覧モード'} • 
                チーム: {searchParams.get('team')} • 
                管理者: {accessInfo?.adminEmail}
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm opacity-90">
              有効期限: {accessInfo?.exp ? new Date(accessInfo.exp * 1000).toLocaleString('ja-JP') : '不明'}
            </div>
            <button
              onClick={() => router.push('/admin/teams')}
              className="px-3 py-1 bg-white bg-opacity-20 rounded-md hover:bg-opacity-30 transition-colors"
            >
              管理画面に戻る
            </button>
          </div>
        </div>
      </div>

      {/* メインコンテンツ */}
      <div className="relative">
        {children}
      </div>

      {/* 運営アクセス時の制限表示 */}
      {accessInfo?.accessMode === 'view' && (
        <div className="fixed bottom-4 right-4 bg-yellow-100 border border-yellow-300 rounded-lg p-3 max-w-sm">
          <div className="flex items-start space-x-2">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="text-sm">
              <div className="font-medium text-yellow-800">閲覧モード</div>
              <div className="text-yellow-700">データの確認のみ可能です</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
