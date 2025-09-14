'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ToolLayout from '../../components/ToolLayout'

interface ComparisonData {
  period: string
  comparisonType: string
  baseline: {
    period: string
    metrics: {
      totalPosts: number
      avgLikes: number
      avgReach: number
      avgEngagement: number
      totalEngagement: number
    }
    userSatisfaction: {
      exceeded: number
      met: number
      below: number
      avgSatisfaction: number
    }
  }
  comparison: {
    period: string
    metrics: {
      totalPosts: number
      avgLikes: number
      avgReach: number
      avgEngagement: number
      totalEngagement: number
    }
    userSatisfaction: {
      exceeded: number
      met: number
      below: number
      avgSatisfaction: number
    }
  }
  analysis: {
    performanceChange: {
      likes: { value: number; percentage: number; trend: 'up' | 'down' | 'stable' }
      reach: { value: number; percentage: number; trend: 'up' | 'down' | 'stable' }
      engagement: { value: number; percentage: number; trend: 'up' | 'down' | 'stable' }
    }
    satisfactionChange: {
      exceeded: { value: number; percentage: number }
      met: { value: number; percentage: number }
      below: { value: number; percentage: number }
      avgSatisfaction: { value: number; percentage: number }
    }
    insights: string[]
    recommendations: string[]
    aiLearningInsights: {
      patternChanges: string[]
      userPreferenceChanges: string[]
      performanceFactors: string[]
    }
  }
}

