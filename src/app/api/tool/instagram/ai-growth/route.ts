import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { getUserMasterContexts } from '../../../../../../packages/firestore/masterContext'

interface GrowthData {
  totalStrategies: number
  totalKeywords: number
  averageSuccessRate: number
  dataValue: number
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

export async function GET(request: NextRequest) {
  try {
    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    // クエリパラメータ取得
    const { searchParams } = new URL(request.url)
    const timeframe = searchParams.get('timeframe') || '3M'

    console.log('📈 AI成長データ取得開始:', { userId, timeframe })

    // ユーザーの全戦略データを取得
    const allContexts = await getUserMasterContexts(userId, 'instagram')
    
    // 期間フィルタリング
    const cutoffDate = new Date()
    switch (timeframe) {
      case '1M':
        cutoffDate.setMonth(cutoffDate.getMonth() - 1)
        break
      case '3M':
        cutoffDate.setMonth(cutoffDate.getMonth() - 3)
        break
      case '6M':
        cutoffDate.setMonth(cutoffDate.getMonth() - 6)
        break
      case '1Y':
        cutoffDate.setFullYear(cutoffDate.getFullYear() - 1)
        break
    }

    const filteredContexts = allContexts.filter(context => 
      new Date(context.createdAt) >= cutoffDate
    )

    console.log('📊 分析対象:', filteredContexts.length, '/', allContexts.length, '件')

    // 基本統計の計算
    const totalStrategies = allContexts.length
    const totalKeywords = allContexts.reduce((sum, context) => 
      sum + (context.searchMetadata?.searchKeywords?.length || 0), 0
    )

    const successRates = allContexts
      .map(c => c.performance?.successRate)
      .filter(rate => typeof rate === 'number') as number[]
    
    const averageSuccessRate = successRates.length > 0 
      ? Math.round(successRates.reduce((sum, rate) => sum + rate, 0) / successRates.length)
      : 0

    // データ価値の計算
    const dataValue = calculateDataValue(totalStrategies, totalKeywords, averageSuccessRate)

    // AIレベルの判定
    const aiLevel = getAILevel(totalStrategies, totalKeywords, averageSuccessRate)

    // アチーブメントの生成
    const achievements = generateAchievements(allContexts)

    // タイムラインの生成
    const timeline = generateTimeline(filteredContexts)

    // 予測の生成
    const predictions = generatePredictions(allContexts)

    const growthData: GrowthData = {
      totalStrategies,
      totalKeywords,
      averageSuccessRate,
      dataValue,
      aiLevel,
      achievements,
      timeline,
      predictions
    }

    console.log('✅ AI成長データ生成完了:', {
      strategies: totalStrategies,
      keywords: totalKeywords,
      successRate: averageSuccessRate,
      level: aiLevel
    })

    return NextResponse.json({
      success: true,
      growthData,
      timeframe,
      generatedAt: new Date().toISOString()
    })

  } catch (error) {
    console.error('❌ AI成長データ取得エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to get growth data' 
    }, { status: 500 })
  }
}

/**
 * データ価値を計算
 */
function calculateDataValue(strategies: number, keywords: number, successRate: number): number {
  // 戦略数 × 成功率 × キーワード数の複合スコア
  const baseValue = strategies * (successRate / 100) * (keywords / 100)
  return Math.min(Math.round(baseValue * 1000), 999999) // 最大999,999
}

/**
 * AIレベルを判定
 */
function getAILevel(strategies: number, keywords: number, successRate: number): string {
  const score = strategies * 10 + keywords + successRate
  
  if (score >= 1000) return 'マスター'
  if (score >= 500) return 'エキスパート'
  if (score >= 200) return '上級者'
  if (score >= 100) return '中級者'
  return '初心者'
}

/**
 * アチーブメントを生成
 */
function generateAchievements(contexts: any[]): Achievement[] {
  const achievements: Achievement[] = []
  const now = new Date()

  // 戦略数に基づくアチーブメント
  const strategyCount = contexts.length
  if (strategyCount >= 1) {
    achievements.push({
      id: 'first-strategy',
      title: '🎯 はじめの一歩',
      description: '初回戦略を作成しました',
      unlockedAt: new Date(contexts[0]?.createdAt || now),
      icon: '🎯',
      rarity: 'common'
    })
  }

  if (strategyCount >= 5) {
    achievements.push({
      id: 'strategy-explorer',
      title: '🗺️ 戦略エクスプローラー',
      description: '5つの戦略を作成しました',
      unlockedAt: new Date(contexts[4]?.createdAt || now),
      icon: '🗺️',
      rarity: 'common'
    })
  }

  if (strategyCount >= 10) {
    achievements.push({
      id: 'strategy-master',
      title: '👑 戦略マスター',
      description: '10の戦略を蓄積しました',
      unlockedAt: new Date(contexts[9]?.createdAt || now),
      icon: '👑',
      rarity: 'rare'
    })
  }

  if (strategyCount >= 20) {
    achievements.push({
      id: 'ai-expert',
      title: '🧠 AIエキスパート',
      description: '20の戦略でAIを育成しました',
      unlockedAt: new Date(contexts[19]?.createdAt || now),
      icon: '🧠',
      rarity: 'epic'
    })
  }

  // 成功率に基づくアチーブメント
  const successRates = contexts
    .map(c => c.performance?.successRate)
    .filter(rate => typeof rate === 'number') as number[]

  if (successRates.length > 0) {
    const avgSuccessRate = successRates.reduce((sum, rate) => sum + rate, 0) / successRates.length
    
    if (avgSuccessRate >= 80) {
      achievements.push({
        id: 'high-performer',
        title: '⭐ 高パフォーマー',
        description: '平均成功率80%を達成しました',
        unlockedAt: now,
        icon: '⭐',
        rarity: 'rare'
      })
    }

    if (avgSuccessRate >= 90) {
      achievements.push({
        id: 'perfectionist',
        title: '💎 パーフェクショニスト',
        description: '平均成功率90%を達成しました',
        unlockedAt: now,
        icon: '💎',
        rarity: 'legendary'
      })
    }
  }

  // キーワード数に基づくアチーブメント
  const totalKeywords = contexts.reduce((sum, context) => 
    sum + (context.searchMetadata?.searchKeywords?.length || 0), 0
  )

  if (totalKeywords >= 100) {
    achievements.push({
      id: 'keyword-collector',
      title: '🏷️ キーワードコレクター',
      description: '100個のキーワードを蓄積しました',
      unlockedAt: now,
      icon: '🏷️',
      rarity: 'common'
    })
  }

  if (totalKeywords >= 500) {
    achievements.push({
      id: 'data-scientist',
      title: '📊 データサイエンティスト',
      description: '500個のキーワードでデータベースを構築しました',
      unlockedAt: now,
      icon: '📊',
      rarity: 'epic'
    })
  }

  return achievements.sort((a, b) => b.unlockedAt.getTime() - a.unlockedAt.getTime())
}

