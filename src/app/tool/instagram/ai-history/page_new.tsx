'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ToolLayout from '../../components/ToolLayout'

interface MasterContext {
  id: string
  userId: string
  sns: string
  status: 'active' | 'archived'
  version: number
  createdAt: Date
  updatedAt: Date
  planData: {
    goalName: string
    brandConcept: string
    targetAudience: string
    followerGain: number
    planPeriod: string
    goalCategory: string
    currentFollowers: number
    strategyValues?: string[]
  }
  aiStrategy?: any
  simulation?: any
}

interface ContextStats {
  totalStrategies: number
  activeStrategies: number
  archivedStrategies: number
  successPatterns: number
  averageFollowerGain: number
}

export default function InstagramAiHistoryPage() {
  const { user } = useAuth()
  
  // 状態管理
  const [contexts, setContexts] = useState<MasterContext[]>([])
  const [stats, setStats] = useState<ContextStats | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedContext, setSelectedContext] = useState<string | null>(null)

  // マスターコンテキスト取得
  const fetchMasterContexts = async () => {
    if (!user) return

    setIsLoading(true)
    setError('')

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/master-contexts', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('データの取得に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setContexts(data.contexts)
        setStats(data.stats)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('マスターコンテキスト取得エラー:', error)
      setError(error instanceof Error ? error.message : 'データの取得に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  // 初回読み込み
  useEffect(() => {
    fetchMasterContexts()
  }, [user])

  // 認証チェック
  if (!user) {
    return (
      <ToolLayout title="Instagram AI履歴">
        <div className="text-center py-12">
          <p className="text-slate-600 dark:text-slate-400">ログインが必要です</p>
        </div>
      </ToolLayout>
    )
  }

  return (
    <ToolLayout 
      title="Instagram AI履歴"
      subtitle="蓄積された戦略データが、あなた専用のAIアドバイザーを育てています"
    >
      <div className="max-w-6xl mx-auto">

        {/* AI資産ダッシュボード */}
        {stats && (
          <div className="bg-gradient-to-r from-[#ff8a15] to-orange-600 rounded-lg p-6 text-white mb-8">
            <h2 className="text-xl font-bold mb-4 flex items-center">
              💎 AI資産の価値
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{stats.totalStrategies}</div>
                <div className="text-sm text-orange-100">戦略実行回数</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{stats.successPatterns}</div>
                <div className="text-sm text-orange-100">成功パターン</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{stats.averageFollowerGain}</div>
                <div className="text-sm text-orange-100">平均目標増加</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{stats.activeStrategies}</div>
                <div className="text-sm text-orange-100">アクティブ戦略</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">{stats.archivedStrategies}</div>
                <div className="text-sm text-orange-100">過去の戦略</div>
              </div>
            </div>
            <div className="mt-4 text-center">
              <p className="text-orange-100 text-sm">
                🎉 使うほど賢くなるAI！あなたの成功パターンを学習中...
              </p>
            </div>
          </div>
        )}

        {/* エラー表示 */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700 text-sm">{error}</p>
            <button
              onClick={fetchMasterContexts}
              className="mt-2 text-red-600 hover:text-red-800 text-sm underline"
            >
              再試行
            </button>
          </div>
        )}

        {/* ローディング表示 */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-flex flex-col items-center space-y-4">
              <div className="w-8 h-8 border-2 border-[#ff8a15] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-600 dark:text-slate-400">AI資産を読み込み中...</p>
            </div>
          </div>
        )}

        {/* 戦略履歴リスト */}
        {!isLoading && contexts.length === 0 && !error && (
          <div className="text-center py-12">
            <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-8">
              <div className="text-6xl mb-4">🌱</div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
                AI資産を育て始めましょう
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-4">
                まだ戦略データがありません。planページで最初の戦略を作成してみましょう。
              </p>
              <a
                href="/tool/instagram/plan"
                className="inline-flex items-center px-4 py-2 bg-[#ff8a15] hover:bg-orange-600 text-white rounded-md transition-colors"
              >
                📋 戦略を作成する
              </a>
            </div>
          </div>
        )}

        {/* 戦略カードリスト */}
        {contexts.length > 0 && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                📚 戦略履歴 ({contexts.length}件)
              </h2>
              <button
                onClick={fetchMasterContexts}
                className="text-sm text-[#ff8a15] hover:text-orange-600 flex items-center space-x-1"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span>更新</span>
              </button>
            </div>

            {contexts.map((context) => (
              <div
                key={context.id}
                className={`bg-white dark:bg-slate-800 rounded-lg border-2 transition-all ${
                  context.status === 'active' 
                    ? 'border-[#ff8a15] shadow-lg' 
                    : 'border-slate-200 dark:border-slate-700 shadow-sm'
                }`}
              >
                {/* カードヘッダー */}
                <div className="p-6 border-b border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-3 h-3 rounded-full ${
                        context.status === 'active' ? 'bg-green-500' : 'bg-slate-400'
                      }`}></div>
                      <div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {context.planData.goalName || 'Instagram戦略'}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {new Date(context.createdAt).toLocaleDateString('ja-JP', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })} 作成
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        context.status === 'active'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400'
                      }`}>
                        {context.status === 'active' ? 'アクティブ' : 'アーカイブ'}
                      </span>
                      <span className="text-xs text-slate-500">v{context.version}</span>
                    </div>
                  </div>
                </div>

                {/* カード詳細 */}
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <span className="text-sm text-slate-600 dark:text-slate-400">ブランド</span>
                      <p className="font-medium">{context.planData.brandConcept || '未設定'}</p>
                    </div>
                    <div>
                      <span className="text-sm text-slate-600 dark:text-slate-400">ターゲット</span>
                      <p className="font-medium">{context.planData.targetAudience || '未設定'}</p>
                    </div>
                    <div>
                      <span className="text-sm text-slate-600 dark:text-slate-400">目標</span>
                      <p className="font-medium">+{context.planData.followerGain}人 / {context.planData.planPeriod}</p>
                    </div>
                  </div>

                  {/* 選択した戦略 */}
                  {context.planData.strategyValues && context.planData.strategyValues.length > 0 && (
                    <div className="mb-4">
                      <span className="text-sm text-slate-600 dark:text-slate-400 block mb-2">選択した戦略</span>
                      <div className="flex flex-wrap gap-2">
                        {context.planData.strategyValues.map((strategy, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 text-xs rounded"
                          >
                            {strategy}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 詳細表示ボタン */}
                  <button
                    onClick={() => setSelectedContext(selectedContext === context.id ? null : context.id)}
                    className="text-[#ff8a15] hover:text-orange-600 text-sm flex items-center space-x-1"
                  >
                    <span>{selectedContext === context.id ? '詳細を隠す' : 'AI戦略を確認'}</span>
                    <svg 
                      className={`w-4 h-4 transition-transform ${selectedContext === context.id ? 'rotate-180' : ''}`}
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* AI戦略詳細 */}
                  {selectedContext === context.id && context.aiStrategy && (
                    <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
                      <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-3">
                        🤖 AI戦略提案
                      </h4>
                      {context.aiStrategy.strategy && (
                        <div className="mb-4">
                          <h5 className="font-medium text-slate-800 dark:text-slate-200 mb-2">
                            {context.aiStrategy.strategy.title}
                          </h5>
                          <div className="text-sm text-slate-600 dark:text-slate-400">
                            {typeof context.aiStrategy.strategy.content === 'string' 
                              ? context.aiStrategy.strategy.content.split('\n').map((line: string, index: number) => (
                                  <p key={index} className="mb-1">{line}</p>
                                ))
                              : <p>戦略内容が取得できませんでした</p>
                            }
                          </div>
                        </div>
                      )}
                      {context.aiStrategy.worldView && (
                        <div>
                          <h5 className="font-medium text-slate-800 dark:text-slate-200 mb-2">世界観設定</h5>
                          <div className="text-sm text-slate-600 dark:text-slate-400 space-y-1">
                            <p><strong>メインカラー:</strong> {context.aiStrategy.worldView.mainColor}</p>
                            <p><strong>フォント:</strong> {context.aiStrategy.worldView.font}</p>
                            <p><strong>トーン:</strong> {context.aiStrategy.worldView.tone}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ToolLayout>
  )
}
