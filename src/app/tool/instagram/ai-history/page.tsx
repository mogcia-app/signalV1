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
  // Phase 1-2で追加されたフィールド
  searchMetadata?: {
    searchKeywords: string[]
    categoryTags: string[]
    searchSummary: string
  }
  performance?: {
    actualFollowerGain?: number
    actualEngagementRate?: number
    actualReachIncrease?: number
    successRate?: number
    completionRate?: number
    userRating?: number
    userFeedback?: string
    startDate?: Date
    endDate?: Date
    lastUpdated?: Date
  }
}

interface ContextStats {
  totalStrategies: number
  activeStrategies: number
  archivedStrategies: number
  successPatterns: number
  averageFollowerGain: number
  averageActualGain?: number | null // 実際の成果平均（データがある場合のみ）
  // Phase 1-2で追加された統計情報
  totalKeywords: number
  averageSuccessRate: number
  completedStrategies: number
  categoryCounts: Record<string, number>
}

export default function InstagramAiHistoryPage() {
  const { user } = useAuth()
  
  // 状態管理
  const [contexts, setContexts] = useState<MasterContext[]>([])
  const [originalContexts, setOriginalContexts] = useState<MasterContext[]>([]) // 検索前のオリジナル
  const [stats, setStats] = useState<ContextStats | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedContext, setSelectedContext] = useState<string | null>(null)
  
  // UX改善用の状態
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [viewMode, setViewMode] = useState<'simple' | 'advanced'>('simple')
  const [showHelp, setShowHelp] = useState(false)

  // 検索機能の状態
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [searchStats, setSearchStats] = useState<any>(null)
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([])
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false)
  const [searchFilters, setSearchFilters] = useState({
    searchType: 'hybrid' as 'semantic' | 'keyword' | 'hybrid',
    status: '' as '' | 'active' | 'archived',
    minSuccessRate: 0,
    minRating: 0
  })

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
        setOriginalContexts(data.contexts) // オリジナルデータを保存
        setStats(data.stats)
        
        // 初回訪問の場合、オンボーディングを表示
        if (data.contexts?.length === 0) {
          setShowOnboarding(true)
        }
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

  // 自然言語検索
  const performSearch = async () => {
    if (!user || !searchQuery.trim()) return

    setIsSearching(true)
    setError('')

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/search-strategies', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: searchQuery,
          searchType: searchFilters.searchType,
          topK: 20,
          minSimilarity: 0.6,
          filters: {
            status: searchFilters.status || undefined,
            performanceRange: {
              minSuccessRate: searchFilters.minSuccessRate > 0 ? searchFilters.minSuccessRate : undefined,
              minRating: searchFilters.minRating > 0 ? searchFilters.minRating : undefined
            }
          }
        })
      })

      if (!response.ok) {
        throw new Error('検索に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setSearchResults(data.contexts)
        setContexts(data.contexts) // 表示を検索結果に切り替え
        setSearchStats(data.searchStats)
        setSearchSuggestions(data.suggestions || [])
        console.log('✅ 検索完了:', data.searchStats)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('検索エラー:', error)
      setError(error instanceof Error ? error.message : '検索に失敗しました')
    } finally {
      setIsSearching(false)
    }
  }

  // 検索リセット
  const resetSearch = () => {
    setSearchQuery('')
    setSearchResults([])
    setSearchStats(null)
    setSearchSuggestions([])
    setContexts(originalContexts) // オリジナルデータに戻す
    setError('')
  }

  // 検索提案をクリック
  const handleSuggestionClick = (suggestion: string) => {
    setSearchQuery(suggestion)
    // 自動で検索実行
    setTimeout(() => {
      performSearch()
    }, 100)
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

  // オンボーディングコンポーネント
  const OnboardingModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-8 max-w-md mx-4 shadow-2xl">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">🎯</div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            AI資産へようこそ！
          </h2>
          <p className="text-slate-600 dark:text-slate-400">
            ここではあなたの戦略履歴とAIの成長を確認できます
        </p>
      </div>

        <div className="space-y-4 mb-6">
          <div className="flex items-start space-x-3">
            <div className="text-2xl">📈</div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">戦略履歴</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">過去の戦略とその効果を確認</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="text-2xl">🤖</div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">AI成長</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">データが蓄積されるほどAIが賢くなります</p>
            </div>
          </div>
          <div className="flex items-start space-x-3">
            <div className="text-2xl">🔍</div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">検索機能</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">過去の戦略を簡単に見つけられます</p>
            </div>
          </div>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setShowOnboarding(false)}
            className="flex-1 px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          >
            スキップ
          </button>
          <button
            onClick={() => {
              setShowOnboarding(false)
              window.open('/tool/instagram/plan', '_blank')
            }}
            className="flex-1 px-4 py-2 bg-[#ff8a15] hover:bg-orange-600 text-white rounded-lg transition-colors"
          >
            最初の戦略を作る
          </button>
        </div>
      </div>
    </div>
  )

  // ヘルプモーダル
  const HelpModal = () => (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-slate-800 rounded-xl p-8 max-w-2xl mx-4 shadow-2xl max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            💡 AI資産ページの使い方
          </h2>
          <button
            onClick={() => setShowHelp(false)}
            className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">📊 戦略データとは</h3>
            <p className="text-slate-600 dark:text-slate-400">
              過去に作成した戦略の情報です。目標、ターゲット、選択した戦略、AIの提案などが含まれます。
              データが増えるほど、AIがあなたの傾向を学習し、より良いアドバイスを提供できます。
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">🔍 検索機能</h3>
            <p className="text-slate-600 dark:text-slate-400">
              「フォロワー増加」「リール投稿」など、自然な言葉で過去の戦略を検索できます。
              AIが内容を理解して、関連する戦略を見つけてくれます。
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">💎 成功パターン</h3>
            <p className="text-slate-600 dark:text-slate-400">
              効果があった戦略の組み合わせや、よく使う設定などです。
              AIがこれらのパターンを学習し、新しい戦略提案に活用します。
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">📈 統計データの見方</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-2">
              <strong>成功パターン：</strong>効果があった戦略の数です。AIがこれらを学習して、より良い提案をします。
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              <strong>改善ポイント：</strong>学習機会となった戦略の数です。失敗も貴重なデータとしてAIの成長に活用されます。
            </p>
          </div>
          
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">🤖 AI学習</h3>
            <p className="text-slate-600 dark:text-slate-400">
              あなたの戦略履歴を分析し、成功しやすいパターンや好みの傾向を学習します。
              データが蓄積されるほど、よりパーソナライズされたアドバイスが可能になります。
                </p>
              </div>

          <div className="bg-blue-50 dark:bg-blue-900 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">💡 おすすめの使い方</h4>
            <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
              <li>• 定期的に新しい戦略を作成してデータを蓄積</li>
              <li>• 過去の成功例を検索して参考にする</li>
              <li>• シンプル表示で概要を把握、詳細表示で深掘り</li>
              <li>• 戦略の効果を記録して学習データを改善</li>
            </ul>
          </div>
        </div>
        
        <div className="mt-6 text-center">
          <button
            onClick={() => setShowHelp(false)}
            className="px-6 py-2 bg-[#ff8a15] hover:bg-orange-600 text-white rounded-lg transition-colors"
          >
            理解しました
          </button>
        </div>
      </div>
    </div>
  )

    return (
    <ToolLayout 
      title="Instagram AI履歴"
      subtitle="蓄積された戦略データが、あなた専用のAIアドバイザーを育てています"
    >
      {showOnboarding && <OnboardingModal />}
      {showHelp && <HelpModal />}
      
      <div className="max-w-6xl mx-auto">
        {/* 表示モード切り替えとヘルプ */}
        <div className="mb-8 flex justify-end items-center">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode(viewMode === 'simple' ? 'advanced' : 'simple')}
              className="px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              {viewMode === 'simple' ? '詳細表示' : 'シンプル表示'}
            </button>
            <button
              onClick={() => setShowHelp(true)}
              className="p-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
              title="ヘルプ"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
          </div>
        </div>

        {/* 検索セクション（シンプル/アドバンスモード対応） */}
        {(contexts.length > 0 || searchResults.length > 0) && (
          <div className="mb-8">
            <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center">
                🔍 {viewMode === 'simple' ? '戦略を探す' : '戦略を検索'}
              </h2>
              
              {viewMode === 'simple' ? (
                /* シンプル検索 */
                <div className="space-y-4">
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <input
                        type="text"
                        placeholder="探したい戦略を入力してください（例：フォロワー増加、リール投稿）"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && performSearch()}
                        className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>
              <button
                      onClick={performSearch}
                      disabled={!searchQuery.trim() || isSearching}
                      className="px-6 py-3 bg-[#ff8a15] hover:bg-orange-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                      {isSearching ? '検索中...' : '検索'}
              </button>
                  </div>
                  
                  {searchQuery && (
                    <button
                      onClick={resetSearch}
                      className="text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                    >
                      ✕ 検索をリセット
                    </button>
                  )}
                </div>
              ) : (
                /* アドバンス検索（元の複雑な検索機能） */
                <div>
            
            {/* メイン検索バー */}
            <div className="flex gap-3 mb-4">
              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="例: フォロワー増加に成功した戦略、リールで効果があった事例..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && performSearch()}
                  className="w-full px-4 py-3 pr-12 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                />
                {searchQuery && (
                  <button
                    onClick={resetSearch}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
              <button
                onClick={performSearch}
                disabled={!searchQuery.trim() || isSearching}
                className="px-6 py-3 bg-[#ff8a15] hover:bg-orange-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-2"
              >
                {isSearching ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>検索中...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <span>検索</span>
                  </>
                )}
              </button>
              <button
                onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                className="px-4 py-3 border border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg transition-colors"
                title="詳細検索"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 100 4m0-4v2m0-6V4" />
                </svg>
              </button>
            </div>

            {/* 詳細検索オプション */}
            {showAdvancedSearch && (
              <div className="border-t border-slate-200 dark:border-slate-600 pt-4 mt-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      検索タイプ
                    </label>
                    <select
                      value={searchFilters.searchType}
                      onChange={(e) => setSearchFilters(prev => ({ ...prev, searchType: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="hybrid">ハイブリッド（推奨）</option>
                      <option value="semantic">意味検索</option>
                      <option value="keyword">キーワード検索</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      ステータス
                    </label>
                    <select
                      value={searchFilters.status}
                      onChange={(e) => setSearchFilters(prev => ({ ...prev, status: e.target.value as any }))}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="">すべて</option>
                      <option value="active">アクティブ</option>
                      <option value="archived">アーカイブ</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      最低成功率 (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={searchFilters.minSuccessRate}
                      onChange={(e) => setSearchFilters(prev => ({ ...prev, minSuccessRate: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                      最低評価 (★)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="5"
                      value={searchFilters.minRating}
                      onChange={(e) => setSearchFilters(prev => ({ ...prev, minRating: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 検索提案 */}
            {searchSuggestions.length > 0 && (
              <div className="mt-4">
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">💡 関連する検索提案:</p>
                <div className="flex flex-wrap gap-2">
                  {searchSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="px-3 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 text-sm rounded-full transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 検索統計 */}
            {searchStats && (
              <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600 dark:text-slate-400">
                    「{searchStats.query}」の検索結果: {searchStats.totalFound}件 
                    ({searchStats.processingTime}ms)
                  </span>
                  <div className="flex items-center space-x-4 text-xs">
                    {searchStats.semanticResults > 0 && (
                      <span className="text-blue-600">
                        意味検索: {searchStats.semanticResults}件
                      </span>
                    )}
                    {searchStats.keywordResults > 0 && (
                      <span className="text-green-600">
                        キーワード: {searchStats.keywordResults}件
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 学習インサイト（プレビュー）*/}
        {contexts.length > 0 && (
          <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900 dark:to-blue-900 rounded-lg p-6 mb-8 border border-purple-200 dark:border-purple-700">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center">
              🧠 AI学習インサイト（開発中）
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {contexts.length * 3}
                </div>
                <div className="text-sm text-purple-700 dark:text-purple-300">学習データポイント</div>
                <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">戦略 × 実行 × 結果</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">85%</div>
                <div className="text-sm text-blue-700 dark:text-blue-300">予測精度（想定）</div>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">失敗パターンから学習</p>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {Math.round(contexts.length * 0.7)}
                </div>
                <div className="text-sm text-emerald-700 dark:text-emerald-300">改善提案可能</div>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">実行可能なアクション</p>
              </div>
            </div>
            <div className="mt-4 text-center">
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                💡 投稿実行データを蓄積することで、より精度の高い学習・改善提案が可能になります
              </p>
              <div className="mt-3">
                <span className="inline-flex items-center px-3 py-1 bg-purple-100 dark:bg-purple-800 text-purple-800 dark:text-purple-200 text-xs rounded-full">
                  🚀 Phase 4で実装予定: 投稿実行追跡システム
                </span>
              </div>
            </div>
          </div>
        )}

        {/* AI資産ダッシュボード */}
        {stats && (
          <div className="space-y-6 mb-8">
            {viewMode === 'simple' ? (
              /* シンプルモード：重要な情報のみ */
              <div className="bg-gradient-to-r from-[#ff8a15] to-orange-600 rounded-lg p-6 text-white">
                <h2 className="text-xl font-bold mb-4 flex items-center">
                  📊 あなたの戦略データ
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold">{stats.totalStrategies}</div>
                    <div className="text-orange-100">作成した戦略</div>
                    <p className="text-xs text-orange-200 mt-1">データが増えるほどAIが賢くなります</p>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold">{stats.successPatterns}</div>
                    <div className="text-orange-100">成功パターン</div>
                    <p className="text-xs text-orange-200 mt-1">効果的な戦略の組み合わせ</p>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold">
                      {stats.totalStrategies - stats.successPatterns}
                    </div>
                    <div className="text-orange-100">改善ポイント</div>
                    <p className="text-xs text-orange-200 mt-1">学習機会となった戦略</p>
                  </div>
                </div>
                <div className="mt-6 text-center">
                  <p className="text-orange-100">
                    🎉 戦略を作るほど、あなた専用のAIアドバイザーが成長します！
                  </p>
                </div>
              </div>
            ) : (
              /* アドバンスモード：詳細統計 */
              <>
                <div className="bg-gradient-to-r from-[#ff8a15] to-orange-600 rounded-lg p-6 text-white">
                  <h2 className="text-xl font-bold mb-4 flex items-center">
                    💎 AI資産の価値
                  </h2>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold">{stats.totalStrategies}</div>
                      <div className="text-sm text-orange-100">作成した戦略</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{stats.successPatterns}</div>
                      <div className="text-sm text-orange-100">成功パターン</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">
                        {stats.totalStrategies - stats.successPatterns}
                      </div>
                      <div className="text-sm text-orange-100">改善ポイント</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold">{stats.activeStrategies}</div>
                      <div className="text-sm text-orange-100">アクティブ戦略</div>
                    </div>
                  </div>
                  <div className="mt-4 text-center">
                    <p className="text-orange-100 text-sm">
                      🎉 使うほど賢くなるAI！あなたの成功パターンを学習中...
                    </p>
                  </div>
                </div>

            {/* 詳細統計カード */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* 学習データ統計 */}
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center">
                  🧠 学習データ
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">蓄積キーワード</span>
                    <span className="font-bold text-[#ff8a15]">{stats.totalKeywords || 0}個</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">完了戦略</span>
                    <span className="font-bold text-green-600">{stats.completedStrategies || 0}件</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">平均成功率</span>
                    <span className="font-bold text-blue-600">{stats.averageSuccessRate || 0}%</span>
                  </div>
                </div>
              </div>

              {/* 成功パターン分析 */}
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center">
                  📊 成功パターン
                </h3>
                <div className="space-y-3">
                  {stats.categoryCounts && Object.keys(stats.categoryCounts).length > 0 ? (
                    Object.entries(stats.categoryCounts)
                      .sort(([,a], [,b]) => (b as number) - (a as number))
                      .slice(0, 3)
                      .map(([category, count], index) => (
                        <div key={category} className="flex justify-between items-center">
                          <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center">
                            <span className={`w-2 h-2 rounded-full mr-2 ${
                              index === 0 ? 'bg-[#ff8a15]' : 
                              index === 1 ? 'bg-blue-500' : 'bg-green-500'
                            }`}></span>
                            {category}
                          </span>
                          <span className="font-bold text-slate-900 dark:text-slate-100">{count}回</span>
                        </div>
                      ))
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">データが蓄積されると表示されます</p>
                  )}
                </div>
              </div>

              {/* AI成長指標 */}
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center">
                  🚀 AI成長指標
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">学習レベル</span>
                    <span className="font-bold text-purple-600">
                      {stats.totalStrategies < 5 ? '初級' : 
                       stats.totalStrategies < 15 ? '中級' : '上級'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">データ価値</span>
                    <span className="font-bold text-emerald-600">
                      {stats.totalKeywords < 50 ? '成長中' :
                       stats.totalKeywords < 200 ? '価値あり' : '高価値'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-slate-600 dark:text-slate-400">専門性</span>
                    <span className="font-bold text-indigo-600">
                      {stats.successPatterns < 3 ? '汎用' :
                       stats.successPatterns < 6 ? '特化型' : 'エキスパート'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 成長プログレスバー */}
            {stats.totalStrategies > 0 && (
              <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-slate-800 dark:to-slate-700 rounded-lg p-6 border border-blue-200 dark:border-slate-600">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-4 flex items-center">
                  🎯 次のマイルストーン
                </h3>
                <div className="space-y-4">
                  {/* 戦略数の進捗 */}
                  <div>
                    <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400 mb-2">
                      <span>戦略実行数</span>
                      <span>{stats.totalStrategies}/20 (次のレベル)</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-[#ff8a15] to-orange-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min((stats.totalStrategies / 20) * 100, 100)}%` }}
                      ></div>
                    </div>
        </div>

                  {/* キーワード蓄積の進捗 */}
                  <div>
                    <div className="flex justify-between text-sm text-slate-600 dark:text-slate-400 mb-2">
                      <span>学習キーワード</span>
                      <span>{stats.totalKeywords}/500 (AI専門化)</span>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-600 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(((stats.totalKeywords || 0) / 500) * 100, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-4 text-center">
                  💡 戦略を実行するほど、あなた専用のAIが成長します
                </p>
              </div>
            )}
            </>
            )}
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
            <div className="max-w-2xl mx-auto">
              <div className="text-8xl mb-6">🎯</div>
              <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">
                AI資産を始めましょう！
              </h3>
              <p className="text-lg text-slate-600 dark:text-slate-400 mb-8">
                戦略を作成するたびに、あなた専用のAIアドバイザーが成長します。<br />
                まずは最初の戦略を作って、AI資産を育て始めましょう！
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 text-left">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-3xl mb-3">📈</div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">戦略を作成</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    目標を設定してAI戦略を作成すると、データが蓄積されます
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-3xl mb-3">🤖</div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">AIが学習</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    あなたの戦略パターンを学習し、より良いアドバイスを提供
                  </p>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-3xl mb-3">💎</div>
                  <h4 className="font-semibold text-slate-900 dark:text-slate-100 mb-2">資産として蓄積</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    過去の戦略を検索・分析して、成功パターンを発見
                  </p>
                </div>
          </div>
          
              <div className="space-y-4">
                <a
                  href="/tool/instagram/plan"
                  className="inline-flex items-center px-6 py-3 bg-[#ff8a15] hover:bg-orange-600 text-white text-lg font-semibold rounded-lg transition-colors shadow-lg hover:shadow-xl"
                >
                  🚀 最初の戦略を作成する
                </a>
                <p className="text-sm text-slate-500">
                  ※ 戦略作成は無料です。3分程度で完了します。
                </p>
              </div>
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

                {/* メタデータ情報 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* 学習キーワード */}
                  {(() => {
                    // 意味のあるキーワードのみフィルター
                    const meaningfulKeywords = context.searchMetadata?.searchKeywords?.filter(keyword => {
                      // 意味不明な断片を除外
                      const meaninglessPatterns = [
                        /^[ぁ-んァ-ン]{1,2}$/,  // 1-2文字のひらがな・カタカナのみ
                        /^[0-9]{1,2}$/,          // 1-2桁の数字のみ
                        /^[a-zA-Z]{1,2}$/,       // 1-2文字の英字のみ
                        /^[らしのからでもがはにをとの]{1,3}$/,  // 助詞・語尾の断片
                      ]
                      return !meaninglessPatterns.some(pattern => pattern.test(keyword)) && keyword.length >= 2
                    }) || []
                    
                    return meaningfulKeywords.length > 0 && (
                      <div>
                        <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center mb-2">
                          🏷️ 学習キーワード ({meaningfulKeywords.length}個)
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {meaningfulKeywords.slice(0, 8).map((keyword, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300 text-xs rounded"
                            >
                              {keyword}
                            </span>
                          ))}
                          {meaningfulKeywords.length > 8 && (
                            <span className="px-2 py-1 bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400 text-xs rounded">
                              +{meaningfulKeywords.length - 8}個
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })()}

                  {/* パフォーマンス情報 */}
                  {context.performance && (
                    <div>
                      <span className="text-sm text-slate-600 dark:text-slate-400 flex items-center mb-2">
                        📊 実績データ
                      </span>
                      <div className="space-y-1 text-xs">
                        {context.performance.successRate !== undefined && (
                          <div className="flex justify-between">
                            <span>成功率</span>
                            <span className={`font-medium ${
                              context.performance.successRate >= 80 ? 'text-green-600' :
                              context.performance.successRate >= 60 ? 'text-yellow-600' : 'text-red-600'
                            }`}>
                              {context.performance.successRate}%
                            </span>
                          </div>
                        )}
                        {context.performance.completionRate !== undefined && (
                          <div className="flex justify-between">
                            <span>実行完了率</span>
                            <span className={`font-medium ${
                              context.performance.completionRate === 100 ? 'text-green-600' :
                              context.performance.completionRate >= 80 ? 'text-yellow-600' : 'text-slate-600'
                            }`}>
                              {context.performance.completionRate}%
                            </span>
                          </div>
                        )}
                        {context.performance.actualFollowerGain !== undefined && (
                          <div className="flex justify-between">
                            <span>実際の増加数</span>
                            <span className="font-medium text-[#ff8a15]">
                              +{context.performance.actualFollowerGain}人
                            </span>
                          </div>
                        )}
                        {context.performance.userRating !== undefined && (
                          <div className="flex justify-between">
                            <span>満足度</span>
                            <span className="font-medium text-purple-600">
                              {'★'.repeat(context.performance.userRating)}{'☆'.repeat(5 - context.performance.userRating)}
                            </span>
                          </div>
                        )}
                        {!context.performance.successRate && !context.performance.completionRate && 
                         !context.performance.actualFollowerGain && !context.performance.userRating && (
                          <span className="text-slate-500 dark:text-slate-400">実績データ未入力</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* カテゴリタグ */}
                {context.searchMetadata?.categoryTags && context.searchMetadata.categoryTags.length > 0 && (
                  <div className="mb-4">
                    <span className="text-sm text-slate-600 dark:text-slate-400 block mb-2">🎯 カテゴリ</span>
                    <div className="flex flex-wrap gap-2">
                      {context.searchMetadata.categoryTags.map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-800 dark:from-purple-900 dark:to-pink-900 dark:text-purple-200 text-xs rounded-full"
                        >
                          {tag}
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