export default function InstagramComparisonPage() {
  const { user } = useAuth()
  
  // 状態管理
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  
  // 比較設定
  const [comparisonSettings, setComparisonSettings] = useState({
    comparisonType: 'period',
    baselinePeriod: 'last_month',
    comparisonPeriod: 'this_month',
    postType: 'all',
    hashtags: [] as string[],
    timeRange: 'all'
  })

  // 比較分析を実行
  const runComparison = async () => {
    if (!user) return

    setIsLoading(true)
    setError('')

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/analysis/comparison', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(comparisonSettings)
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setComparisonData(result.data)
        } else {
          setError('比較分析に失敗しました')
        }
      } else {
        setError('比較分析に失敗しました')
      }
    } catch (error) {
      console.error('比較分析エラー:', error)
      setError('比較分析中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  // トレンドアイコンを取得
  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <span className="text-green-600">↗️</span>
      case 'down':
        return <span className="text-red-600">↘️</span>
      case 'stable':
        return <span className="text-gray-600">→</span>
    }
  }

  // パーセンテージの色を取得
  const getPercentageColor = (percentage: number) => {
    if (percentage > 0) return 'text-green-600'
    if (percentage < 0) return 'text-red-600'
    return 'text-gray-600'
  }

  return (
    <ToolLayout
      title="Instagram 比較分析"
      subtitle="期間や条件を比較して、パフォーマンスの変化を分析できます。"
    >
      <div className="space-y-6">
        {/* 比較設定 */}
        <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
            🔍 比較設定
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* 比較タイプ */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                比較タイプ
              </label>
              <select
                value={comparisonSettings.comparisonType}
                onChange={(e) => setComparisonSettings(prev => ({ ...prev, comparisonType: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="period">期間比較</option>
                <option value="post_type">投稿タイプ比較</option>
                <option value="hashtag">ハッシュタグ比較</option>
                <option value="content">コンテンツ比較</option>
                <option value="time">時間帯比較</option>
              </select>
            </div>

            {/* ベースライン期間 */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                ベースライン期間
              </label>
              <select
                value={comparisonSettings.baselinePeriod}
                onChange={(e) => setComparisonSettings(prev => ({ ...prev, baselinePeriod: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="last_month">先月</option>
                <option value="this_month">今月</option>
                <option value="last_week">先週</option>
                <option value="this_week">今週</option>
              </select>
            </div>

            {/* 比較期間 */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                比較期間
              </label>
              <select
                value={comparisonSettings.comparisonPeriod}
                onChange={(e) => setComparisonSettings(prev => ({ ...prev, comparisonPeriod: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="this_month">今月</option>
                <option value="last_month">先月</option>
                <option value="this_week">今週</option>
                <option value="last_week">先週</option>
              </select>
            </div>

            {/* 投稿タイプ */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                投稿タイプ
              </label>
              <select
                value={comparisonSettings.postType}
                onChange={(e) => setComparisonSettings(prev => ({ ...prev, postType: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="all">すべて</option>
                <option value="feed">フィード</option>
                <option value="reel">リール</option>
                <option value="story">ストーリー</option>
              </select>
            </div>

            {/* ハッシュタグ */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                ハッシュタグ（カンマ区切り）
              </label>
              <input
                type="text"
                value={comparisonSettings.hashtags.join(', ')}
                onChange={(e) => setComparisonSettings(prev => ({ 
                  ...prev, 
                  hashtags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)
                }))}
                placeholder="例: マーケティング, インスタグラム"
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>

            {/* 時間帯 */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                時間帯
              </label>
              <select
                value={comparisonSettings.timeRange}
                onChange={(e) => setComparisonSettings(prev => ({ ...prev, timeRange: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="all">すべて</option>
                <option value="morning">朝 (6-12時)</option>
                <option value="afternoon">午後 (12-18時)</option>
                <option value="evening">夕方 (18-22時)</option>
                <option value="night">夜 (22-6時)</option>
              </select>
            </div>
          </div>

          <div className="mt-6">
            <button
              onClick={runComparison}
              disabled={isLoading}
              className="w-full md:w-auto px-6 py-3 bg-[#ff8a15] hover:bg-[#e67a0d] text-white font-medium rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                  分析中...
                </div>
              ) : (
                '比較分析を実行'
              )}
            </button>
          </div>
        </div>

        {/* エラー表示 */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-red-800 dark:text-red-200">{error}</span>
            </div>
          </div>
        )}

        {/* 比較結果 */}
        {comparisonData && (
          <div className="space-y-6">
            {/* 期間比較ヘッダー */}
            <div className="bg-gradient-to-r from-[#ff8a15] to-[#ff6b00] rounded-lg p-6 text-white">
              <h2 className="text-2xl font-bold mb-2">
                📊 {comparisonData.period} 比較分析
              </h2>
              <p className="text-white/90">
                {comparisonData.baseline.period} vs {comparisonData.comparison.period}
              </p>
            </div>

            {/* パフォーマンス比較 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                📈 パフォーマンス比較
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* いいね数 */}
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-slate-900 dark:text-white">いいね数</h4>
                    {getTrendIcon(comparisonData.analysis.performanceChange.likes.trend)}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">ベースライン:</span>
                      <span className="font-medium">{comparisonData.baseline.metrics.avgLikes.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">比較期間:</span>
                      <span className="font-medium">{comparisonData.comparison.metrics.avgLikes.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span>変化:</span>
                      <span className={getPercentageColor(comparisonData.analysis.performanceChange.likes.percentage)}>
                        {comparisonData.analysis.performanceChange.likes.value > 0 ? '+' : ''}
                        {comparisonData.analysis.performanceChange.likes.value.toLocaleString()}
                        ({comparisonData.analysis.performanceChange.likes.percentage > 0 ? '+' : ''}
                        {comparisonData.analysis.performanceChange.likes.percentage}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* リーチ数 */}
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-slate-900 dark:text-white">リーチ数</h4>
                    {getTrendIcon(comparisonData.analysis.performanceChange.reach.trend)}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">ベースライン:</span>
                      <span className="font-medium">{comparisonData.baseline.metrics.avgReach.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">比較期間:</span>
                      <span className="font-medium">{comparisonData.comparison.metrics.avgReach.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span>変化:</span>
                      <span className={getPercentageColor(comparisonData.analysis.performanceChange.reach.percentage)}>
                        {comparisonData.analysis.performanceChange.reach.value > 0 ? '+' : ''}
                        {comparisonData.analysis.performanceChange.reach.value.toLocaleString()}
                        ({comparisonData.analysis.performanceChange.reach.percentage > 0 ? '+' : ''}
                        {comparisonData.analysis.performanceChange.reach.percentage}%)
                      </span>
                    </div>
                  </div>
                </div>

                {/* エンゲージメント率 */}
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-slate-900 dark:text-white">エンゲージメント率</h4>
                    {getTrendIcon(comparisonData.analysis.performanceChange.engagement.trend)}
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">ベースライン:</span>
                      <span className="font-medium">{comparisonData.baseline.metrics.avgEngagement.toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">比較期間:</span>
                      <span className="font-medium">{comparisonData.comparison.metrics.avgEngagement.toFixed(2)}%</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span>変化:</span>
                      <span className={getPercentageColor(comparisonData.analysis.performanceChange.engagement.percentage)}>
                        {comparisonData.analysis.performanceChange.engagement.value > 0 ? '+' : ''}
                        {comparisonData.analysis.performanceChange.engagement.value.toFixed(2)}%
                        ({comparisonData.analysis.performanceChange.engagement.percentage > 0 ? '+' : ''}
                        {comparisonData.analysis.performanceChange.engagement.percentage}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ユーザー満足度比較 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                😊 ユーザー満足度比較
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* ベースライン期間 */}
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                  <h4 className="font-medium text-slate-900 dark:text-white mb-3">
                    {comparisonData.baseline.period}
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">期待を上回った:</span>
                      <span className="text-green-600 font-medium">{comparisonData.baseline.userSatisfaction.exceeded}件</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">期待通り:</span>
                      <span className="text-blue-600 font-medium">{comparisonData.baseline.userSatisfaction.met}件</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">期待を下回った:</span>
                      <span className="text-red-600 font-medium">{comparisonData.baseline.userSatisfaction.below}件</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span>平均満足度:</span>
                      <span>{comparisonData.baseline.userSatisfaction.avgSatisfaction.toFixed(1)}/5</span>
                    </div>
                  </div>
                </div>

                {/* 比較期間 */}
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                  <h4 className="font-medium text-slate-900 dark:text-white mb-3">
                    {comparisonData.comparison.period}
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">期待を上回った:</span>
                      <span className="text-green-600 font-medium">{comparisonData.comparison.userSatisfaction.exceeded}件</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">期待通り:</span>
                      <span className="text-blue-600 font-medium">{comparisonData.comparison.userSatisfaction.met}件</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600 dark:text-slate-400">期待を下回った:</span>
                      <span className="text-red-600 font-medium">{comparisonData.comparison.userSatisfaction.below}件</span>
                    </div>
                    <div className="flex justify-between text-sm font-medium">
                      <span>平均満足度:</span>
                      <span>{comparisonData.comparison.userSatisfaction.avgSatisfaction.toFixed(1)}/5</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* インサイトと推奨事項 */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* インサイト */}
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  💡 分析インサイト
                </h3>
                <div className="space-y-3">
                  {comparisonData.analysis.insights.map((insight, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">{insight}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 推奨事項 */}
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  🎯 推奨事項
                </h3>
                <div className="space-y-3">
                  {comparisonData.analysis.recommendations.map((recommendation, index) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                      <div className="flex-shrink-0 w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">{recommendation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* AI学習インサイト */}
            {comparisonData.analysis.aiLearningInsights && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  🤖 AI学習インサイト
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* パターン変化 */}
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-white mb-3">パターン変化</h4>
                    <div className="space-y-2">
                      {comparisonData.analysis.aiLearningInsights.patternChanges.map((change, index) => (
                        <div key={index} className="text-sm text-slate-600 dark:text-slate-400 p-2 bg-slate-50 dark:bg-slate-700 rounded">
                          {change}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* ユーザー好みの変化 */}
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-white mb-3">好みの変化</h4>
                    <div className="space-y-2">
                      {comparisonData.analysis.aiLearningInsights.userPreferenceChanges.map((change, index) => (
                        <div key={index} className="text-sm text-slate-600 dark:text-slate-400 p-2 bg-slate-50 dark:bg-slate-700 rounded">
                          {change}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* パフォーマンス要因 */}
                  <div>
                    <h4 className="font-medium text-slate-900 dark:text-white mb-3">パフォーマンス要因</h4>
                    <div className="space-y-2">
                      {comparisonData.analysis.aiLearningInsights.performanceFactors.map((factor, index) => (
                        <div key={index} className="text-sm text-slate-600 dark:text-slate-400 p-2 bg-slate-50 dark:bg-slate-700 rounded">
                          {factor}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ToolLayout>
  )
}
