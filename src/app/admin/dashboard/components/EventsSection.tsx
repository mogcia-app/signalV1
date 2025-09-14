import React from 'react'
import { EventsData } from '../types/dashboard'

interface EventsSectionProps {
  data: EventsData | null
}

export function EventsSection({ data }: EventsSectionProps) {
  if (!data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-500 bg-red-100 dark:bg-red-900/30 dark:text-red-400'
      case 'high':
        return 'text-orange-500 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400'
      case 'medium':
        return 'text-yellow-500 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400'
      case 'low':
        return 'text-blue-500 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400'
      default:
        return 'text-gray-500 bg-gray-100 dark:bg-gray-900/30 dark:text-gray-400'
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '🚨'
      case 'high':
        return '⚠️'
      case 'medium':
        return '⚡'
      case 'low':
        return 'ℹ️'
      default:
        return '❓'
    }
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
          <span className="text-red-500 mr-3">📊</span>
          イベント・ログ
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          最終更新: {new Date(data.lastUpdated).toLocaleTimeString('ja-JP')}
        </div>
      </div>

      {/* サマリー統計 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            {data.summary.totalEvents}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">総イベント数</div>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-rose-100 dark:from-red-900/20 dark:to-rose-800/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            {data.summary.criticalEvents}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">クリティカル</div>
        </div>
        <div className="bg-gradient-to-br from-rose-50 to-pink-100 dark:from-rose-900/20 dark:to-pink-800/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">
            {data.summary.highEvents}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">高優先度</div>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">
            {data.summary.unresolvedEvents}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400">未解決</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* システムエラー */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <span className="text-red-500 mr-2">🚨</span>
            システムエラー
          </h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {data.systemErrors.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">✅</div>
                <p className="text-gray-500 dark:text-gray-400">エラーはありません</p>
              </div>
            ) : (
              data.systemErrors.map((error) => (
                <div
                  key={error.id}
                  className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">{getSeverityIcon(error.severity)}</span>
                      <span className="font-medium text-gray-900 dark:text-white text-sm">
                        {error.type}
                      </span>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(error.severity)}`}>
                      {error.severity}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                    {error.message}
                  </p>
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{new Date(error.timestamp).toLocaleString('ja-JP')}</span>
                    <span className={`px-2 py-1 rounded-full ${
                      error.resolved ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                      'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                    }`}>
                      {error.resolved ? '解決済み' : '未解決'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* セキュリティイベント */}
        <div className="bg-gradient-to-br from-rose-50 to-pink-100 dark:from-rose-900/20 dark:to-pink-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <span className="text-orange-500 mr-2">🔒</span>
            セキュリティイベント
          </h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {data.securityEvents.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">✅</div>
                <p className="text-gray-500 dark:text-gray-400">イベントはありません</p>
              </div>
            ) : (
              data.securityEvents.map((event) => (
                <div
                  key={event.id}
                  className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">{getSeverityIcon(event.severity)}</span>
                      <span className="font-medium text-gray-900 dark:text-white text-sm">
                        {event.type}
                      </span>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(event.severity)}`}>
                      {event.severity}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                    {event.description}
                  </p>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(event.timestamp).toLocaleString('ja-JP')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 設定変更 */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <span className="text-blue-500 mr-2">⚙️</span>
            設定変更
          </h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {data.configChanges.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">✅</div>
                <p className="text-gray-500 dark:text-gray-400">変更はありません</p>
              </div>
            ) : (
              data.configChanges.map((change) => (
                <div
                  key={change.id}
                  className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-medium text-gray-900 dark:text-white text-sm">
                      {change.type}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(change.timestamp).toLocaleString('ja-JP')}
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                    {change.description}
                  </p>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    変更者: {change.changedBy}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* メンテナンスイベント */}
        <div className="bg-gradient-to-br from-rose-50 to-pink-100 dark:from-rose-900/20 dark:to-pink-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center">
            <span className="text-green-500 mr-2">🔧</span>
            メンテナンスイベント
          </h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {data.maintenanceEvents.length === 0 ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-4xl mb-2">✅</div>
                <p className="text-gray-500 dark:text-gray-400">イベントはありません</p>
              </div>
            ) : (
              data.maintenanceEvents.map((event) => (
                <div
                  key={event.id}
                  className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-medium text-gray-900 dark:text-white text-sm">
                      {event.type}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {event.duration}分
                    </span>
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">
                    {event.description}
                  </p>
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(event.timestamp).toLocaleString('ja-JP')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
