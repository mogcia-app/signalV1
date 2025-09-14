import React, { useState, useEffect } from 'react'

interface AIAnalysisProps {
  data: {
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    avgEngagementRate: string
  }
  selectedMonth: string
}

interface Insight {
  type: 'positive' | 'warning' | 'info'
  title: string
  description: string
  impact: 'high' | 'medium' | 'low'
  category: string
}

interface Recommendation {
  priority: 'high' | 'medium' | 'low'
  category: string
  title: string
  description: string
  actions: string[]
  expectedImpact: string
}

interface Trend {
  type: string
  title: string
  description: string
  trend: 'up' | 'down' | 'stable'
  confidence: 'high' | 'medium' | 'low'
}

interface Prediction {
  type: string
  title: string
  description: string
  confidence: 'high' | 'medium' | 'low'
  timeframe: string
}

interface AIAnalysisData {
  insights: Insight[]
  recommendations: Recommendation[]
  trends: Trend[]
  predictions: Prediction[]
  patterns: any[]
  stats: any
  month: string
  generatedAt: string
}

export default function AIAnalysis({ data, selectedMonth }: AIAnalysisProps) {
  const [aiAnalysisData, setAiAnalysisData] = useState<AIAnalysisData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'insights' | 'recommendations' | 'trends' | 'predictions'>('insights')

  // AI分析データを取得
  const fetchAIAnalysis = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/tool/instagram/monthly-report/ai-analysis', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ month: selectedMonth })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setAiAnalysisData(result.data)
        } else {
          setError('AI分析の取得に失敗しました')
        }
      } else {
        setError('AI分析の取得に失敗しました')
      }
    } catch (err) {
      setError('AI分析の取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAIAnalysis()
  }, [selectedMonth])

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'text-red-600 dark:text-red-400'
      case 'medium': return 'text-yellow-600 dark:text-yellow-400'
      case 'low': return 'text-green-600 dark:text-green-400'
      default: return 'text-slate-600 dark:text-slate-400'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      default: return 'bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-200'
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return '📈'
      case 'down': return '📉'
      case 'stable': return '➡️'
      default: return '📊'
    }
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-600 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 bg-slate-200 dark:bg-slate-600 rounded"></div>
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
            onClick={fetchAIAnalysis}
            className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            再試行
          </button>
        </div>
      </div>
    )
  }

  if (!aiAnalysisData) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="text-center text-slate-500 dark:text-slate-400">
          <p>AI分析データがありません</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
          🤖 AI分析
        </h2>
        <div className="text-sm text-slate-500 dark:text-slate-400">
          高度な分析と予測
        </div>
      </div>

      {/* タブナビゲーション */}
      <div className="flex space-x-1 mb-6 bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
        {[
          { id: 'insights', label: 'インサイト', count: aiAnalysisData.insights.length },
          { id: 'recommendations', label: '推奨事項', count: aiAnalysisData.recommendations.length },
          { id: 'trends', label: 'トレンド', count: aiAnalysisData.trends.length },
          { id: 'predictions', label: '予測', count: aiAnalysisData.predictions.length }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {/* タブコンテンツ */}
      <div className="space-y-6">
        {activeTab === 'insights' && (
          <div className="space-y-4">
            {aiAnalysisData.insights.map((insight, index) => (
              <div
                key={index}
                className={`p-6 rounded-xl border ${
                  insight.type === 'positive'
                    ? 'border-green-200 bg-green-50 dark:border-green-700 dark:bg-green-900/20'
                    : insight.type === 'warning'
                    ? 'border-yellow-200 bg-yellow-50 dark:border-yellow-700 dark:bg-yellow-900/20'
                    : 'border-blue-200 bg-blue-50 dark:border-blue-700 dark:bg-blue-900/20'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {insight.title}
                  </h3>
                  <span className={`text-sm font-medium ${getImpactColor(insight.impact)}`}>
                    {insight.impact === 'high' ? '🔴 高' : insight.impact === 'medium' ? '🟡 中' : '🟢 低'}影響
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-2">
                  {insight.description}
                </p>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  カテゴリ: {insight.category}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'recommendations' && (
          <div className="space-y-4">
            {aiAnalysisData.recommendations.map((recommendation, index) => (
              <div
                key={index}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50"
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {recommendation.title}
                  </h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getPriorityColor(recommendation.priority)}`}>
                    {recommendation.priority === 'high' ? '🔴 高優先度' : recommendation.priority === 'medium' ? '🟡 中優先度' : '🟢 低優先度'}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-4">
                  {recommendation.description}
                </p>
                <div className="space-y-3">
                  <h4 className="font-semibold text-slate-700 dark:text-slate-300">
                    具体的なアクション:
                  </h4>
                  <ul className="space-y-2">
                    {recommendation.actions.map((action, actionIndex) => (
                      <li key={actionIndex} className="flex items-start space-x-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                        <span className="text-sm text-slate-600 dark:text-slate-400">
                          {action}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="text-sm font-semibold text-blue-800 dark:text-blue-200">
                      期待される効果: {recommendation.expectedImpact}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'trends' && (
          <div className="space-y-4">
            {aiAnalysisData.trends.map((trend, index) => (
              <div
                key={index}
                className="p-6 rounded-xl border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {trend.title}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">{getTrendIcon(trend.trend)}</span>
                    <span className={`text-sm font-medium ${getImpactColor(trend.confidence)}`}>
                      {trend.confidence === 'high' ? '高' : trend.confidence === 'medium' ? '中' : '低'}信頼度
                    </span>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-400">
                  {trend.description}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'predictions' && (
          <div className="space-y-4">
            {aiAnalysisData.predictions.map((prediction, index) => (
              <div
                key={index}
                className="p-6 rounded-xl border border-purple-200 dark:border-purple-700 bg-purple-50 dark:bg-purple-900/20"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    {prediction.title}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">🔮</span>
                    <span className={`text-sm font-medium ${getImpactColor(prediction.confidence)}`}>
                      {prediction.confidence === 'high' ? '高' : prediction.confidence === 'medium' ? '中' : '低'}信頼度
                    </span>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-2">
                  {prediction.description}
                </p>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  予測期間: {prediction.timeframe}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 分析メタデータ */}
      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-600">
        <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
          <span>分析実行日: {new Date(aiAnalysisData.generatedAt).toLocaleDateString('ja-JP')}</span>
          <button 
            onClick={fetchAIAnalysis}
            className="px-3 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
          >
            再分析
          </button>
        </div>
      </div>
    </div>
  )
}
