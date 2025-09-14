import React, { useState, useEffect } from 'react'

interface ContentMindMapProps {
  data: {
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    avgEngagementRate: string
  }
  selectedMonth: string
}

interface MindMapNode {
  id: string
  type: 'account' | 'postType' | 'category' | 'hashtag'
  label: string
  size: number
  position: { x: number; y: number }
  color: string
  stats: {
    count?: number
    totalLikes?: number
    totalComments?: number
    totalSaves?: number
    totalReach?: number
    avgEngagementRate?: number
    topPosts?: Array<{
      id: string
      content: string
      likes: number
      comments: number
      saves: number
      reach: number
      engagementRate: number
    }>
  }
}

interface MindMapData {
  mindMapData: MindMapNode[]
  month: string
  generatedAt: string
}

interface PostTypeData {
  id: string
  name: string
  count: number
  likes: number
  comments: number
  saves: number
  color: string
  position: { x: number; y: number }
  size: number
}

export default function ContentMindMap({ data, selectedMonth }: ContentMindMapProps) {
  const [selectedPostType, setSelectedPostType] = useState<string | null>(null)
  const [hoveredPostType, setHoveredPostType] = useState<string | null>(null)
  const [mindMapData, setMindMapData] = useState<MindMapData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // マインドマップデータを取得
  const fetchMindMapData = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/tool/instagram/monthly-report/mind-map', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ month: selectedMonth })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setMindMapData(result.data)
        } else {
          setError('マインドマップデータの取得に失敗しました')
        }
      } else {
        setError('マインドマップデータの取得に失敗しました')
      }
    } catch (err) {
      setError('マインドマップデータの取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchMindMapData()
  }, [selectedMonth])

  // フォールバック用の投稿タイプ別データを生成
  const generatePostTypeData = (): PostTypeData[] => {
    // 投稿数の配分（フィード60%, リール30%, ストーリー10%）
    const feedPosts = Math.floor(data.totalPosts * 0.6)
    const reelPosts = Math.floor(data.totalPosts * 0.3)
    const storyPosts = Math.floor(data.totalPosts * 0.1)

    // エンゲージメントの配分（フィードはいいね、リールはコメント、ストーリーは保存が多い）
    const feedLikes = Math.floor(data.totalLikes * 0.7)
    const feedComments = Math.floor(data.totalComments * 0.3)
    const feedSaves = Math.floor(data.totalSaves * 0.2)

    const reelLikes = Math.floor(data.totalLikes * 0.2)
    const reelComments = Math.floor(data.totalComments * 0.6)
    const reelSaves = Math.floor(data.totalSaves * 0.3)

    const storyLikes = Math.floor(data.totalLikes * 0.1)
    const storyComments = Math.floor(data.totalComments * 0.1)
    const storySaves = Math.floor(data.totalSaves * 0.5)

    return [
      {
        id: 'feed',
        name: 'フィード',
        count: feedPosts,
        likes: feedLikes,
        comments: feedComments,
        saves: feedSaves,
        color: 'from-blue-400 to-blue-600',
        position: { x: 15, y: 20 },
        size: Math.max(80, Math.min(140, feedPosts * 3))
      },
      {
        id: 'reel',
        name: 'リール',
        count: reelPosts,
        likes: reelLikes,
        comments: reelComments,
        saves: reelSaves,
        color: 'from-green-400 to-green-600',
        position: { x: 85, y: 20 },
        size: Math.max(80, Math.min(140, reelPosts * 3))
      },
      {
        id: 'story',
        name: 'ストーリー',
        count: storyPosts,
        likes: storyLikes,
        comments: storyComments,
        saves: storySaves,
        color: 'from-purple-400 to-purple-600',
        position: { x: 50, y: 75 },
        size: Math.max(80, Math.min(140, storyPosts * 3))
      }
    ].filter(postType => postType.count > 0)
  }

  const postTypes = generatePostTypeData()

  // アニメーション用の状態
  const [animationPhase, setAnimationPhase] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimationPhase(1)
    }, 500)
    return () => clearTimeout(timer)
  }, [])

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-600 rounded w-1/3 mb-6"></div>
          <div className="h-96 bg-slate-200 dark:bg-slate-600 rounded"></div>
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
            onClick={fetchMindMapData}
            className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            再試行
          </button>
        </div>
      </div>
    )
  }

  const getPostTypeStyle = (postType: PostTypeData) => {
    const isSelected = selectedPostType === postType.id
    const isHovered = hoveredPostType === postType.id
    const scale = isSelected ? 1.1 : isHovered ? 1.05 : 1
    const opacity = animationPhase === 1 ? 1 : 0

    return {
      position: 'absolute' as const,
      left: `${postType.position.x}%`,
      top: `${postType.position.y}%`,
      transform: `translate(-50%, -50%) scale(${scale})`,
      opacity,
      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      width: `${postType.size}px`,
      height: `${postType.size}px`
    }
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">
            🧠 投稿タイプマインドマップ
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            投稿タイプ別のパフォーマンスを視覚的に表示
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm text-slate-500 dark:text-slate-400">総投稿数</div>
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200">
            {data.totalPosts}件
          </div>
        </div>
      </div>

      {/* マインドマップ表示エリア */}
      <div className="relative w-full h-96 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-700 dark:to-slate-800 rounded-xl overflow-hidden">
        {/* 中心のアカウントノード */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
          <div 
            className="w-20 h-20 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg cursor-pointer hover:scale-110 transition-transform"
            onClick={() => setSelectedPostType(null)}
          >
            <span className="text-white font-bold text-2xl">📱</span>
          </div>
          <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 text-center">
            <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">アカウント</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Instagram</div>
          </div>
        </div>

        {/* 投稿タイプノード */}
        {postTypes.map((postType) => (
          <div
            key={postType.id}
            className="cursor-pointer"
            style={getPostTypeStyle(postType)}
            onClick={() => setSelectedPostType(selectedPostType === postType.id ? null : postType.id)}
            onMouseEnter={() => setHoveredPostType(postType.id)}
            onMouseLeave={() => setHoveredPostType(null)}
          >
            <div className={`w-full h-full bg-gradient-to-r ${postType.color} rounded-full flex flex-col items-center justify-center shadow-lg hover:shadow-xl transition-all duration-300`}>
              <div className="text-white font-bold text-sm text-center px-2">
                {postType.name}
              </div>
              <div className="text-white text-xs opacity-90 mt-1">
                {postType.count}件
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 選択された投稿タイプの詳細 */}
      {selectedPostType && (
        <div className="mt-8 p-6 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-xl border border-indigo-200 dark:border-indigo-700">
          {(() => {
            const postType = postTypes.find(pt => pt.id === selectedPostType)
            if (!postType) return null

            return (
              <div>
                <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200 mb-4">
                  {postType.name} の詳細
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      投稿実績
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">投稿数</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {postType.count}件
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">割合</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {Math.round((postType.count / data.totalPosts) * 100)}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      エンゲージメント
                    </h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">いいね</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {postType.likes.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">コメント</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {postType.comments.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">保存</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {postType.saves.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* インサイト */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="text-center p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
          <div className="text-2xl mb-2">🎯</div>
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            メイン投稿タイプ
          </div>
          <div className="text-lg font-bold text-slate-800 dark:text-slate-200">
            {postTypes.reduce((max, pt) => pt.count > max.count ? pt : max, postTypes[0])?.name || '未設定'}
          </div>
        </div>
        <div className="text-center p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
          <div className="text-2xl mb-2">📈</div>
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            バランススコア
          </div>
          <div className="text-lg font-bold text-slate-800 dark:text-slate-200">
            {postTypes.length}/3
          </div>
        </div>
        <div className="text-center p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
          <div className="text-2xl mb-2">⚡</div>
          <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            多様性
          </div>
          <div className="text-lg font-bold text-slate-800 dark:text-slate-200">
            {postTypes.length >= 2 ? '良好' : '要改善'}
          </div>
        </div>
      </div>
    </div>
  )
}
