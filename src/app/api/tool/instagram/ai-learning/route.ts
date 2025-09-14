import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  try {
    // 認証確認
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    console.log('🤖 AI学習データ取得開始:', { userId })

    // AI学習データを取得
    const learningDoc = await adminDb.collection('ai_learning_data').doc(userId).get()
    
    if (!learningDoc.exists) {
      // 学習データが存在しない場合は初期データを返す
      return NextResponse.json({
        success: true,
        data: {
          learningData: {
            userId,
            totalFeedback: 0,
            expectationAccuracy: 0,
            featurePreferences: {},
            performancePatterns: {},
            satisfactionHistory: [],
            createdAt: new Date(),
            updatedAt: new Date()
          },
          progress: {
            totalDataPoints: 0,
            accuracyTrend: [],
            satisfactionTrend: [],
            featureLearningProgress: [],
            performanceInsights: []
          }
        }
      })
    }

    const learningData = learningDoc.data()
    
    // 学習進捗を計算
    const progress = await calculateLearningProgress(userId, learningData)

    console.log('✅ AI学習データ取得完了:', {
      totalFeedback: learningData.totalFeedback,
      expectationAccuracy: learningData.expectationAccuracy
    })

    return NextResponse.json({
      success: true,
      data: {
        learningData: {
          ...learningData,
          createdAt: learningData.createdAt?.toDate?.() || learningData.createdAt,
          updatedAt: learningData.updatedAt?.toDate?.() || learningData.updatedAt,
          satisfactionHistory: learningData.satisfactionHistory?.map((entry: any) => ({
            ...entry,
            timestamp: entry.timestamp?.toDate?.() || entry.timestamp
          })) || []
        },
        progress
      }
    })

  } catch (error: any) {
    console.error('GET error:', error)
    return NextResponse.json({ success: false, error: error?.message ?? 'GET failed' }, { status: 500 })
  }
}

// 学習進捗を計算
async function calculateLearningProgress(userId: string, learningData: any) {
  try {
    // 特徴学習進捗を計算
    const featureLearningProgress = Object.entries(learningData.featurePreferences || {}).map(([feature, data]: [string, any]) => {
      const total = data.positive + data.negative + data.neutral
      const confidence = total > 0 ? Math.round((data.positive / total) * 100) : 0
      
      // トレンドを計算（簡易版）
      const trend = confidence >= 70 ? 'improving' : confidence >= 40 ? 'stable' : 'declining'
      
      return {
        feature,
        confidence,
        trend
      }
    })

    // パフォーマンスインサイトを生成
    const performanceInsights = Object.entries(learningData.performancePatterns || {}).map(([pattern, data]: [string, any]) => {
      const avgSatisfaction = data.count > 0 ? data.satisfaction / data.count : 0
      const confidence = Math.min(100, data.count * 10) // データ数に基づく信頼度
      
      let impact: 'positive' | 'negative' | 'neutral' = 'neutral'
      if (avgSatisfaction >= 4) impact = 'positive'
      else if (avgSatisfaction <= 2) impact = 'negative'
      
      return {
        pattern,
        impact,
        confidence
      }
    })

    // 精度トレンドを計算（簡易版）
    const accuracyTrend = calculateAccuracyTrend(learningData.satisfactionHistory || [])
    
    // 満足度トレンドを計算（簡易版）
    const satisfactionTrend = calculateSatisfactionTrend(learningData.satisfactionHistory || [])

    return {
      totalDataPoints: learningData.totalFeedback || 0,
      accuracyTrend,
      satisfactionTrend,
      featureLearningProgress,
      performanceInsights
    }

  } catch (error) {
    console.error('学習進捗計算エラー:', error)
    return {
      totalDataPoints: 0,
      accuracyTrend: [],
      satisfactionTrend: [],
      featureLearningProgress: [],
      performanceInsights: []
    }
  }
}

// 精度トレンドを計算
function calculateAccuracyTrend(satisfactionHistory: any[]): number[] {
  if (satisfactionHistory.length < 2) return []
  
  // 過去10件のデータから精度を計算
  const recentHistory = satisfactionHistory.slice(-10)
  const trend = []
  
  for (let i = 1; i < recentHistory.length; i++) {
    const window = recentHistory.slice(0, i + 1)
    const accuracy = calculateWindowAccuracy(window)
    trend.push(accuracy)
  }
  
  return trend
}

// 満足度トレンドを計算
function calculateSatisfactionTrend(satisfactionHistory: any[]): number[] {
  if (satisfactionHistory.length < 2) return []
  
  // 過去10件のデータから満足度の平均を計算
  const recentHistory = satisfactionHistory.slice(-10)
  const trend = []
  
  for (let i = 1; i < recentHistory.length; i++) {
    const window = recentHistory.slice(0, i + 1)
    const avgSatisfaction = window.reduce((sum, entry) => sum + entry.satisfaction, 0) / window.length
    trend.push(Math.round(avgSatisfaction * 100) / 100)
  }
  
  return trend
}

// ウィンドウの精度を計算
function calculateWindowAccuracy(window: any[]): number {
  if (window.length === 0) return 0
  
  let correctPredictions = 0
  window.forEach(entry => {
    // 満足度が4以上なら「期待を上回った」、2以下なら「期待を下回った」、3なら「期待通り」
    const predictedExpectation = entry.satisfaction >= 4 ? 'exceeded' : 
                                entry.satisfaction <= 2 ? 'below' : 'met'
    
    if (predictedExpectation === entry.expectation) {
      correctPredictions += 1
    }
  })
  
  return Math.round((correctPredictions / window.length) * 100)
}
