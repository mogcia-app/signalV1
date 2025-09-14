import React from 'react'

interface TimeAnalysisProps {
  timeSlotData: Array<{
    time: string
    posts: number
    engagement: string
  }>
}

export default function TimeAnalysis({ timeSlotData }: TimeAnalysisProps) {
  // 時間帯データをエンゲージメント率でソート
  const sortedByEngagement = [...timeSlotData].sort((a, b) => parseFloat(b.engagement) - parseFloat(a.engagement))
  
  // 投稿数でソート
  const sortedByPosts = [...timeSlotData].sort((a, b) => b.posts - a.posts)
  
  // 最大値を取得（グラフのスケール用）
  const maxPosts = Math.max(...timeSlotData.map(t => t.posts))
  const maxEngagement = Math.max(...timeSlotData.map(t => parseFloat(t.engagement)))
  
  // 総投稿数と平均エンゲージメント率を計算
  const totalPosts = timeSlotData.reduce((sum, t) => sum + t.posts, 0)
  const avgEngagement = (timeSlotData.reduce((sum, t) => sum + parseFloat(t.engagement), 0) / timeSlotData.length).toFixed(1)

  // 時間帯を時間に変換する関数
  const timeToNumber = (timeStr: string): number => {
    const [start] = timeStr.split('-')
    const [hour] = start.split(':')
    return parseInt(hour)
  }

  // 時間帯をカテゴリに分類
  const categorizeTimeSlot = (timeStr: string): { category: string; color: string } => {
    const hour = timeToNumber(timeStr)
    if (hour >= 6 && hour < 12) return { category: '朝', color: 'from-yellow-400 to-orange-400' }
    if (hour >= 12 && hour < 18) return { category: '昼', color: 'from-blue-400 to-cyan-400' }
    if (hour >= 18 && hour < 22) return { category: '夕方', color: 'from-purple-400 to-pink-400' }
    return { category: '夜', color: 'from-indigo-400 to-purple-400' }
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6">⏰ 投稿時間帯分析</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 時間帯別パフォーマンス */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">時間帯別パフォーマンス</h3>
          
          <div className="space-y-3">
            {timeSlotData.map((timeSlot, index) => {
              const category = categorizeTimeSlot(timeSlot.time)
              const engagementRate = parseFloat(timeSlot.engagement)
              
              return (
                <div key={timeSlot.time} className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-700/50 dark:to-slate-600/50 rounded-lg p-4 border border-slate-200 dark:border-slate-600">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <span className="text-lg font-bold text-slate-800 dark:text-slate-200">{timeSlot.time}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium bg-gradient-to-r ${category.color} text-white`}>
                        {category.category}
                      </span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {timeSlot.posts}件
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {engagementRate}% エンゲージメント
                      </div>
                    </div>
                  </div>
                  
                  {/* 投稿数のバーグラフ */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">投稿数</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {timeSlot.posts}件
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className={`bg-gradient-to-r ${category.color} h-2 rounded-full transition-all duration-500`}
                        style={{ width: `${maxPosts > 0 ? (timeSlot.posts / maxPosts) * 100 : 0}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  {/* エンゲージメント率のバーグラフ */}
                  <div className="space-y-2 mt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">エンゲージメント率</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {engagementRate}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${(engagementRate / maxEngagement) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 時間帯統計とインサイト */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">時間帯統計</h3>
          
          {/* 統計サマリー */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
              <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">総投稿数</div>
              <div className="text-2xl font-bold text-blue-800 dark:text-blue-200 mt-1">
                {totalPosts}件
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4 border border-green-200 dark:border-green-700">
              <div className="text-sm text-green-600 dark:text-green-400 font-medium">平均エンゲージメント率</div>
              <div className="text-2xl font-bold text-green-800 dark:text-green-200 mt-1">
                {avgEngagement}%
              </div>
            </div>
          </div>
          
          {/* ベストタイム */}
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 mb-6">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">🏆 ベストタイム</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">最もエンゲージメント率が高い</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {sortedByEngagement[0]?.time} ({sortedByEngagement[0]?.engagement}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">最も投稿が多い</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {sortedByPosts[0]?.time} ({sortedByPosts[0]?.posts}件)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">最も投稿が少ない</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {sortedByPosts[sortedByPosts.length - 1]?.time} ({sortedByPosts[sortedByPosts.length - 1]?.posts}件)
                </span>
              </div>
            </div>
          </div>
          
          {/* 時間帯別カテゴリ分析 */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4 border border-purple-200 dark:border-purple-700 mb-6">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">📊 時間帯カテゴリ分析</h4>
            <div className="space-y-2">
              {['朝', '昼', '夕方', '夜'].map(category => {
                const categoryData = timeSlotData.filter(t => categorizeTimeSlot(t.time).category === category)
                const categoryPosts = categoryData.reduce((sum, t) => sum + t.posts, 0)
                const categoryEngagement = categoryData.length > 0 
                  ? (categoryData.reduce((sum, t) => sum + parseFloat(t.engagement), 0) / categoryData.length).toFixed(1)
                  : '0.0'
                
                return (
                  <div key={category} className="flex items-center justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">{category}</span>
                    <div className="flex items-center space-x-4">
                      <span className="font-medium text-slate-800 dark:text-slate-200">{categoryPosts}件</span>
                      <span className="text-slate-500 dark:text-slate-400">{categoryEngagement}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          
          {/* 改善提案 */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-lg p-4 border border-orange-200 dark:border-orange-700">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">💡 改善提案</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-start space-x-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-slate-600 dark:text-slate-400">
                  {sortedByEngagement[0]?.time}の投稿を増やす
                </span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-slate-600 dark:text-slate-400">
                  エンゲージメント率の低い時間帯の投稿を見直す
                </span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-slate-600 dark:text-slate-400">
                  投稿スケジュールを最適化する
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
