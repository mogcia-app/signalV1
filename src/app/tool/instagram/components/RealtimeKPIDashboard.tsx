import React, { useState, useEffect } from 'react'

interface KPIData {
  current: {
    followers: number
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    totalReach: number
    totalEngagement: number
    avgEngagementRate: number
    avgSaveRate: number
    avgLikeRate: number
    avgCommentRate: number
  }
  previous: {
    followers: number
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    totalReach: number
    totalEngagement: number
    avgEngagementRate: number
    avgSaveRate: number
    avgLikeRate: number
    avgCommentRate: number
  }
  changes: {
    followers: number
    posts: number
    engagementRate: number
    saveRate: number
    likes: number
    comments: number
    saves: number
  }
  yesterday: any
  lastWeek: any
  goals: {
    posts: number
    engagementRate: number
    saveRate: number
    followers: number
  }
  goalAchievement: {
    posts: number
    engagementRate: number
    saveRate: number
    followers: number
  }
  weeklyTrend: Array<{
    date: string
    dayName: string
    posts: number
  }>
  postTypeAnalysis: Record<string, {
    count: number
    totalEngagement: number
    totalReach: number
    avgEngagementRate: number
  }>
  generatedAt: string
}

export default function RealtimeKPIDashboard() {
  const [kpiData, setKpiData] = useState<KPIData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  // KPIデータを取得
  const fetchKPIData = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      // Firebase認証トークンを取得
      const user = await import('firebase/auth').then(auth => auth.getAuth())
      const currentUser = user.currentUser
      
      if (!currentUser) {
        setError('認証が必要です')
        setIsLoading(false)
        return
      }

      const token = await currentUser.getIdToken()

      const response = await fetch('/api/tool/instagram/dashboard/kpi', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setKpiData(result.data)
          setLastUpdated(new Date())
        } else {
          setError('KPIデータの取得に失敗しました')
        }
      } else {
        const errorData = await response.json()
        setError(`KPIデータの取得に失敗しました: ${errorData.error || '不明なエラー'}`)
      }
    } catch (err) {
      console.error('KPIデータ取得エラー:', err)
      setError('KPIデータの取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchKPIData()
    
    // 5分ごとに自動更新
    const interval = setInterval(fetchKPIData, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toLocaleString()
  }

  const getChangeColor = (change: number) => {
    if (change > 0) return 'text-green-600 dark:text-green-400'
    if (change < 0) return 'text-red-600 dark:text-red-400'
    return 'text-slate-600 dark:text-slate-400'
  }

  const getChangeIcon = (change: number) => {
    if (change > 0) return '↗️'
    if (change < 0) return '↘️'
    return '➡️'
  }


  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-600 rounded w-1/3 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-200 dark:bg-slate-600 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 mb-4">
        <div className="text-center text-slate-500 dark:text-slate-400">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">📊</span>
          </div>
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
            KPIデータがありません
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            分析ページから投稿データを追加してください
          </p>
          <a 
            href="/tool/instagram/analysis" 
            className="inline-flex items-center px-4 py-2 bg-[#ff8a15] text-white rounded-lg hover:bg-orange-600 transition-colors text-sm"
          >
            投稿データを追加
          </a>
        </div>
      </div>
    )
  }

  if (!kpiData) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="text-center text-slate-500 dark:text-slate-400">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">📊</span>
          </div>
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
            投稿データがありません
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            分析ページから投稿データを追加してください
          </p>
          <a 
            href="/tool/instagram/analysis" 
            className="inline-flex items-center px-4 py-2 bg-[#ff8a15] text-white rounded-lg hover:bg-orange-600 transition-colors text-sm"
          >
            投稿データを追加
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 mb-4">
      {/* ヘッダー */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
            <span className="text-2xl text-white">📊</span>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
              リアルタイムKPIダッシュボード
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              現在のパフォーマンスをリアルタイムで確認
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          {lastUpdated && (
            <div className="text-sm text-slate-500 dark:text-slate-400">
              最終更新: {lastUpdated.toLocaleTimeString('ja-JP')}
            </div>
          )}
          <button 
            onClick={fetchKPIData}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg transition-colors flex items-center space-x-2"
          >
            <span>🔄</span>
            <span>更新</span>
          </button>
        </div>
      </div>

      {/* 主要KPIカード */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* 総エンゲージメント */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <span className="text-2xl text-white">🎯</span>
            </div>
            <div className={`text-sm font-medium px-2 py-1 rounded-full ${getChangeColor(kpiData.changes.likes + kpiData.changes.comments + kpiData.changes.saves)}`}>
              {getChangeIcon(kpiData.changes.likes + kpiData.changes.comments + kpiData.changes.saves)} {(kpiData.changes.likes + kpiData.changes.comments + kpiData.changes.saves) > 0 ? '+' : ''}{Math.round(kpiData.changes.likes + kpiData.changes.comments + kpiData.changes.saves)}%
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {formatNumber(kpiData.current.totalEngagement)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-3">総エンゲージメント</div>
          <div className="bg-orange-100 dark:bg-orange-900/30 rounded-full h-2">
            <div 
              className="bg-orange-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, (kpiData.current.totalEngagement / 1000) * 100)}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 mt-2">
            今月の累計
          </div>
        </div>

        {/* 投稿数 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <span className="text-2xl text-white">📝</span>
            </div>
            <div className={`text-sm font-medium px-2 py-1 rounded-full ${getChangeColor(kpiData.changes.posts)}`}>
              {getChangeIcon(kpiData.changes.posts)} {kpiData.changes.posts > 0 ? '+' : ''}{kpiData.changes.posts}%
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {kpiData.current.totalPosts}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-3">今月の投稿数</div>
          <div className="bg-orange-100 dark:bg-orange-900/30 rounded-full h-2">
            <div 
              className="bg-orange-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, kpiData.goalAchievement.posts)}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 mt-2">
            目標: {kpiData.goals.posts}件
          </div>
        </div>

        {/* エンゲージメント率 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <span className="text-2xl text-white">💬</span>
            </div>
            <div className={`text-sm font-medium px-2 py-1 rounded-full ${getChangeColor(kpiData.changes.engagementRate)}`}>
              {getChangeIcon(kpiData.changes.engagementRate)} {kpiData.changes.engagementRate > 0 ? '+' : ''}{kpiData.changes.engagementRate}%
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {kpiData.current.avgEngagementRate}%
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-3">エンゲージメント率</div>
          <div className="bg-orange-100 dark:bg-orange-900/30 rounded-full h-2">
            <div 
              className="bg-orange-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, kpiData.goalAchievement.engagementRate)}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 mt-2">
            目標: {kpiData.goals.engagementRate}%
          </div>
        </div>

        {/* 保存率 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <span className="text-2xl text-white">🔖</span>
            </div>
            <div className={`text-sm font-medium px-2 py-1 rounded-full ${getChangeColor(kpiData.changes.saveRate)}`}>
              {getChangeIcon(kpiData.changes.saveRate)} {kpiData.changes.saveRate > 0 ? '+' : ''}{kpiData.changes.saveRate}%
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {kpiData.current.avgSaveRate}%
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-3">保存率</div>
          <div className="bg-orange-100 dark:bg-orange-900/30 rounded-full h-2">
            <div 
              className="bg-orange-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, kpiData.goalAchievement.saveRate)}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 mt-2">
            目標: {kpiData.goals.saveRate}%
          </div>
        </div>
      </div>

      {/* 詳細統計 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* いいね数 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-xl text-white">❤️</span>
            </div>
            <div className={`text-sm font-medium px-2 py-1 rounded-full ${getChangeColor(kpiData.changes.likes)}`}>
              {getChangeIcon(kpiData.changes.likes)} {kpiData.changes.likes > 0 ? '+' : ''}{kpiData.changes.likes}%
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {formatNumber(kpiData.current.totalLikes)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">いいね数</div>
        </div>

        {/* コメント数 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-xl text-white">💬</span>
            </div>
            <div className={`text-sm font-medium px-2 py-1 rounded-full ${getChangeColor(kpiData.changes.comments)}`}>
              {getChangeIcon(kpiData.changes.comments)} {kpiData.changes.comments > 0 ? '+' : ''}{kpiData.changes.comments}%
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {formatNumber(kpiData.current.totalComments)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">コメント数</div>
        </div>

        {/* 保存数 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-xl text-white">🔖</span>
            </div>
            <div className={`text-sm font-medium px-2 py-1 rounded-full ${getChangeColor(kpiData.changes.saves)}`}>
              {getChangeIcon(kpiData.changes.saves)} {kpiData.changes.saves > 0 ? '+' : ''}{kpiData.changes.saves}%
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {formatNumber(kpiData.current.totalSaves)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">保存数</div>
        </div>

        {/* リーチ数 */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-xl text-white">👁️</span>
            </div>
            <div className="text-sm font-medium text-slate-600 dark:text-slate-400 px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-700">
              今月
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-1">
            {formatNumber(kpiData.current.totalReach)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">リーチ数</div>
        </div>
      </div>


      {/* 週別投稿トレンド */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm mb-8">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
            <span className="text-xl text-white">📈</span>
          </div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
            週別投稿トレンド
          </h3>
        </div>
        <div className="grid grid-cols-7 gap-3">
          {kpiData.weeklyTrend.map((day, index) => (
            <div key={index} className="text-center p-3 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                {day.dayName}
              </div>
              <div className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-1">
                {day.posts}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                件
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* アラート・アクション */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border-2 border-orange-200 dark:border-orange-700 shadow-sm">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
            <span className="text-xl text-white">🚨</span>
          </div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
            アラート・アクション
          </h3>
        </div>
        
        <div className="text-center py-8">
          <div className="text-4xl mb-4">📊</div>
          <h4 className="text-lg font-medium text-slate-600 dark:text-slate-400 mb-2">
            アラート・アクション
          </h4>
          <p className="text-sm text-slate-500 dark:text-slate-500 mb-4">
            投稿データを追加すると、<br />
            自動的にアラートとアクションが表示されます
          </p>
          <button 
            onClick={() => window.location.href = '/tool/instagram/analysis'}
            className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm rounded-lg transition-colors"
          >
            データを追加
          </button>
        </div>
      </div>
    </div>
  )
}
