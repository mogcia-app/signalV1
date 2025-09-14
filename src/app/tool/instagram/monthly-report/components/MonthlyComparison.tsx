import React from 'react'

interface MonthlyComparisonProps {
  current: {
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    totalReach: number
    totalImpressions: number
    avgEngagementRate: string
    followers: number
    newFollowers: number
  }
  previous: {
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    totalReach: number
    totalImpressions: number
    avgEngagementRate: string
    followers: number
    newFollowers: number
  }
}

export default function MonthlyComparison({ current, previous }: MonthlyComparisonProps) {
  // 増減率を計算する関数
  const calculateChangeRate = (current: number, previous: number): { rate: number; isPositive: boolean } => {
    if (previous === 0) return { rate: 0, isPositive: true }
    const rate = ((current - previous) / previous) * 100
    return { rate: Math.abs(rate), isPositive: rate >= 0 }
  }

  // エンゲージメント率の比較
  const engagementChange = calculateChangeRate(
    parseFloat(current.avgEngagementRate),
    parseFloat(previous.avgEngagementRate)
  )

  const metrics = [
    {
      label: '総投稿数',
      current: current.totalPosts,
      previous: previous.totalPosts,
      unit: '件'
    },
    {
      label: '総いいね数',
      current: current.totalLikes,
      previous: previous.totalLikes,
      unit: ''
    },
    {
      label: '総コメント数',
      current: current.totalComments,
      previous: previous.totalComments,
      unit: ''
    },
    {
      label: '総保存数',
      current: current.totalSaves,
      previous: previous.totalSaves,
      unit: ''
    },
    {
      label: '総リーチ',
      current: current.totalReach,
      previous: previous.totalReach,
      unit: ''
    },
    {
      label: '総インプレッション',
      current: current.totalImpressions,
      previous: previous.totalImpressions,
      unit: ''
    },
    {
      label: 'エンゲージメント率',
      current: parseFloat(current.avgEngagementRate),
      previous: parseFloat(previous.avgEngagementRate),
      unit: '%',
      isDecimal: true
    },
    {
      label: 'フォロワー数',
      current: current.followers,
      previous: previous.followers,
      unit: ''
    },
    {
      label: '新規フォロワー',
      current: current.newFollowers,
      previous: previous.newFollowers,
      unit: ''
    }
  ]

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6">📊 前月比較</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.map((metric, index) => {
          const change = calculateChangeRate(metric.current, metric.previous)
          const displayCurrent = metric.isDecimal ? metric.current.toFixed(1) : metric.current.toLocaleString()
          const displayPrevious = metric.isDecimal ? metric.previous.toFixed(1) : metric.previous.toLocaleString()
          
          return (
            <div key={index} className="bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700/50 dark:to-slate-600/50 rounded-xl p-6 border border-slate-200 dark:border-slate-600">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-medium text-slate-600 dark:text-slate-400">{metric.label}</h3>
                <div className={`flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-medium ${
                  change.isPositive 
                    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
                    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                }`}>
                  <span>{change.isPositive ? '↗' : '↘'}</span>
                  <span>{change.rate.toFixed(1)}%</span>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-slate-800 dark:text-slate-200">
                    {displayCurrent}{metric.unit}
                  </span>
                </div>
                
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  前月: {displayPrevious}{metric.unit}
                </div>
                
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">変化量</span>
                  <span className={`font-medium ${
                    change.isPositive 
                      ? 'text-green-600 dark:text-green-400' 
                      : 'text-red-600 dark:text-red-400'
                  }`}>
                    {change.isPositive ? '+' : '-'}
                    {metric.isDecimal 
                      ? (metric.current - metric.previous).toFixed(1)
                      : (metric.current - metric.previous).toLocaleString()
                    }{metric.unit}
                  </span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      
      {/* サマリー */}
      <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">📈 今月のハイライト</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">最も成長した指標</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {metrics.reduce((max, metric) => {
                  const change = calculateChangeRate(metric.current, metric.previous)
                  const maxChange = calculateChangeRate(max.current, max.previous)
                  return change.rate > maxChange.rate ? metric : max
                }).label}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">エンゲージメント率</span>
              <span className={`font-medium ${
                engagementChange.isPositive 
                  ? 'text-green-600 dark:text-green-400' 
                  : 'text-red-600 dark:text-red-400'
              }`}>
                {engagementChange.isPositive ? '+' : '-'}{engagementChange.rate.toFixed(1)}%
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">投稿頻度</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {current.totalPosts > previous.totalPosts ? '増加' : '減少'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600 dark:text-slate-400">フォロワー成長</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                +{current.newFollowers}人
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
