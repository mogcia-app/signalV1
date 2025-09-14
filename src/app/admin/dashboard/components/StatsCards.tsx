import React from 'react'
import { DashboardStats } from '../types/dashboard'

interface StatsCardsProps {
  data: DashboardStats | null
}

export function StatsCards({ data }: StatsCardsProps) {
  if (!data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 animate-pulse">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded mb-2"></div>
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        ))}
      </div>
    )
  }

  const stats = [
    {
      title: '総ユーザー数',
      value: data.totalUsers.toLocaleString(),
      icon: '👥',
      color: 'from-red-500 to-rose-600',
      bgColor: 'from-red-50 to-rose-100 dark:from-red-900/20 dark:to-rose-800/20',
    },
    {
      title: '総チーム数',
      value: data.totalTeams.toLocaleString(),
      icon: '🏢',
      color: 'from-red-600 to-red-700',
      bgColor: 'from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20',
    },
    {
      title: '今月の新規ユーザー',
      value: data.newUsersThisMonth.toLocaleString(),
      icon: '📈',
      color: 'from-rose-500 to-pink-600',
      bgColor: 'from-rose-50 to-pink-100 dark:from-rose-900/20 dark:to-pink-800/20',
    },
    {
      title: 'アクティブユーザー',
      value: data.activeUsers.toLocaleString(),
      icon: '⚡',
      color: 'from-red-400 to-red-500',
      bgColor: 'from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {stats.map((stat, index) => (
        <div
          key={index}
          className={`bg-gradient-to-br ${stat.bgColor} rounded-2xl shadow-xl border border-white/20 dark:border-gray-700/50 p-6 hover:shadow-2xl transition-all duration-300 hover:scale-105`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`p-3 bg-gradient-to-br ${stat.color} rounded-xl`}>
              <span className="text-2xl">{stat.icon}</span>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                {stat.title}
              </p>
              <p className="text-3xl font-bold text-gray-900 dark:text-white">
                {stat.value}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
