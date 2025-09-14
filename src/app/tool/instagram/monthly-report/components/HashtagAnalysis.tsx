import React from 'react'

interface HashtagAnalysisProps {
  hashtagPerformance: Array<{
    hashtag: string
    posts: number
    likes: number
    engagement: string
  }>
}

export default function HashtagAnalysis({ hashtagPerformance }: HashtagAnalysisProps) {
  // ハッシュタグをエンゲージメント率でソート
  const sortedHashtags = [...hashtagPerformance].sort((a, b) => parseFloat(b.engagement) - parseFloat(a.engagement))
  
  // 最大値を取得（グラフのスケール用）
  const maxLikes = Math.max(...hashtagPerformance.map(h => h.likes))
  const maxPosts = Math.max(...hashtagPerformance.map(h => h.posts))
  const maxEngagement = Math.max(...hashtagPerformance.map(h => parseFloat(h.engagement)))
  
  // 総投稿数と総いいね数を計算
  const totalPosts = hashtagPerformance.reduce((sum, h) => sum + h.posts, 0)
  const totalLikes = hashtagPerformance.reduce((sum, h) => sum + h.likes, 0)

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6"># ハッシュタグ分析</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* ハッシュタグ別パフォーマンス */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">ハッシュタグ別パフォーマンス</h3>
          
          <div className="space-y-4">
            {sortedHashtags.map((hashtag, index) => (
              <div key={hashtag.hashtag} className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-700/50 dark:to-slate-600/50 rounded-lg p-4 border border-slate-200 dark:border-slate-600">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-lg font-bold text-slate-800 dark:text-slate-200">{hashtag.hashtag}</span>
                    {index < 3 && (
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        index === 0 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                        index === 1 ? 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400' :
                        'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                      }`}>
                        {index === 0 ? '🥇' : index === 1 ? '🥈' : '🥉'}
                      </span>
                    )}
                  </div>
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {hashtag.posts}件の投稿
                  </span>
                </div>
                
                <div className="grid grid-cols-3 gap-4 mb-3">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {hashtag.likes.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">いいね数</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {hashtag.engagement}%
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">エンゲージメント率</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {hashtag.posts > 0 ? Math.round(hashtag.likes / hashtag.posts).toLocaleString() : 0}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">投稿あたり平均</div>
                  </div>
                </div>
                
                {/* いいね数のバーグラフ */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">いいね数</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {hashtag.likes.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                    <div 
                      className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${(hashtag.likes / maxLikes) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ハッシュタグ統計とインサイト */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">ハッシュタグ統計</h3>
          
          {/* 統計サマリー */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
              <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">使用ハッシュタグ数</div>
              <div className="text-2xl font-bold text-blue-800 dark:text-blue-200 mt-1">
                {hashtagPerformance.length}個
              </div>
            </div>
            
            <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-4 border border-green-200 dark:border-green-700">
              <div className="text-sm text-green-600 dark:text-green-400 font-medium">平均エンゲージメント率</div>
              <div className="text-2xl font-bold text-green-800 dark:text-green-200 mt-1">
                {(hashtagPerformance.reduce((sum, h) => sum + parseFloat(h.engagement), 0) / hashtagPerformance.length).toFixed(1)}%
              </div>
            </div>
          </div>
          
          {/* トップパフォーマンス */}
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4 mb-6">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">🏆 トップパフォーマンス</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">最もエンゲージメント率が高い</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {sortedHashtags[0]?.hashtag} ({sortedHashtags[0]?.engagement}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">最もいいね数が多い</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {hashtagPerformance.reduce((max, h) => h.likes > max.likes ? h : max).hashtag}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400">最も使用頻度が高い</span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {hashtagPerformance.reduce((max, h) => h.posts > max.posts ? h : max).hashtag}
                </span>
              </div>
            </div>
          </div>
          
          {/* 改善提案 */}
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-lg p-4 border border-orange-200 dark:border-orange-700">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">💡 改善提案</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-start space-x-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-slate-600 dark:text-slate-400">
                  {sortedHashtags[0]?.hashtag}の使用頻度を増やす
                </span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-slate-600 dark:text-slate-400">
                  エンゲージメント率の低いハッシュタグを見直す
                </span>
              </div>
              <div className="flex items-start space-x-2">
                <span className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></span>
                <span className="text-slate-600 dark:text-slate-400">
                  人気のハッシュタグと組み合わせて使用する
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
