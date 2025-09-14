import React from 'react'

interface AnalysisSectionProps {
  data: {
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    avgEngagementRate: string
    followers: number
    newFollowers: number
    bestTime: string
    topPostType: string
    topHashtag: string
    weeklyData?: Array<{
      week: string
      posts: number
      engagementRate: number
      likes: number
      comments: number
      saves: number
    }>
    dailyData?: Array<{
      day: string
      posts: number
      engagementRate: number
    }>
    timeSlotData?: Array<{
      timeSlot: string
      posts: number
      avgEngagementRate: number
      avgSaveRate: number
    }>
  }
}

export default function AnalysisSection({ data }: AnalysisSectionProps) {
  // グラフ用のデータ
  const chartData = {
    postTypes: [
      { type: 'フィード', count: Math.floor(data.totalPosts * 0.6), color: 'bg-blue-500' },
      { type: 'リール', count: Math.floor(data.totalPosts * 0.3), color: 'bg-green-500' },
      { type: 'ストーリー', count: Math.floor(data.totalPosts * 0.1), color: 'bg-purple-500' }
    ],
    engagementBreakdown: [
      { type: 'いいね', count: data.totalLikes, color: 'bg-red-500' },
      { type: 'コメント', count: data.totalComments, color: 'bg-blue-500' },
      { type: '保存', count: data.totalSaves, color: 'bg-green-500' }
    ]
  }

  // 週別データの準備
  const weeklyData = data.weeklyData || [
    { week: '第1週', posts: 3, engagementRate: 8.2, likes: 120, comments: 15, saves: 25 },
    { week: '第2週', posts: 4, engagementRate: 9.1, likes: 140, comments: 18, saves: 30 },
    { week: '第3週', posts: 2, engagementRate: 7.8, likes: 95, comments: 12, saves: 20 },
    { week: '第4週', posts: 3, engagementRate: 8.9, likes: 130, comments: 16, saves: 28 }
  ]

  // 時間帯別データの準備
  const timeSlotData = data.timeSlotData || [
    { timeSlot: '6-9時', posts: 2, avgEngagementRate: 6.5, avgSaveRate: 1.2 },
    { timeSlot: '9-12時', posts: 3, avgEngagementRate: 7.8, avgSaveRate: 1.8 },
    { timeSlot: '12-15時', posts: 4, avgEngagementRate: 8.9, avgSaveRate: 2.1 },
    { timeSlot: '15-18時', posts: 2, avgEngagementRate: 9.2, avgSaveRate: 2.3 },
    { timeSlot: '18-21時', posts: 5, avgEngagementRate: 10.1, avgSaveRate: 2.8 },
    { timeSlot: '21-24時', posts: 3, avgEngagementRate: 8.7, avgSaveRate: 2.2 }
  ]

  // 最大値を計算（グラフのスケール用）
  const maxEngagementRate = Math.max(...weeklyData.map(w => w.engagementRate))
  const maxPosts = Math.max(...weeklyData.map(w => w.posts))
  const maxTimeEngagement = Math.max(...timeSlotData.map(t => t.avgEngagementRate))

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6">📊 分析セクション</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* グラフ分析 */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">📈 投稿タイプ別分析</h3>
          <div className="space-y-4">
            {chartData.postTypes.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-4 h-4 rounded-full ${item.color}`}></div>
                  <span className="text-slate-600 dark:text-slate-400">{item.type}</span>
                </div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{item.count}件</span>
              </div>
            ))}
          </div>
          
          <div className="mt-6">
            <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 mb-3">エンゲージメント内訳</h4>
            <div className="space-y-3">
              {chartData.engagementBreakdown.map((item, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 rounded-full ${item.color}`}></div>
                    <span className="text-slate-600 dark:text-slate-400">{item.type}</span>
                  </div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{item.count.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* パフォーマンス分析 */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">💡 パフォーマンス分析</h3>
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-4 border border-blue-200 dark:border-blue-700">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-600 dark:text-slate-400">フォロワー数</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{data.followers.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">新規フォロワー</span>
                <span className="font-semibold text-green-600 dark:text-green-400">+{data.newFollowers}</span>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-4 border border-green-200 dark:border-green-700">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-600 dark:text-slate-400">平均エンゲージメント率</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{data.avgEngagementRate}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">総投稿数</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{data.totalPosts}件</span>
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-700">
              <div className="flex justify-between items-center mb-2">
                <span className="text-slate-600 dark:text-slate-400">最適投稿時間</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{data.bestTime}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600 dark:text-slate-400">人気投稿タイプ</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{data.topPostType}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* データ可視化セクション */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-6">📈 データ可視化</h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 週別エンゲージメント率推移 */}
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-6">
            <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 mb-4">📊 週別エンゲージメント率推移</h4>
            <div className="space-y-3">
              {weeklyData.map((week, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm text-slate-600 dark:text-slate-400 w-12">{week.week}</span>
                    <div className="w-32 bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(week.engagementRate / maxEngagementRate) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 w-12 text-right">
                    {week.engagementRate}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 時間帯別パフォーマンスヒートマップ */}
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-6">
            <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 mb-4">🔥 時間帯別パフォーマンス</h4>
            <div className="grid grid-cols-2 gap-2">
              {timeSlotData.map((slot, index) => (
                <div key={index} className="text-center">
                  <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">{slot.timeSlot}</div>
                  <div 
                    className={`h-8 rounded-lg flex items-center justify-center text-xs font-semibold ${
                      slot.avgEngagementRate >= 9 ? 'bg-green-500 text-white' :
                      slot.avgEngagementRate >= 8 ? 'bg-yellow-500 text-white' :
                      slot.avgEngagementRate >= 7 ? 'bg-orange-500 text-white' :
                      'bg-red-500 text-white'
                    }`}
                    style={{ 
                      opacity: 0.3 + (slot.avgEngagementRate / maxTimeEngagement) * 0.7 
                    }}
                  >
                    {slot.avgEngagementRate}%
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{slot.posts}件</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 投稿タイプ別円グラフ風表示 */}
        <div className="mt-6 bg-slate-50 dark:bg-slate-700/50 rounded-xl p-6">
          <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 mb-4">🥧 投稿タイプ別割合</h4>
          <div className="flex items-center justify-center space-x-8">
            {chartData.postTypes.map((type, index) => {
              const percentage = (type.count / data.totalPosts) * 100
              return (
                <div key={index} className="text-center">
                  <div className="relative w-24 h-24 mb-2">
                    <div 
                      className={`w-24 h-24 rounded-full ${type.color} flex items-center justify-center text-white font-bold text-lg`}
                      style={{ 
                        background: `conic-gradient(${type.color.replace('bg-', '')} 0deg ${percentage * 3.6}deg, #e5e7eb 0deg)`
                      }}
                    >
                      {Math.round(percentage)}%
                    </div>
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">{type.type}</div>
                  <div className="text-xs text-slate-500">{type.count}件</div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 週別投稿数とパフォーマンスの相関 */}
        <div className="mt-6 bg-slate-50 dark:bg-slate-700/50 rounded-xl p-6">
          <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 mb-4">📈 週別投稿数とパフォーマンス</h4>
          <div className="space-y-4">
            {weeklyData.map((week, index) => (
              <div key={index} className="flex items-center space-x-4">
                <div className="w-16 text-sm text-slate-600 dark:text-slate-400">{week.week}</div>
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="w-20 text-xs text-slate-500">投稿数</div>
                    <div className="flex-1 bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(week.posts / maxPosts) * 100}%` }}
                      />
                    </div>
                    <div className="w-8 text-xs text-slate-600 dark:text-slate-400">{week.posts}件</div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 text-xs text-slate-500">エンゲージ</div>
                    <div className="flex-1 bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className="bg-green-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(week.engagementRate / maxEngagementRate) * 100}%` }}
                      />
                    </div>
                    <div className="w-8 text-xs text-slate-600 dark:text-slate-400">{week.engagementRate}%</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* インサイト */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">🔍 インサイト</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
            <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">人気ハッシュタグ</h4>
            <p className="text-slate-600 dark:text-slate-400">#{data.topHashtag}</p>
          </div>
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
            <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">今月の成果</h4>
            <p className="text-slate-600 dark:text-slate-400">
              {data.newFollowers > 0 ? `+${data.newFollowers}人のフォロワー獲得` : 'フォロワー数に変化なし'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
