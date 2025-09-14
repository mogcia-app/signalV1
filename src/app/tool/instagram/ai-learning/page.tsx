'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ToolLayout from '../../components/ToolLayout'

interface AILearningData {
  userId: string
  totalFeedback: number
  expectationAccuracy: number
  featurePreferences: {
    [key: string]: {
      positive: number
      negative: number
      neutral: number
    }
  }
  performancePatterns: {
    [key: string]: {
      count: number
      satisfaction: number
    }
  }
  satisfactionHistory: Array<{
    satisfaction: number
    expectation: string
    timestamp: Date
  }>
  createdAt: Date
  updatedAt: Date
}

interface LearningProgress {
  totalDataPoints: number
  accuracyTrend: number[]
  satisfactionTrend: number[]
  featureLearningProgress: {
    feature: string
    confidence: number
    trend: 'improving' | 'stable' | 'declining'
  }[]
  performanceInsights: {
    pattern: string
    impact: 'positive' | 'negative' | 'neutral'
    confidence: number
  }[]
}

export default function InstagramAILearningPage() {
  const { user } = useAuth()
  
  // 状態管理
  const [learningData, setLearningData] = useState<AILearningData | null>(null)
  const [learningProgress, setLearningProgress] = useState<LearningProgress | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // AI学習データを取得
  const fetchLearningData = async () => {
    if (!user) return

    setIsLoading(true)
    setError('')

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/ai-learning', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setLearningData(result.data.learningData)
          setLearningProgress(result.data.progress)
        } else {
          setError('AI学習データの取得に失敗しました')
        }
      } else {
        setError('AI学習データの取得に失敗しました')
      }
    } catch (error) {
      console.error('AI学習データ取得エラー:', error)
      setError('AI学習データの取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  // コンポーネントマウント時にデータを取得
  useEffect(() => {
    fetchLearningData()
  }, [user])

  // 信頼度の色を取得
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-600'
    if (confidence >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  // トレンドアイコンを取得
  const getTrendIcon = (trend: 'improving' | 'stable' | 'declining') => {
    switch (trend) {
      case 'improving':
        return <span className="text-green-600">↗️</span>
      case 'declining':
        return <span className="text-red-600">↘️</span>
      case 'stable':
        return <span className="text-gray-600">→</span>
    }
  }

  // 影響の色を取得
  const getImpactColor = (impact: 'positive' | 'negative' | 'neutral') => {
    switch (impact) {
      case 'positive':
        return 'text-green-600'
      case 'negative':
        return 'text-red-600'
      case 'neutral':
        return 'text-gray-600'
    }
  }

  return (
    <ToolLayout
      title="AI学習進捗"
      subtitle="AIがあなたの投稿パターンを学習し、分析精度を向上させています。"
    >
      <div className="space-y-6">
        {/* ローディング状態 */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#ff8a15] border-t-transparent mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">AI学習データを読み込み中...</p>
          </div>
        )}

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

        {/* AI学習データ表示 */}
        {learningData && learningProgress && (
          <div className="space-y-6">
            {/* 学習概要 */}
            <div className="bg-gradient-to-r from-[#ff8a15] to-[#ff6b00] rounded-lg p-6 text-white">
              <h2 className="text-2xl font-bold mb-2">
                🤖 AI学習進捗
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="bg-white/20 rounded-lg p-4">
                  <div className="text-3xl font-bold">{learningData.totalFeedback}</div>
                  <div className="text-sm opacity-90">学習データ数</div>
                </div>
                <div className="bg-white/20 rounded-lg p-4">
                  <div className="text-3xl font-bold">{learningData.expectationAccuracy}%</div>
                  <div className="text-sm opacity-90">予測精度</div>
                </div>
                <div className="bg-white/20 rounded-lg p-4">
                  <div className="text-3xl font-bold">
                    {Object.keys(learningData.featurePreferences).length}
                  </div>
                  <div className="text-sm opacity-90">学習済み特徴</div>
                </div>
              </div>
            </div>

            {/* 学習精度の推移 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                📈 学習精度の推移
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 予測精度 */}
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white mb-3">予測精度</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">現在の精度:</span>
                      <span className={`font-medium ${getConfidenceColor(learningData.expectationAccuracy)}`}>
                        {learningData.expectationAccuracy}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div 
                        className="bg-[#ff8a15] h-2 rounded-full transition-all duration-1000"
                        style={{ width: `${learningData.expectationAccuracy}%` }}
                      ></div>
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {learningData.expectationAccuracy >= 80 ? '優秀な精度です！' :
                       learningData.expectationAccuracy >= 60 ? '良好な精度です' :
                       'まだ学習中です。より多くの評価データを提供してください。'}
                    </div>
                  </div>
                </div>

                {/* 学習データ数 */}
                <div>
                  <h4 className="font-medium text-slate-900 dark:text-white mb-3">学習データ数</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">累計データ:</span>
                      <span className="font-medium text-slate-900 dark:text-white">
                        {learningData.totalFeedback}件
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                      <div 
                        className="bg-blue-500 h-2 rounded-full transition-all duration-1000"
                        style={{ width: `${Math.min(100, (learningData.totalFeedback / 50) * 100)}%` }}
                      ></div>
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {learningData.totalFeedback >= 50 ? '十分な学習データがあります' :
                       learningData.totalFeedback >= 20 ? '学習データが蓄積されています' :
                       'より多くの評価データを提供してください。'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 特徴学習進捗 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                🎯 特徴学習進捗
              </h3>
              
              <div className="space-y-4">
                {learningProgress.featureLearningProgress.map((feature, index) => (
                  <div key={index} className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-slate-900 dark:text-white">
                        {feature.feature}
                      </h4>
                      <div className="flex items-center space-x-2">
                        {getTrendIcon(feature.trend)}
                        <span className={`font-medium ${getConfidenceColor(feature.confidence)}`}>
                          {feature.confidence}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className="bg-[#ff8a15] h-2 rounded-full transition-all duration-1000"
                        style={{ width: `${feature.confidence}%` }}
                      ></div>
                    </div>
                    <div className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      {feature.trend === 'improving' ? '学習が進んでいます' :
                       feature.trend === 'stable' ? '安定した学習状態' :
                       '学習に課題があります'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* パフォーマンスインサイト */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                💡 パフォーマンスインサイト
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {learningProgress.performanceInsights.map((insight, index) => (
                  <div key={index} className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                        insight.impact === 'positive' ? 'bg-green-500 text-white' :
                        insight.impact === 'negative' ? 'bg-red-500 text-white' :
                        'bg-gray-500 text-white'
                      }`}>
                        {insight.impact === 'positive' ? '✓' : insight.impact === 'negative' ? '✗' : '○'}
                      </div>
                      <div className="flex-1">
                        <p className="text-slate-700 dark:text-slate-300 mb-1">
                          {insight.pattern}
                        </p>
                        <div className="flex items-center justify-between">
                          <span className={`text-sm font-medium ${getImpactColor(insight.impact)}`}>
                            {insight.impact === 'positive' ? 'ポジティブ' :
                             insight.impact === 'negative' ? 'ネガティブ' : 'ニュートラル'}
                          </span>
                          <span className={`text-sm ${getConfidenceColor(insight.confidence)}`}>
                            信頼度: {insight.confidence}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 学習履歴 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                📚 学習履歴
              </h3>
              
              <div className="space-y-3">
                {learningData.satisfactionHistory.slice(-10).reverse().map((entry, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        entry.expectation === 'exceeded' ? 'bg-green-500 text-white' :
                        entry.expectation === 'met' ? 'bg-blue-500 text-white' :
                        'bg-red-500 text-white'
                      }`}>
                        {entry.satisfaction}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-slate-900 dark:text-white">
                          {entry.expectation === 'exceeded' ? '期待を上回った' :
                           entry.expectation === 'met' ? '期待通り' : '期待を下回った'}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(entry.timestamp).toLocaleDateString('ja-JP')}
                        </div>
                      </div>
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      満足度: {entry.satisfaction}/5
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 学習促進のヒント */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold mb-3 text-blue-900 dark:text-blue-100">
                💡 AI学習を促進するヒント
              </h3>
              <div className="space-y-2 text-blue-800 dark:text-blue-200">
                <p>• 投稿後に「評価」ボタンからフィードバックを提供してください</p>
                <p>• 期待と実際の結果の違いを具体的にコメントしてください</p>
                <p>• 定期的に評価することで、AIの学習精度が向上します</p>
                <p>• 異なる投稿タイプや時間帯での評価が特に有効です</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  )
}