/**
 * タイムラインを生成
 */
function generateTimeline(contexts: any[]): TimelineEntry[] {
  const timeline: TimelineEntry[] = []

  // 戦略作成のタイムライン
  contexts.forEach((context, index) => {
    timeline.push({
      date: new Date(context.createdAt),
      type: 'strategy',
      title: `戦略「${context.planData?.goalName || 'Instagram戦略'}」を作成`,
      description: `目標: +${context.planData?.followerGain || 0}人 / ${context.planData?.planPeriod || '期間未設定'}`,
      value: context.planData?.followerGain || 0,
      icon: '🎯'
    })
  })

  // マイルストーンの追加
  if (contexts.length >= 5) {
    const fifthStrategy = contexts[4]
    timeline.push({
      date: new Date(fifthStrategy.createdAt),
      type: 'milestone',
      title: '🏆 5戦略達成マイルストーン',
      description: '戦略エクスプローラーにレベルアップしました',
      icon: '🏆'
    })
  }

  if (contexts.length >= 10) {
    const tenthStrategy = contexts[9]
    timeline.push({
      date: new Date(tenthStrategy.createdAt),
      type: 'milestone',
      title: '👑 10戦略達成マイルストーン',
      description: '戦略マスターにレベルアップしました',
      icon: '👑'
    })
  }

  return timeline.sort((a, b) => b.date.getTime() - a.date.getTime())
}

/**
 * 予測を生成
 */
function generatePredictions(contexts: any[]): Prediction[] {
  const predictions: Prediction[] = []

  if (contexts.length < 3) {
    return predictions // 予測には最低3戦略必要
  }

  // 戦略数の予測
  const recentContexts = contexts.slice(-3)
  const timeSpan = recentContexts.length > 1 ? 
    (new Date(recentContexts[recentContexts.length - 1].createdAt).getTime() - 
     new Date(recentContexts[0].createdAt).getTime()) / (1000 * 60 * 60 * 24 * 30) : 1 // 月単位

  const strategiesPerMonth = recentContexts.length / Math.max(timeSpan, 0.1)
  const predictedStrategies = Math.round(contexts.length + strategiesPerMonth * 3) // 3ヶ月後予測

  predictions.push({
    metric: '戦略蓄積数',
    current: contexts.length,
    predicted: predictedStrategies,
    confidence: Math.min(85, 60 + contexts.length * 2), // 戦略数が多いほど信頼度UP
    timeframe: '3ヶ月後'
  })

  // 成功率の予測
  const successRates = contexts
    .map(c => c.performance?.successRate)
    .filter(rate => typeof rate === 'number') as number[]

  if (successRates.length >= 3) {
    const currentAvg = successRates.reduce((sum, rate) => sum + rate, 0) / successRates.length
    const recentRates = successRates.slice(-3)
    const recentAvg = recentRates.reduce((sum, rate) => sum + rate, 0) / recentRates.length
    
    const trend = recentAvg - currentAvg
    const predictedSuccessRate = Math.min(95, Math.max(0, currentAvg + trend * 2))

    predictions.push({
      metric: '平均成功率',
      current: Math.round(currentAvg),
      predicted: Math.round(predictedSuccessRate),
      confidence: 75,
      timeframe: '次の5戦略'
    })
  }

  // キーワード数の予測
  const totalKeywords = contexts.reduce((sum, context) => 
    sum + (context.searchMetadata?.searchKeywords?.length || 0), 0
  )

  const keywordsPerStrategy = contexts.length > 0 ? totalKeywords / contexts.length : 0
  const predictedKeywords = Math.round(totalKeywords + keywordsPerStrategy * strategiesPerMonth * 3)

  predictions.push({
    metric: '学習キーワード数',
    current: totalKeywords,
    predicted: predictedKeywords,
    confidence: 80,
    timeframe: '3ヶ月後'
  })

  return predictions
}
