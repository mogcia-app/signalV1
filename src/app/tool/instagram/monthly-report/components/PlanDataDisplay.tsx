import React from 'react'

interface PlanDataDisplayProps {
  planData: {
    planInfo: {
      brandName: string
      targetAudience: string
      strategy: string
      focusProducts: string
      kpi: string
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
  } | null
  isLoading: boolean
  selectedMonth: string
  onMonthChange: (month: string) => void
  onRefresh: () => void
  isReportLoading: boolean
}

export default function PlanDataDisplay({ 
  planData, 
  isLoading, 
  selectedMonth, 
  onMonthChange, 
  onRefresh, 
  isReportLoading 
}: PlanDataDisplayProps) {
  console.log('🔍 PlanDataDisplay レンダリング:', { 
    hasPlanData: !!planData, 
    isLoading, 
    selectedMonth,
    planDataKeys: planData ? Object.keys(planData) : null
  })
  
  // 月の表示形式を変換
  const formatMonth = (monthString: string) => {
    const [year, month] = monthString.split('-')
    return `${year}年${parseInt(month)}月`
  }

  // プランデータの検証
  const isValidPlanData = planData && 
    planData.planInfo && 
    planData.postingSettings &&
    typeof planData.planInfo === 'object' &&
    typeof planData.postingSettings === 'object'

  console.log('🔍 プランデータ検証結果:', {
    isValidPlanData,
    hasPlanInfo: !!(planData?.planInfo),
    hasPostingSettings: !!(planData?.postingSettings),
    planInfoKeys: planData?.planInfo ? Object.keys(planData.planInfo) : null,
    postingSettingsKeys: planData?.postingSettings ? Object.keys(planData.postingSettings) : null
  })
  
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
            📊 月次レポート
          </h2>
          <div className="text-lg font-semibold text-slate-600 dark:text-slate-400">
            {formatMonth(selectedMonth)}
          </div>
        </div>
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-600 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-slate-200 dark:bg-slate-600 rounded w-1/2"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-600 rounded w-3/4"></div>
            <div className="h-4 bg-slate-200 dark:bg-slate-600 rounded w-1/4"></div>
          </div>
        </div>
      </div>
    )
  }

  if (!isValidPlanData) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
            📊 月次レポート
          </h2>
          <div className="text-lg font-semibold text-slate-600 dark:text-slate-400">
            {formatMonth(selectedMonth)}
          </div>
        </div>
        <div className="text-center py-8">
          <div className="text-6xl mb-4">📝</div>
          <p className="text-lg text-slate-600 dark:text-slate-400 mb-2">
            プランが設定されていません
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-500 mb-4">
            プランページで計画を立てると、ここに表示されます
          </p>
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>デバッグ情報:</strong> プランデータの形式が正しくありません
            </p>
            <pre className="text-xs text-yellow-700 dark:text-yellow-300 mt-2 overflow-auto">
              {JSON.stringify(planData, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    )
  }

  const { planInfo, postingSettings } = planData

  // 安全なデータアクセス
  const safePlanInfo = {
    brandName: planInfo?.brandName || '未設定',
    targetAudience: planInfo?.targetAudience || '未設定',
    strategy: planInfo?.strategy || '未設定',
    focusProducts: planInfo?.focusProducts || '未設定',
    kpi: planInfo?.kpi || '未設定'
  }

  const safePostingSettings = {
    monthlyGoal: postingSettings?.monthlyGoal || 0,
    formatDistribution: {
      feed: postingSettings?.formatDistribution?.feed || 0,
      reel: postingSettings?.formatDistribution?.reel || 0,
      story: postingSettings?.formatDistribution?.story || 0
    },
    postsPerWeek: {
      feed: postingSettings?.postsPerWeek?.feed || 0,
      reel: postingSettings?.postsPerWeek?.reel || 0,
      story: postingSettings?.postsPerWeek?.story || 0
    }
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
          📊 月次レポート
        </h2>
        <div className="flex items-center space-x-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              分析対象月
            </label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => onMonthChange(e.target.value)}
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-600 dark:text-slate-200"
            />
          </div>
          <button
            onClick={onRefresh}
            disabled={isReportLoading}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-400 text-white rounded-lg transition-colors flex items-center space-x-2"
          >
            {isReportLoading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>分析中...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>更新</span>
              </>
            )}
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* 基本情報 */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">基本情報</h3>
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-4 border border-blue-200 dark:border-blue-700">
              <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">ブランド名</div>
              <div className="text-lg font-bold text-blue-800 dark:text-blue-200 mt-1">
                {safePlanInfo.brandName}
              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
              <div className="text-sm text-slate-600 dark:text-slate-400 font-medium">ターゲットオーディエンス</div>
              <div className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-1">
                {safePlanInfo.targetAudience}
              </div>
            </div>
            
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
              <div className="text-sm text-slate-600 dark:text-slate-400 font-medium">戦略</div>
              <div className="text-lg font-bold text-slate-800 dark:text-slate-200 mt-1">
                {safePlanInfo.strategy}
              </div>
            </div>
          </div>
        </div>

        {/* 投稿計画 */}
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">投稿計画</h3>
          <div className="space-y-4">
            <div className="bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-lg p-4 border border-purple-200 dark:border-purple-700">
              <div className="text-sm text-purple-600 dark:text-purple-400 font-medium">月間投稿数</div>
              <div className="text-2xl font-bold text-purple-800 dark:text-purple-200 mt-1">
                {safePostingSettings.monthlyGoal}件
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3 border border-blue-200 dark:border-blue-700">
                <div className="text-sm text-blue-600 dark:text-blue-400 font-medium">フィード</div>
                <div className="text-lg font-bold text-blue-800 dark:text-blue-200 mt-1">
                  {safePostingSettings.postsPerWeek.feed}回/週
                </div>
                <div className="text-xs text-blue-500 dark:text-blue-400 mt-1">
                  {safePostingSettings.formatDistribution.feed}%
                </div>
              </div>
              
              <div className="text-center bg-green-50 dark:bg-green-900/20 rounded-lg p-3 border border-green-200 dark:border-green-700">
                <div className="text-sm text-green-600 dark:text-green-400 font-medium">リール</div>
                <div className="text-lg font-bold text-green-800 dark:text-green-200 mt-1">
                  {safePostingSettings.postsPerWeek.reel}回/週
                </div>
                <div className="text-xs text-green-500 dark:text-green-400 mt-1">
                  {safePostingSettings.formatDistribution.reel}%
                </div>
              </div>
              
              <div className="text-center bg-orange-50 dark:bg-orange-900/20 rounded-lg p-3 border border-orange-200 dark:border-orange-700">
                <div className="text-sm text-orange-600 dark:text-orange-400 font-medium">ストーリー</div>
                <div className="text-lg font-bold text-orange-800 dark:text-orange-200 mt-1">
                  {safePostingSettings.postsPerWeek.story}回/週
                </div>
                <div className="text-xs text-orange-500 dark:text-orange-400 mt-1">
                  {safePostingSettings.formatDistribution.story}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* フォーカス商品・KPI情報 */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">フォーカス商品</h3>
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
            <div className="text-slate-800 dark:text-slate-200">
              {safePlanInfo.focusProducts}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">KPI</h3>
          <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-4">
            <div className="text-slate-800 dark:text-slate-200">
              {safePlanInfo.kpi}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
