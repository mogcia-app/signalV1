'use client'

import React from 'react'
import AdminLayout from '../components/AdminLayout'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useDashboardData } from './hooks/useDashboardData'
import { StatsCards } from './components/StatsCards'
import { RealtimeStats } from './components/RealtimeStats'
import { AlertsSection } from './components/AlertsSection'
import { PerformanceSection } from './components/PerformanceSection'
import { HealthSection } from './components/HealthSection'
import { EventsSection } from './components/EventsSection'

export default function DashboardPage() {
  const { data, loading, error, refetch } = useDashboardData()

  if (loading) {
    return (
      <ProtectedRoute>
        <AdminLayout title="ダッシュボード">
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500 mx-auto mb-4"></div>
              <p className="text-gray-600 dark:text-gray-400">ダッシュボードを読み込み中...</p>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    )
  }

  if (error) {
    return (
      <ProtectedRoute>
        <AdminLayout title="ダッシュボード">
          <div className="min-h-screen flex items-center justify-center">
            <div className="text-center">
              <div className="text-red-500 text-6xl mb-4">⚠️</div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                エラーが発生しました
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                {error}
              </p>
              <button
                onClick={refetch}
                className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors duration-200"
              >
                再試行
              </button>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <AdminLayout title="ダッシュボード">
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-rose-100 dark:from-gray-900 dark:via-red-900/20 dark:to-rose-900/20 p-6">
          {/* 背景装飾 */}
          <div className="fixed inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-red-400/20 to-rose-600/20 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-pink-400/20 to-red-600/20 rounded-full blur-3xl"></div>
          </div>

          <div className="relative z-10">
            {/* ヘッダー */}
            <div className="mb-8">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
                    ダッシュボード
                  </h1>
                  <p className="text-gray-600 dark:text-gray-400">
                    システムの状況と統計情報を確認できます
                  </p>
                </div>
                <button
                  onClick={refetch}
                  className="px-6 py-3 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 hover:from-red-600 hover:to-rose-700 self-start lg:self-auto"
                >
                  <span className="flex items-center">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    データを更新
                  </span>
                </button>
              </div>
            </div>

            {/* 統計カード */}
            <StatsCards data={data?.stats || null} />

            {/* リアルタイム統計 */}
            <RealtimeStats data={data?.realtime || null} />

            {/* アラート・通知 */}
            <AlertsSection data={data?.alerts || null} />

            {/* パフォーマンス監視 */}
            <PerformanceSection data={data?.performance || null} />

            {/* システムヘルスチェック */}
            <HealthSection data={data?.health || null} />

            {/* イベント・ログ */}
            <EventsSection data={data?.events || null} />

          </div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  )
}