'use client'

import React, { memo, useMemo, useCallback, Suspense } from 'react'
import { LazyComponent, createLazyComponent } from '@/components/performance/LazyComponent'
import { OptimizedImage } from '@/lib/performance/imageOptimizer'
import { usePerformanceMonitor } from '@/lib/performance/performanceMonitor'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

// 遅延読み込み用のコンポーネント
const DashboardStats = createLazyComponent(
  () => import('./DashboardStats'),
  <LoadingSpinner size="md" text="統計読み込み中..." />
)

const RealtimeStats = createLazyComponent(
  () => import('./RealtimeStats'),
  <LoadingSpinner size="md" text="リアルタイム統計読み込み中..." />
)

const ChartSection = createLazyComponent(
  () => import('./ChartSection'),
  <LoadingSpinner size="lg" text="チャート読み込み中..." />
)

const ActivityFeed = createLazyComponent(
  () => import('./ActivityFeed'),
  <LoadingSpinner size="md" text="アクティビティ読み込み中..." />
)

const SystemAlerts = createLazyComponent(
  () => import('./SystemAlerts'),
  <LoadingSpinner size="md" text="アラート読み込み中..." />
)

interface PerformanceOptimizedDashboardProps {
  initialData?: any
  onDataUpdate?: (data: any) => void
}

function PerformanceOptimizedDashboardComponent({
  initialData,
  onDataUpdate
}: PerformanceOptimizedDashboardProps) {
  const { metrics, score, sendMetrics } = usePerformanceMonitor()

  // メモ化されたデータ処理
  const processedData = useMemo(() => {
    if (!initialData) return null

    return {
      stats: initialData.stats,
      charts: initialData.charts,
      activities: initialData.activities,
      alerts: initialData.alerts
    }
  }, [initialData])

  // メモ化されたコールバック
  const handleDataUpdate = useCallback((data: any) => {
    onDataUpdate?.(data)
  }, [onDataUpdate])

  const handleRefresh = useCallback(() => {
    // パフォーマンスメトリクスを送信
    sendMetrics()
    
    // データを更新
    window.location.reload()
  }, [sendMetrics])

  // パフォーマンススコアに基づく警告
  const performanceWarning = useMemo(() => {
    if (score < 50) {
      return {
        level: 'critical',
        message: 'パフォーマンスが低下しています。ページの読み込みが遅い可能性があります。',
        color: 'text-red-600 bg-red-50 border-red-200'
      }
    } else if (score < 70) {
      return {
        level: 'warning',
        message: 'パフォーマンスに改善の余地があります。',
        color: 'text-yellow-600 bg-yellow-50 border-yellow-200'
      }
    }
    return null
  }, [score])

  return (
    <div className="space-y-6">
      {/* パフォーマンス警告 */}
      {performanceWarning && (
        <div className={`p-4 rounded-lg border ${performanceWarning.color}`}>
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span className="font-medium">{performanceWarning.message}</span>
          </div>
        </div>
      )}

      {/* パフォーマンススコア表示 */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              パフォーマンススコア
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              現在のページのパフォーマンス状況
            </p>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-bold ${
              score >= 90 ? 'text-green-600' :
              score >= 70 ? 'text-yellow-600' :
              'text-red-600'
            }`}>
              {score}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              / 100
            </div>
          </div>
        </div>
        
        {/* パフォーマンスバー */}
        <div className="mt-4 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-500 ${
              score >= 90 ? 'bg-green-500' :
              score >= 70 ? 'bg-yellow-500' :
              'bg-red-500'
            }`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {/* メインコンテンツ */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 統計カード */}
        <LazyComponent
          fallback={<LoadingSpinner size="lg" text="統計読み込み中..." />}
          threshold={0.1}
        >
          <DashboardStats data={processedData?.stats} />
        </LazyComponent>

        {/* リアルタイム統計 */}
        <LazyComponent
          fallback={<LoadingSpinner size="lg" text="リアルタイム統計読み込み中..." />}
          threshold={0.1}
        >
          <RealtimeStats data={processedData?.realtime} />
        </LazyComponent>
      </div>

      {/* チャートセクション */}
      <LazyComponent
        fallback={<LoadingSpinner size="lg" text="チャート読み込み中..." />}
        threshold={0.2}
      >
        <ChartSection data={processedData?.charts} />
      </LazyComponent>

      {/* アクティビティフィード */}
      <LazyComponent
        fallback={<LoadingSpinner size="md" text="アクティビティ読み込み中..." />}
        threshold={0.3}
      >
        <ActivityFeed data={processedData?.activities} />
      </LazyComponent>

      {/* システムアラート */}
      <LazyComponent
        fallback={<LoadingSpinner size="md" text="アラート読み込み中..." />}
        threshold={0.4}
      >
        <SystemAlerts data={processedData?.alerts} />
      </LazyComponent>

      {/* パフォーマンスメトリクス詳細 */}
      {metrics && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            パフォーマンス詳細
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {metrics.lcp ? `${Math.round(metrics.lcp)}ms` : 'N/A'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">LCP</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {metrics.fid ? `${Math.round(metrics.fid)}ms` : 'N/A'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">FID</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {metrics.cls ? metrics.cls.toFixed(3) : 'N/A'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">CLS</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {metrics.fcp ? `${Math.round(metrics.fcp)}ms` : 'N/A'}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">FCP</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export const PerformanceOptimizedDashboard = memo(PerformanceOptimizedDashboardComponent)
