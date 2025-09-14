'use client'

import React, { useState, useEffect } from 'react'

interface MaintenanceStatus {
  maintenanceMode: boolean
  message: string | null
  estimatedEndTime: string | null
}

export default function MaintenanceModeGuard({ children }: { children: React.ReactNode }) {
  const [maintenanceStatus, setMaintenanceStatus] = useState<MaintenanceStatus>({
    maintenanceMode: false,
    message: null,
    estimatedEndTime: null
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkMaintenanceMode()
    
    // 30秒ごとにメンテナンスモードをチェック
    const interval = setInterval(checkMaintenanceMode, 30000)
    
    return () => clearInterval(interval)
  }, [])

  const checkMaintenanceMode = async () => {
    try {
      const response = await fetch('/api/tool/maintenance-check')
      const data = await response.json()
      setMaintenanceStatus(data)
    } catch (error) {
      console.error('Error checking maintenance mode:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">読み込み中...</p>
        </div>
      </div>
    )
  }

  if (maintenanceStatus.maintenanceMode) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md mx-auto text-center px-6">
          <div className="mb-8">
            <div className="mx-auto h-24 w-24 bg-yellow-100 rounded-full flex items-center justify-center mb-6">
              <svg className="h-12 w-12 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              メンテナンス中
            </h1>
            <p className="text-gray-600 mb-6">
              {maintenanceStatus.message || 'システムメンテナンス中です。しばらくお待ちください。'}
            </p>
            {maintenanceStatus.estimatedEndTime && (
              <p className="text-sm text-gray-500 mb-6">
                予定終了時刻: {new Date(maintenanceStatus.estimatedEndTime).toLocaleString('ja-JP')}
              </p>
            )}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-800">
                メンテナンス完了後、自動的にサービスが再開されます。
                <br />
                しばらくお待ちいただき、ありがとうございます。
              </p>
            </div>
          </div>
          
          <div className="flex justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200 flex items-center"
            >
              <svg className="h-5 w-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              再読み込み
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
