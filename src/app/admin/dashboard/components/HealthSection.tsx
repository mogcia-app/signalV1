import React from 'react'
import { HealthData } from '../types/dashboard'

interface HealthSectionProps {
  data: HealthData | null
}

export function HealthSection({ data }: HealthSectionProps) {
  if (!data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-40 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'text-green-500 bg-green-100 dark:bg-green-900/30 dark:text-green-400'
      case 'warning':
        return 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'critical':
        return 'text-red-500 bg-red-100 dark:bg-red-900/30 dark:text-red-400'
      default:
        return 'text-gray-500 bg-gray-100 dark:bg-gray-900/30 dark:text-gray-400'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return '✅'
      case 'warning':
        return '⚠️'
      case 'critical':
        return '🚨'
      default:
        return '❓'
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
          <span className="text-red-500 mr-3">🏥</span>
          システムヘルスチェック
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          最終更新: {new Date(data.lastUpdated).toLocaleTimeString('ja-JP')}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* データベース */}
        <div className="bg-gradient-to-br from-red-50 to-rose-100 dark:from-red-900/20 dark:to-rose-800/20 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">データベース</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(data.database.status)}`}>
              {getStatusIcon(data.database.status)} {data.database.status}
            </span>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">接続数</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.database.connectionCount}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">応答時間</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.database.responseTime}ms
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">稼働率</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.database.uptime.toFixed(2)}%
              </span>
            </div>
            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-gray-600 dark:text-gray-400">使用容量</span>
                <span className="text-xs text-gray-900 dark:text-white">
                  {data.database.size.used}GB / {data.database.size.total}GB
                </span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${data.database.size.percentage}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* API */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">API</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(data.api.status)}`}>
              {getStatusIcon(data.api.status)} {data.api.status}
            </span>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">平均応答時間</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.api.averageResponseTime}ms
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">P95応答時間</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.api.p95ResponseTime}ms
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">成功率</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.api.successRate.toFixed(2)}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">リクエスト/分</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.api.requestsPerMinute}
              </span>
            </div>
          </div>
        </div>

        {/* ストレージ */}
        <div className="bg-gradient-to-br from-rose-50 to-pink-100 dark:from-rose-900/20 dark:to-pink-800/20 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">ストレージ</h3>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(data.storage.status)}`}>
              {getStatusIcon(data.storage.status)} {data.storage.status}
            </span>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">使用量</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.storage.total.used}GB / {data.storage.total.size}GB
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-purple-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${data.storage.total.percentage}%` }}
              ></div>
            </div>
            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">内訳</div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">データベース</span>
                  <span className="text-xs text-gray-900 dark:text-white">{data.storage.breakdown.database}GB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">ログ</span>
                  <span className="text-xs text-gray-900 dark:text-white">{data.storage.breakdown.logs}GB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">バックアップ</span>
                  <span className="text-xs text-gray-900 dark:text-white">{data.storage.breakdown.backups}GB</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* システム */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">システム</h3>
            <span className="text-orange-500">🖥️</span>
          </div>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">CPU使用率</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.system.cpu.usage}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">メモリ使用率</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.system.memory.usage}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">ディスク使用率</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.system.disk.usage}%
              </span>
            </div>
            <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
              <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">詳細</div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">CPUコア</span>
                  <span className="text-xs text-gray-900 dark:text-white">{data.system.cpu.cores}コア</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">メモリ</span>
                  <span className="text-xs text-gray-900 dark:text-white">{data.system.memory.used}GB / {data.system.memory.total}GB</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-gray-600 dark:text-gray-400">Swap</span>
                  <span className="text-xs text-gray-900 dark:text-white">{data.system.memory.swap.usage}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
