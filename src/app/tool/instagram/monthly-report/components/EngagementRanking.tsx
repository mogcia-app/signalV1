import React, { useState, useEffect } from 'react'

interface EngagementRankingProps {
  data: {
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    avgEngagementRate: string
  }
  selectedMonth: string
}

interface RankingItem {
  id: string
  content: string
  postType: string
  hashtags: string[]
  postedAt: any
  likes: number
  comments: number
  saves: number
  reach: number
  totalEngagement: number
  engagementRate: number
  category: string
}

interface RankingData {
  ranking: RankingItem[]
  stats: {
    totalPosts: number
    averageEngagementRate: number
    bestPost: RankingItem | null
    postTypeDistribution: Record<string, number>
    topHashtags: Array<{ hashtag: string; count: number }>
  }
  month: string
  generatedAt: string
}

export default function EngagementRanking({ data, selectedMonth }: EngagementRankingProps) {
  const [rankingData, setRankingData] = useState<RankingData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // ランキングデータを取得
  const fetchRankingData = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/tool/instagram/monthly-report/engagement-ranking', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ month: selectedMonth })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setRankingData(result.data)
        } else {
          setError('ランキングデータの取得に失敗しました')
        }
      } else {
        setError('ランキングデータの取得に失敗しました')
      }
    } catch (err) {
      setError('ランキングデータの取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchRankingData()
  }, [selectedMonth])

  const formatDate = (date: any) => {
    if (!date) return '日付不明'
    const d = date.toDate ? date.toDate() : new Date(date)
    return d.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' })
  }

  const getPostTypeColor = (postType: string) => {
    switch (postType) {
      case 'フィード': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'リール': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'ストーリー': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
    }
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return '🥇'
    if (rank === 2) return '🥈'
    if (rank === 3) return '🥉'
    return `#${rank}`
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-600 rounded w-1/3 mb-4"></div>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-slate-200 dark:bg-slate-600 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="text-center text-red-500 dark:text-red-400">
          <p>{error}</p>
          <button 
            onClick={fetchRankingData}
            className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            再試行
          </button>
        </div>
      </div>
    )
  }

  if (!rankingData || rankingData.ranking.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6">
          🏆 エンゲージメントランキング
        </h2>
        <div className="text-center text-slate-500 dark:text-slate-400">
          <p>ランキングデータがありません</p>
          <p className="text-sm mt-2">投稿分析を続けてデータを蓄積してください</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
          🏆 エンゲージメントランキング
        </h2>
        <div className="text-sm text-slate-500 dark:text-slate-400">
          平均: {rankingData.stats.averageEngagementRate}%
        </div>
      </div>

      {/* ランキングリスト */}
      <div className="space-y-4 mb-8">
        {rankingData.ranking.map((item, index) => (
          <div
            key={item.id}
            className={`p-4 rounded-xl border transition-all duration-200 ${
              index < 3 
                ? 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border-yellow-200 dark:border-yellow-700' 
                : 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600'
            }`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4 flex-1">
                {/* 順位 */}
                <div className="flex-shrink-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    index < 3 
                      ? 'bg-yellow-400 text-white' 
                      : 'bg-slate-300 dark:bg-slate-600 text-slate-700 dark:text-slate-300'
                  }`}>
                    {getRankIcon(index + 1)}
                  </div>
                </div>

                {/* 投稿内容 */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-1 line-clamp-2">
                    {item.content}
                  </h3>
                  
                  <div className="flex items-center space-x-2 mb-2">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPostTypeColor(item.postType)}`}>
                      {item.postType}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {formatDate(item.postedAt)}
                    </span>
                  </div>

                  {/* ハッシュタグ */}
                  {item.hashtags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                      {item.hashtags.slice(0, 3).map((hashtag, i) => (
                        <span key={i} className="text-xs text-blue-600 dark:text-blue-400">
                          #{hashtag}
                        </span>
                      ))}
                      {item.hashtags.length > 3 && (
                        <span className="text-xs text-slate-400">
                          +{item.hashtags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* エンゲージメント率 */}
                <div className="flex-shrink-0 text-right">
                  <div className="text-2xl font-bold text-slate-800 dark:text-slate-200">
                    {item.engagementRate}%
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    エンゲージメント率
                  </div>
                </div>
              </div>
            </div>

            {/* 詳細数値 */}
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
              <div className="grid grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {item.likes.toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">いいね</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {item.comments.toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">コメント</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {item.saves.toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">保存</div>
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {item.reach.toLocaleString()}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">リーチ</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 統計情報 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            投稿タイプ分布
          </h3>
          <div className="space-y-1">
            {Object.entries(rankingData.stats.postTypeDistribution).map(([type, count]) => (
              <div key={type} className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">{type}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{count}件</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            人気ハッシュタグ
          </h3>
          <div className="space-y-1">
            {rankingData.stats.topHashtags.slice(0, 3).map(({ hashtag, count }) => (
              <div key={hashtag} className="flex justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">#{hashtag}</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{count}回</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
            総合統計
          </h3>
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">総投稿数</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {rankingData.stats.totalPosts}件
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600 dark:text-slate-400">平均エンゲージメント</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {rankingData.stats.averageEngagementRate}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
