'use client'

import React from 'react'

interface Insight {
  id: string
  type: 'statistical' | 'ai_predicted' | 'custom_logic'
  category: string
  title: string
  description: string
  impact: 'high' | 'medium' | 'low'
  confidence: number
  dataPoints: Array<{ metric: string; value: string }>
  actionSteps: string[]
  expectedOutcome: string
  timeline: string
  source: string
}

interface HybridInsightsProps {
  insights: {
    statistical: Insight[]
    aiPredicted: Insight[]
    customLogic: Insight[]
  }
  isGenerating: boolean
  error: string
}

export default function HybridInsights({ insights, isGenerating, error }: HybridInsightsProps) {
  const InsightCard = ({ insight, colorScheme }: { insight: Insight; colorScheme: string }) => (
    <div className={`bg-gradient-to-br ${colorScheme} rounded-xl p-6 border ${colorScheme.includes('blue') ? 'border-blue-200 dark:border-blue-700' : colorScheme.includes('purple') ? 'border-purple-200 dark:border-purple-700' : 'border-green-200 dark:border-green-700'}`}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center space-x-2 mb-2">
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${colorScheme.includes('blue') ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' : colorScheme.includes('purple') ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300' : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'}`}>
              {insight.category}
            </span>
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
              insight.impact === 'high' ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' :
              insight.impact === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' :
              'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
            }`}>
              {insight.impact === 'high' ? '高影響' : insight.impact === 'medium' ? '中影響' : '低影響'}
            </span>
          </div>
          <h5 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">{insight.title}</h5>
        </div>
        <div className="text-right">
          <div className="text-sm text-slate-600 dark:text-slate-400">信頼度</div>
          <div className={`text-2xl font-bold ${colorScheme.includes('blue') ? 'text-blue-600 dark:text-blue-400' : colorScheme.includes('purple') ? 'text-purple-600 dark:text-purple-400' : 'text-green-600 dark:text-green-400'}`}>
            {insight.confidence}%
          </div>
        </div>
      </div>
      
      <p className="text-slate-600 dark:text-slate-400 mb-4">{insight.description}</p>
      
      {/* データポイント */}
      <div className="bg-white dark:bg-slate-700 rounded-lg p-4 mb-4">
        <h6 className="font-semibold text-slate-800 dark:text-slate-200 mb-3">📈 データポイント</h6>
        <div className="space-y-2">
          {insight.dataPoints.map((point: any, index: number) => (
            <div key={index} className="flex justify-between items-center text-sm">
              <span className="text-slate-600 dark:text-slate-400">{point.metric}</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">{point.value}</span>
            </div>
          ))}
        </div>
      </div>
      
      {/* アクションステップ */}
      <div className="bg-white dark:bg-slate-700 rounded-lg p-4 mb-4">
        <h6 className="font-semibold text-slate-800 dark:text-slate-200 mb-3">✅ 実行ステップ</h6>
        <ul className="space-y-1">
          {insight.actionSteps.map((step: any, index: number) => (
            <li key={index} className="text-sm text-slate-600 dark:text-slate-400 flex items-start">
              <span className={`w-1.5 h-1.5 rounded-full mt-2 mr-2 flex-shrink-0 ${colorScheme.includes('blue') ? 'bg-blue-500' : colorScheme.includes('purple') ? 'bg-purple-500' : 'bg-green-500'}`}></span>
              {step}
            </li>
          ))}
        </ul>
      </div>
      
      {/* 期待結果とタイムライン */}
      <div className="flex justify-between items-center text-sm">
        <div>
          <span className="text-slate-600 dark:text-slate-400">期待結果: </span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">{insight.expectedOutcome}</span>
        </div>
        <div>
          <span className="text-slate-600 dark:text-slate-400">期間: </span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">{insight.timeline}</span>
        </div>
      </div>
      
      {/* ソース表示 */}
      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>ソース: {insight.source}</span>
          <span className={`px-2 py-1 rounded-full ${colorScheme.includes('blue') ? 'bg-slate-100 dark:bg-slate-600' : colorScheme.includes('purple') ? 'bg-purple-100 dark:bg-purple-600' : 'bg-green-100 dark:bg-green-600'}`}>
            {insight.type === 'statistical' ? '統計分析' : insight.type === 'ai_predicted' ? 'AI予測' : '独自ロジック'}
          </span>
        </div>
      </div>
    </div>
  )

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700 mb-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">💡 実行可能なインサイトと改善提案</h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">データに基づいた具体的な改善アクション</p>
        </div>
        {isGenerating && (
          <div className="flex items-center space-x-2 text-blue-600 dark:text-blue-400">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-sm">インサイト生成中...</span>
          </div>
        )}
      </div>

      {/* エラー表示 */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        </div>
      )}

      {/* 統計分析インサイト */}
      {insights.statistical.length > 0 && (
        <div className="space-y-4 mb-8">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-blue-600 dark:text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z"/>
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-slate-800 dark:text-slate-200">📊 統計分析インサイト</h4>
            <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-xs font-medium rounded-full">
              自社ロジック
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {insights.statistical.map((insight) => (
              <InsightCard key={insight.id} insight={insight} colorScheme="from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20" />
            ))}
          </div>
        </div>
      )}

      {/* AI予測インサイト */}
      {insights.aiPredicted.length > 0 && (
        <div className="space-y-4 mb-8">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-slate-800 dark:text-slate-200">🤖 AI予測インサイト</h4>
            <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 text-xs font-medium rounded-full">
              AI + 自社ロジック
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {insights.aiPredicted.map((insight) => (
              <InsightCard key={insight.id} insight={insight} colorScheme="from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20" />
            ))}
          </div>
        </div>
      )}

      {/* 独自ロジックインサイト */}
      {insights.customLogic.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd"/>
              </svg>
            </div>
            <h4 className="text-lg font-semibold text-slate-800 dark:text-slate-200">💡 独自ロジックインサイト</h4>
            <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs font-medium rounded-full">
              自社ロジック
            </span>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {insights.customLogic.map((insight) => (
              <InsightCard key={insight.id} insight={insight} colorScheme="from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20" />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
