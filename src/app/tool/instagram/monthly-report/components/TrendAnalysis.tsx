import React from 'react'

interface TrendAnalysisProps {
  weeklyData: Array<{
    week: number
    posts: number
    likes: number
    comments: number
    reach: number
  }>
  dailyData: Array<{
    day: number
    posts: number
    likes: number
    comments: number
    reach: number
  }>
}

export default function TrendAnalysis({ weeklyData, dailyData }: TrendAnalysisProps) {
  // 週別データの最大値を取得（グラフのスケール用）
  const maxWeeklyLikes = Math.max(...weeklyData.map(w => w.likes))
  const maxWeeklyReach = Math.max(...weeklyData.map(w => w.reach))
  
  // 日別データの最大値を取得
  const maxDailyLikes = Math.max(...dailyData.map(d => d.likes))
  const maxDailyReach = Math.max(...dailyData.map(d => d.reach))

  // 週別の平均を計算
  const weeklyAverages = {
    posts: (weeklyData.reduce((sum, w) => sum + w.posts, 0) / weeklyData.length).toFixed(1),
    likes: Math.round(weeklyData.reduce((sum, w) => sum + w.likes, 0) / weeklyData.length),
    comments: Math.round(weeklyData.reduce((sum, w) => sum + w.comments, 0) / weeklyData.length),
    reach: Math.round(weeklyData.reduce((sum, w) => sum + w.reach, 0) / weeklyData.length)
  }

  // 日別の投稿日数を計算
  const activeDays = dailyData.filter(d => d.posts > 0).length
  const totalDays = dailyData.length

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6">📈 トレンド分析</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 週別パフォーマンス */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">週別パフォーマンス</h3>
          
          <div className="space-y-4">
            {weeklyData.map((week, index) => (
              <div key={week.week} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-400">第{week.week}週</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    投稿: {week.posts}件 | いいね: {week.likes.toLocaleString()}
                  </span>
                </div>
                
                {/* いいね数のバーグラフ */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">いいね数</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{week.likes.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${(week.likes / maxWeeklyLikes) * 100}%` }}
                    ></div>
                  </div>
                </div>
                
                {/* リーチ数のバーグラフ */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">リーチ数</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">{week.reach.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-green-500 to-green-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${(week.reach / maxWeeklyReach) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          {/* 週別サマリー */}
          <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">週別平均</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">投稿数</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">{weeklyAverages.posts}件</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">いいね数</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">{weeklyAverages.likes.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">コメント数</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">{weeklyAverages.comments.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">リーチ数</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">{weeklyAverages.reach.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 日別パフォーマンス */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">日別パフォーマンス</h3>
          
          {/* 日別グラフ（簡易版） */}
          <div className="space-y-2 mb-6">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span>いいね数の推移</span>
              <span>最大: {maxDailyLikes.toLocaleString()}</span>
            </div>
            <div className="flex items-end space-x-1 h-32 bg-slate-50 dark:bg-slate-700/50 rounded-lg p-2">
              {dailyData.map((day, index) => (
                <div key={day.day} className="flex flex-col items-center flex-1">
                  <div 
                    className="w-full bg-gradient-to-t from-blue-500 to-blue-400 rounded-sm transition-all duration-300 hover:from-blue-600 hover:to-blue-500"
                    style={{ height: `${(day.likes / maxDailyLikes) * 100}%` }}
                    title={`${day.day}日: ${day.likes}いいね`}
                  ></div>
                  {day.posts > 0 && (
                    <div className="w-1 h-1 bg-orange-500 rounded-full mt-1" title="投稿日"></div>
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>1日</span>
              <span>15日</span>
              <span>30日</span>
            </div>
          </div>
          
          {/* 日別統計 */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
                <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">投稿頻度</div>
                <div className="text-2xl font-bold text-blue-800 dark:text-blue-200 mt-1">
                  {activeDays}/{totalDays}日
                </div>
                <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                  {((activeDays / totalDays) * 100).toFixed(1)}%の日で投稿
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4 border border-green-200 dark:border-green-700">
                <div className="text-sm text-green-600 dark:text-green-400 font-medium">平均いいね数</div>
                <div className="text-2xl font-bold text-green-800 dark:text-green-200 mt-1">
                  {Math.round(dailyData.reduce((sum, d) => sum + d.likes, 0) / totalDays).toLocaleString()}
                </div>
                <div className="text-xs text-green-600 dark:text-green-400 mt-1">1日あたり</div>
              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">投稿パターン分析</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">最も投稿が多かった日</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {dailyData.reduce((max, day) => day.posts > max.posts ? day : max).day}日
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">最もいいねが多かった日</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {dailyData.reduce((max, day) => day.likes > max.likes ? day : max).day}日
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 dark:text-slate-400">連続投稿日数</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {(() => {
                      let maxConsecutive = 0
                      let currentConsecutive = 0
                      dailyData.forEach(day => {
                        if (day.posts > 0) {
                          currentConsecutive++
                          maxConsecutive = Math.max(maxConsecutive, currentConsecutive)
                        } else {
                          currentConsecutive = 0
                        }
                      })
                      return maxConsecutive
                    })()}日
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
