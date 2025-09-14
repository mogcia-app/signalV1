import React, { useState, useEffect } from 'react'

interface PlanData {
  planInfo: {
    brandName: string
    targetAudience: string
    strategy: string
    focusProducts: string
    kpi: string
    goalCategory: string
    currentFollowers: number
    followerGain: number
    planPeriod: string
  }
  postingSettings: {
    monthlyGoal: number
    formatDistribution: {
      feed: number
      reel: number
      story: number
    }
    postsPerWeek: {
      feed: number
      reel: number
      story: number
    }
  }
  simulation: any
  aiStrategy: any
  contextId: string | null
  createdAt: string
  updatedAt: string
}

export default function PlanOverview() {
  const [planData, setPlanData] = useState<PlanData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  // 計画データを取得
  const fetchPlanData = async () => {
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

      const response = await fetch('/api/tool/instagram/dashboard/plan', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setPlanData(result.data)
        } else {
          setError('計画データの取得に失敗しました')
        }
      } else {
        const errorData = await response.json()
        setError(`計画データの取得に失敗しました: ${errorData.error || '不明なエラー'}`)
      }
    } catch (err) {
      console.error('計画データ取得エラー:', err)
      setError('計画データの取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchPlanData()
  }, [])

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 mb-6">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-600 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-4 bg-slate-200 dark:bg-slate-600 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 mb-6">
        <div className="text-center text-slate-500 dark:text-slate-400">
          <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">📋</span>
          </div>
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-2">
            計画データがありません
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            計画設定ページでデータを入力してください
          </p>
          <a 
            href="/tool/instagram/plan" 
            className="inline-flex items-center px-4 py-2 bg-[#ff8a15] text-white rounded-lg hover:bg-orange-600 transition-colors text-sm"
          >
            計画を設定する
          </a>
        </div>
      </div>
    )
  }

  if (!planData) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 mb-6">
        <div className="text-center text-slate-500 dark:text-slate-400">
          <p>計画データがありません</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 mb-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
          📋 今回計画内容
        </h2>
        <div className="text-sm text-slate-500 dark:text-slate-400">
          最終更新: {new Date(planData.updatedAt).toLocaleDateString('ja-JP')}
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl p-4 border border-blue-200 dark:border-blue-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-blue-600 dark:text-blue-400">🏢</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">ブランド名</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{planData.planInfo.brandName}</p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl p-4 border border-green-200 dark:border-green-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-green-600 dark:text-green-400">🎯</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">KPI</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{planData.planInfo.kpi}</p>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl p-4 border border-purple-200 dark:border-purple-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-purple-600 dark:text-purple-400">🛍️</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">注力商品</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{planData.planInfo.focusProducts}</p>
          </div>

          <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 rounded-xl p-4 border border-orange-200 dark:border-orange-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-orange-600 dark:text-orange-400">👥</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">ターゲット</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{planData.planInfo.targetAudience}</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-gradient-to-br from-pink-50 to-pink-100 dark:from-pink-900/20 dark:to-pink-800/20 rounded-xl p-4 border border-pink-200 dark:border-pink-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-pink-600 dark:text-pink-400">📈</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">戦略</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{planData.planInfo.strategy}</p>
          </div>

          <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 dark:from-cyan-900/20 dark:to-cyan-800/20 rounded-xl p-4 border border-cyan-200 dark:border-cyan-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-cyan-600 dark:text-cyan-400">📊</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">フォロワー目標</span>
            </div>
            <div className="text-slate-700 dark:text-slate-300">
              <p>現在: {planData.planInfo.currentFollowers.toLocaleString()}人</p>
              <p>目標増加: +{planData.planInfo.followerGain.toLocaleString()}人</p>
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900/20 dark:to-indigo-800/20 rounded-xl p-4 border border-indigo-200 dark:border-indigo-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-indigo-600 dark:text-indigo-400">📅</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">投稿設定</span>
            </div>
            <div className="text-slate-700 dark:text-slate-300 space-y-1">
              <p>月間目標: {planData.postingSettings.monthlyGoal === 0 ? '未設定' : `${planData.postingSettings.monthlyGoal}件`}</p>
              <div className="text-sm">
                <p>フィード: {planData.postingSettings.postsPerWeek.feed === 0 ? '未設定' : `${planData.postingSettings.postsPerWeek.feed}件/週`}</p>
                <p>リール: {planData.postingSettings.postsPerWeek.reel === 0 ? '未設定' : `${planData.postingSettings.postsPerWeek.reel}件/週`}</p>
                <p>ストーリー: {planData.postingSettings.postsPerWeek.story === 0 ? '未設定' : `${planData.postingSettings.postsPerWeek.story}件/週`}</p>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 rounded-xl p-4 border border-amber-200 dark:border-amber-700">
            <div className="flex items-center space-x-2 mb-2">
              <span className="text-amber-600 dark:text-amber-400">⏱️</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">計画期間</span>
            </div>
            <p className="text-slate-700 dark:text-slate-300">{planData.planInfo.planPeriod}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700">
        <p className="text-sm text-slate-500 dark:text-slate-400 text-center">
          ※ <a href="/tool/instagram/hearing" className="text-[#ff8a15] hover:underline">ヒアリング</a> や
          <a href="/tool/instagram/plan" className="text-[#ff8a15] hover:underline">KPI計画</a> ページで編集できます
        </p>
      </div>
    </div>
  )
}
