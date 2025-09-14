import React from 'react'
import { RealtimeStats } from '../types/dashboard'

interface RealtimeStatsProps {
  data: RealtimeStats | null
}

export function RealtimeStats({ data }: RealtimeStatsProps) {
  if (!data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const stats = [
    {
      title: 'アクティブユーザー',
      value: data.activeUsers.current,
      change: data.activeUsers.change,
      trend: data.activeUsers.trend,
      icon: '👥',
      color: data.activeUsers.trend === 'up' ? 'text-green-500' : 'text-red-500',
    },
    {
      title: 'CPU使用率',
      value: `${data.systemLoad.cpu}%`,
      status: data.systemLoad.status,
      icon: '💻',
      color: data.systemLoad.status === 'normal' ? 'text-green-500' : 
             data.systemLoad.status === 'warning' ? 'text-yellow-500' : 'text-red-500',
    },
    {
      title: 'メモリ使用率',
      value: `${data.systemLoad.memory}%`,
      status: data.systemLoad.status,
      icon: '🧠',
      color: data.systemLoad.status === 'normal' ? 'text-green-500' : 
             data.systemLoad.status === 'warning' ? 'text-yellow-500' : 'text-red-500',
    },
    {
      title: 'エラー率',
      value: data.errorRate.current,
      change: data.errorRate.change,
      trend: data.errorRate.trend,
      icon: '⚠️',
      color: data.errorRate.trend === 'down' ? 'text-green-500' : 'text-red-500',
    },
  ]

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
          <span className="text-red-500 mr-3">⚡</span>
          リアルタイム統計
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          最終更新: {new Date(data.lastUpdated).toLocaleTimeString('ja-JP')}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <div
            key={index}
            className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-900/20 dark:to-rose-900/20 rounded-xl p-4 hover:shadow-md transition-all duration-300"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-2xl">{stat.icon}</span>
              {stat.trend && (
                <span className={`text-sm font-medium ${stat.color}`}>
                  {stat.trend === 'up' ? '↗️' : '↘️'} {stat.change}
                </span>
              )}
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">
              {stat.value}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {stat.title}
            </div>
            {stat.status && (
              <div className={`text-xs font-medium mt-2 ${stat.color}`}>
                ステータス: {stat.status}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
