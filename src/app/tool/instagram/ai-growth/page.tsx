'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ToolLayout from '../../components/ToolLayout'

interface GrowthData {
  totalStrategies: number
  totalKeywords: number
  averageSuccessRate: number
  dataValue: number // データ価値スコア
  aiLevel: string
  achievements: Achievement[]
  timeline: TimelineEntry[]
  predictions: Prediction[]
}

interface Achievement {
  id: string
  title: string
  description: string
  unlockedAt: Date
  icon: string
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
}

interface TimelineEntry {
  date: Date
  type: 'strategy' | 'milestone' | 'achievement'
  title: string
  description: string
  value?: number
  icon: string
}

interface Prediction {
  metric: string
  current: number
  predicted: number
  confidence: number
  timeframe: string
}

export default function InstagramAiGrowthPage() {
  const { user } = useAuth()
  
  // 状態管理
  const [growthData, setGrowthData] = useState<GrowthData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedTimeframe, setSelectedTimeframe] = useState<'1M' | '3M' | '6M' | '1Y'>('3M')
  const [showPredictions, setShowPredictions] = useState(false)

  // 初回読み込み
  useEffect(() => {
    if (user) {
      fetchGrowthData()
    }
  }, [user, selectedTimeframe])

  // 成長データ取得
  const fetchGrowthData = async () => {
    if (!user) return

    setIsLoading(true)
    setError('')

    try {
      const idToken = await user.getIdToken()
      const response = await fetch(`/api/tool/instagram/ai-growth?timeframe=${selectedTimeframe}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('成長データの取得に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setGrowthData(data.growthData)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('成長データ取得エラー:', error)
      setError(error instanceof Error ? error.message : '成長データの取得に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  // データ価値の計算
  const calculateDataValue = (data: GrowthData) => {
    // 戦略数 × 成功率 × キーワード数の複合スコア
    const baseValue = data.totalStrategies * (data.averageSuccessRate / 100) * (data.totalKeywords / 100)
    return Math.min(Math.round(baseValue * 1000), 999999) // 最大999,999
  }

  // AIレベルの判定
  const getAILevel = (strategies: number, keywords: number, successRate: number) => {
    const score = strategies * 10 + keywords + successRate
    
    if (score >= 1000) return 'マスター'
    if (score >= 500) return 'エキスパート'
    if (score >= 200) return '上級者'
    if (score >= 100) return '中級者'
    return '初心者'
  }

  // レベル進捗の計算
  const getLevelProgress = (strategies: number, keywords: number, successRate: number) => {
    const score = strategies * 10 + keywords + successRate
    
    if (score >= 1000) return { current: score, next: 1000, progress: 100 }
    if (score >= 500) return { current: score, next: 1000, progress: ((score - 500) / 500) * 100 }
    if (score >= 200) return { current: score, next: 500, progress: ((score - 200) / 300) * 100 }
    if (score >= 100) return { current: score, next: 200, progress: ((score - 100) / 100) * 100 }
    return { current: score, next: 100, progress: (score / 100) * 100 }
  }

  // 認証チェック
  if (!user) {
    return (
      <ToolLayout title="AI成長ダッシュボード">
        <div className="text-center py-12">
          <p className="text-slate-600 dark:text-slate-400">ログインが必要です</p>
        </div>
      </ToolLayout>
    )
  }

  return (
    <ToolLayout title="AI成長ダッシュボード">
      <div className="max-w-6xl mx-auto">
        {/* ページヘッダー */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
            📈 AI成長ダッシュボード
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            あなたのAI資産の成長を可視化し、データの価値を実感しましょう
          </p>
        </div>

        {/* 期間選択 */}
        <div className="mb-6">
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">表示期間:</span>
            {(['1M', '3M', '6M', '1Y'] as const).map((timeframe) => (
              <button
                key={timeframe}
                onClick={() => setSelectedTimeframe(timeframe)}
                className={`px-4 py-2 rounded-lg text-sm transition-colors ${
                  selectedTimeframe === timeframe
                    ? 'bg-[#ff8a15] text-white'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300'
                }`}
              >
                {timeframe === '1M' ? '1ヶ月' : 
                 timeframe === '3M' ? '3ヶ月' :
                 timeframe === '6M' ? '6ヶ月' : '1年'}
              </button>
            ))}
          </div>
        </div>

        {/* ローディング・エラー表示 */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="inline-flex flex-col items-center space-y-4">
              <div className="w-8 h-8 border-2 border-[#ff8a15] border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-600 dark:text-slate-400">成長データを分析中...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* メインコンテンツ */}
        {!isLoading && !error && (
          <div className="space-y-8">
            {/* AIレベル & データ価値 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* AIレベル */}
              <div className="bg-gradient-to-br from-purple-500 to-indigo-600 rounded-lg p-6 text-white">
                <h3 className="text-xl font-bold mb-4">🤖 AIレベル</h3>
                <div className="text-center">
                  <div className="text-4xl font-bold mb-2">
                    {growthData ? getAILevel(growthData.totalStrategies, growthData.totalKeywords, growthData.averageSuccessRate) : '初心者'}
                  </div>
                  <p className="text-purple-100 mb-4">あなたのAI習熟度</p>
                  
                  {/* レベル進捗バー */}
                  {growthData && (
                    <div className="w-full bg-purple-400 rounded-full h-3 mb-2">
                      <div 
                        className="bg-white h-3 rounded-full transition-all duration-500"
                        style={{ 
                          width: `${getLevelProgress(growthData.totalStrategies, growthData.totalKeywords, growthData.averageSuccessRate).progress}%` 
                        }}
                      ></div>
                    </div>
                  )}
                  
                  <p className="text-sm text-purple-100">
                    次のレベルまで: {growthData ? 
                      getLevelProgress(growthData.totalStrategies, growthData.totalKeywords, growthData.averageSuccessRate).next - 
                      getLevelProgress(growthData.totalStrategies, growthData.totalKeywords, growthData.averageSuccessRate).current 
                      : 0} ポイント
                  </p>
                </div>
              </div>

              {/* データ価値 */}
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg p-6 text-white">
                <h3 className="text-xl font-bold mb-4">💎 データ価値</h3>
                <div className="text-center">
                  <div className="text-4xl font-bold mb-2">
                    ¥{growthData ? calculateDataValue(growthData).toLocaleString() : '0'}
                  </div>
                  <p className="text-green-100 mb-4">推定データ価値</p>
                  
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <div className="font-bold">{growthData?.totalStrategies || 0}</div>
                      <div className="text-green-100">戦略数</div>
                    </div>
                    <div>
                      <div className="font-bold">{growthData?.totalKeywords || 0}</div>
                      <div className="text-green-100">キーワード</div>
                    </div>
                    <div>
                      <div className="font-bold">{growthData?.averageSuccessRate || 0}%</div>
                      <div className="text-green-100">成功率</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 成長チャート（模擬） */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                📊 成長トレンド
              </h3>
              
              {/* 簡易チャート表現 */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="relative w-20 h-20 mx-auto mb-3">
                    <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        d="m18,2.0845 a 15.9155,15.9155 0 0,1 0,31.831 a 15.9155,15.9155 0 0,1 0,-31.831"
                        fill="none"
                        stroke="#e5e7eb"
                        strokeWidth="3"
                      />
                      <path
                        d="m18,2.0845 a 15.9155,15.9155 0 0,1 0,31.831 a 15.9155,15.9155 0 0,1 0,-31.831"
                        fill="none"
                        stroke="#ff8a15"
                        strokeWidth="3"
                        strokeDasharray={`${((growthData?.totalStrategies || 0) / 20) * 100}, 100`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {growthData?.totalStrategies || 0}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">戦略蓄積数</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">目標: 20戦略</p>
                </div>

                <div className="text-center">
                  <div className="relative w-20 h-20 mx-auto mb-3">
                    <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        d="m18,2.0845 a 15.9155,15.9155 0 0,1 0,31.831 a 15.9155,15.9155 0 0,1 0,-31.831"
                        fill="none"
                        stroke="#e5e7eb"
                        strokeWidth="3"
                      />
                      <path
                        d="m18,2.0845 a 15.9155,15.9155 0 0,1 0,31.831 a 15.9155,15.9155 0 0,1 0,-31.831"
                        fill="none"
                        stroke="#10b981"
                        strokeWidth="3"
                        strokeDasharray={`${(growthData?.averageSuccessRate || 0)}, 100`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {growthData?.averageSuccessRate || 0}%
                      </span>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">平均成功率</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">目標: 80%</p>
                </div>

                <div className="text-center">
                  <div className="relative w-20 h-20 mx-auto mb-3">
                    <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        d="m18,2.0845 a 15.9155,15.9155 0 0,1 0,31.831 a 15.9155,15.9155 0 0,1 0,-31.831"
                        fill="none"
                        stroke="#e5e7eb"
                        strokeWidth="3"
                      />
                      <path
                        d="m18,2.0845 a 15.9155,15.9155 0 0,1 0,31.831 a 15.9155,15.9155 0 0,1 0,-31.831"
                        fill="none"
                        stroke="#3b82f6"
                        strokeWidth="3"
                        strokeDasharray={`${Math.min(((growthData?.totalKeywords || 0) / 500) * 100, 100)}, 100`}
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {growthData?.totalKeywords || 0}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">学習キーワード</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">目標: 500個</p>
                </div>
              </div>
            </div>

            {/* 価値提案セクション */}
            <div className="bg-gradient-to-r from-[#ff8a15] to-orange-600 rounded-lg p-8 text-white">
              <div className="text-center">
                <h3 className="text-2xl font-bold mb-4">🚀 あなたのAI資産の価値</h3>
                <p className="text-orange-100 mb-6 max-w-3xl mx-auto">
                  蓄積された戦略データは、あなただけの貴重なマーケティング資産です。
                  使い続けるほど、より精度の高いパーソナライズされたアドバイスを提供できるようになります。
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                  <div className="text-center">
                    <div className="text-3xl mb-2">🧠</div>
                    <h4 className="font-semibold mb-2">学習するAI</h4>
                    <p className="text-sm text-orange-100">
                      あなたの成功パターンを学習し、より的確なアドバイスを提供
                    </p>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-3xl mb-2">📊</div>
                    <h4 className="font-semibold mb-2">データドリブン</h4>
                    <p className="text-sm text-orange-100">
                      実績に基づいた戦略提案で、成功確率を向上
                    </p>
                  </div>
                  
                  <div className="text-center">
                    <div className="text-3xl mb-2">🎯</div>
                    <h4 className="font-semibold mb-2">パーソナライズ</h4>
                    <p className="text-sm text-orange-100">
                      あなたのブランドに特化したオーダーメイドの戦略
                    </p>
                  </div>
                </div>
                
                <div className="mt-8">
                  <p className="text-lg font-semibold text-orange-100">
                    💎 現在のデータ価値: ¥{growthData ? calculateDataValue(growthData).toLocaleString() : '0'}
                  </p>
                  <p className="text-sm text-orange-200 mt-2">
                    ※ 戦略数・成功率・学習キーワード数に基づく推定値
                  </p>
                </div>
              </div>
            </div>

            {/* 次のステップ */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 border border-slate-200 dark:border-slate-700">
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                🎯 AI資産を更に成長させるには
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-slate-900 dark:text-slate-100">📈 戦略を増やす</h4>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-[#ff8a15] rounded-full"></span>
                      <span>新しい目標で戦略を作成する</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-[#ff8a15] rounded-full"></span>
                      <span>異なるターゲット層で実験する</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-[#ff8a15] rounded-full"></span>
                      <span>季節やトレンドに合わせた戦略を試す</span>
                    </li>
                  </ul>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium text-slate-900 dark:text-slate-100">⭐ 品質を向上させる</h4>
                  <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                    <li className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span>実行結果を記録して成功率を上げる</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span>戦略の評価とフィードバックを入力する</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span>AIチャットで分析結果を活用する</span>
                    </li>
                  </ul>
                </div>
              </div>
              
              <div className="mt-6 text-center">
                <a
                  href="/tool/instagram/plan"
                  className="inline-flex items-center px-6 py-3 bg-[#ff8a15] hover:bg-orange-600 text-white rounded-lg transition-colors"
                >
                  🚀 新しい戦略を作成する
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  )
}
