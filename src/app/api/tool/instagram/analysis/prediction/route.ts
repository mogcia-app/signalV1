import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

// 予測の型定義
interface PredictionRequest {
  postData: {
    type: string
    content: string
    hashtags: string[]
    scheduledTime?: string
    features?: string[]
  }
  predictionType: 'performance' | 'satisfaction' | 'engagement'
}

interface PredictionResult {
  prediction: {
    value: number
    confidence: number
    factors: string[]
    reasoning: string
  }
  learningData: {
    usedFeatures: string[]
    similarPosts: number
    accuracy: number
  }
  recommendations: {
    improvement: string[]
    optimization: string[]
  }
}

export async function POST(req: NextRequest) {
  try {
    // 認証確認
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    // リクエストボディの取得
    const { postData, predictionType } = await req.json()

    if (!postData || !predictionType) {
      return NextResponse.json({ error: '必須項目が不足しています' }, { status: 400 })
    }

    console.log('🔮 予測分析開始:', { userId, predictionType })

    // 予測を実行
    const prediction = await performPrediction(userId, postData, predictionType)

    console.log('✅ 予測分析完了:', {
      value: prediction.prediction.value,
      confidence: prediction.prediction.confidence
    })

    return NextResponse.json({
      success: true,
      data: prediction
    })

  } catch (error: any) {
    console.error('POST error:', error)
    return NextResponse.json({ success: false, error: error?.message ?? 'POST failed' }, { status: 500 })
  }
}

// 予測を実行
async function performPrediction(
  userId: string, 
  postData: any, 
  predictionType: string
): Promise<PredictionResult> {
  try {
    // AI学習データを取得
    const learningDoc = await adminDb.collection('ai_learning_data').doc(userId).get()
    const learningData = learningDoc.exists ? learningDoc.data() : null

    // 過去の投稿データを取得
    const userPosts = await getUserPosts(userId)
    
    // 類似投稿を検索
    const similarPosts = findSimilarPosts(postData, userPosts)
    
    // 特徴を抽出
    const features = extractPostFeatures(postData)
    
    // 予測値を計算
    const prediction = calculatePrediction(
      postData, 
      predictionType, 
      learningData, 
      similarPosts, 
      features
    )

    // 推奨事項を生成
    const recommendations = generateRecommendations(
      postData, 
      prediction, 
      learningData, 
      similarPosts
    )

    return {
      prediction: {
        value: prediction.value,
        confidence: prediction.confidence,
        factors: prediction.factors,
        reasoning: prediction.reasoning
      },
      learningData: {
        usedFeatures: features,
        similarPosts: similarPosts.length,
        accuracy: learningData?.expectationAccuracy || 0
      },
      recommendations
    }

  } catch (error) {
    console.error('予測実行エラー:', error)
    // フォールバック予測を返す
    return generateFallbackPrediction(postData, predictionType)
  }
}

// ユーザーの投稿データを取得
async function getUserPosts(userId: string) {
  const snapshot = await adminDb.collection('instagram_posts')
    .where('userId', '==', userId)
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get()

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }))
}

// 類似投稿を検索
function findSimilarPosts(postData: any, userPosts: any[]): any[] {
  const features = extractPostFeatures(postData)
  const similarPosts = []

  for (const post of userPosts) {
    const postFeatures = extractPostFeatures(post)
    const similarity = calculateFeatureSimilarity(features, postFeatures)
    
    if (similarity > 0.6) {
      similarPosts.push({ ...post, similarity })
    }
  }

  return similarPosts.sort((a, b) => b.similarity - a.similarity).slice(0, 10)
}

// 投稿の特徴を抽出
function extractPostFeatures(postData: any): string[] {
  const features = []
  
  if (postData.type) features.push(`type:${postData.type}`)
  if (postData.hashtags && postData.hashtags.length > 0) {
    features.push(`hashtags:${postData.hashtags.length}`)
  }
  if (postData.content) {
    const contentLength = postData.content.length
    if (contentLength < 100) features.push('content:short')
    else if (contentLength < 300) features.push('content:medium')
    else features.push('content:long')
  }
  
  // 投稿時間の特徴
  if (postData.scheduledTime) {
    const hour = new Date(postData.scheduledTime).getHours()
    if (hour >= 6 && hour < 12) features.push('time:morning')
    else if (hour >= 12 && hour < 18) features.push('time:afternoon')
    else if (hour >= 18 && hour < 22) features.push('time:evening')
    else features.push('time:night')
  }
  
  return features
}

// 特徴の類似度を計算
function calculateFeatureSimilarity(features1: string[], features2: string[]): number {
  const set1 = new Set(features1)
  const set2 = new Set(features2)
  
  const intersection = new Set([...set1].filter(x => set2.has(x)))
  const union = new Set([...set1, ...set2])
  
  return intersection.size / union.size
}

// 予測値を計算
function calculatePrediction(
  postData: any,
  predictionType: string,
  learningData: any,
  similarPosts: any[],
  features: string[]
) {
  let baseValue = 0
  let confidence = 0
  const factors = []
  let reasoning = ''

  // ベースライン値を設定
  switch (predictionType) {
    case 'performance':
      baseValue = 100 // いいね数の予測
      break
    case 'satisfaction':
      baseValue = 3 // 満足度の予測
      break
    case 'engagement':
      baseValue = 3 // エンゲージメント率の予測
      break
  }

  // 類似投稿からの学習
  if (similarPosts.length > 0) {
    const avgValue = similarPosts.reduce((sum, post) => {
      switch (predictionType) {
        case 'performance':
          return sum + (post.engagement?.likes || 0)
        case 'satisfaction':
          return sum + 3 // デフォルト値
        case 'engagement':
          return sum + 3 // デフォルト値
        default:
          return sum
      }
    }, 0) / similarPosts.length

    baseValue = avgValue
    confidence += 30
    factors.push('類似投稿の実績')
    reasoning += `過去の類似投稿${similarPosts.length}件の平均値を使用。`
  }

  // AI学習データからの調整
  if (learningData && learningData.featurePreferences) {
    let adjustment = 0
    let learningConfidence = 0

    features.forEach(feature => {
      const pref = learningData.featurePreferences[feature]
      if (pref) {
        const total = pref.positive + pref.negative + pref.neutral
        if (total > 0) {
          const positiveRate = pref.positive / total
          const negativeRate = pref.negative / total
          
          if (positiveRate > 0.7) {
            adjustment += 0.2
            learningConfidence += 10
            factors.push(`${feature}が高評価`)
          } else if (negativeRate > 0.7) {
            adjustment -= 0.2
            learningConfidence += 10
            factors.push(`${feature}が低評価`)
          }
        }
      }
    })

    baseValue *= (1 + adjustment)
    confidence += learningConfidence
    reasoning += `AI学習データから${adjustment > 0 ? '+' : ''}${Math.round(adjustment * 100)}%調整。`
  }

  // 投稿タイプ別の調整
  const typeAdjustments = {
    'feed': { performance: 1.0, satisfaction: 1.0, engagement: 1.0 },
    'reel': { performance: 1.2, satisfaction: 1.1, engagement: 1.3 },
    'story': { performance: 0.8, satisfaction: 0.9, engagement: 0.7 }
  }

  const typeAdj = typeAdjustments[postData.type as keyof typeof typeAdjustments]
  if (typeAdj) {
    baseValue *= typeAdj[predictionType as keyof typeof typeAdj]
    factors.push(`${postData.type}投稿の特性`)
    reasoning += `${postData.type}投稿の特性を考慮。`
  }

  // 信頼度の調整
  confidence = Math.min(95, confidence + (similarPosts.length * 2))
  
  if (learningData && learningData.totalFeedback > 10) {
    confidence += 10
  }

  return {
    value: Math.round(baseValue * 100) / 100,
    confidence: Math.min(95, confidence),
    factors,
    reasoning: reasoning || '基本的な統計データに基づく予測です。'
  }
}

// 推奨事項を生成
function generateRecommendations(
  postData: any,
  prediction: any,
  learningData: any,
  similarPosts: any[]
) {
  const improvement = []
  const optimization = []

  // 信頼度が低い場合の推奨事項
  if (prediction.confidence < 60) {
    improvement.push('より多くの評価データを提供してください')
    improvement.push('類似の投稿を参考にしてください')
  }

  // 予測値が低い場合の推奨事項
  if (prediction.value < 50) {
    improvement.push('投稿内容をより魅力的にしてください')
    improvement.push('ハッシュタグを最適化してください')
  }

  // 学習データに基づく推奨事項
  if (learningData && learningData.featurePreferences) {
    const features = extractPostFeatures(postData)
    features.forEach(feature => {
      const pref = learningData.featurePreferences[feature]
      if (pref) {
        const total = pref.positive + pref.negative + pref.neutral
        if (total > 0) {
          const negativeRate = pref.negative / total
          if (negativeRate > 0.6) {
            improvement.push(`${feature}の使用を避けることを検討してください`)
          }
        }
      }
    })
  }

  // 類似投稿に基づく最適化提案
  if (similarPosts.length > 0) {
    const topPost = similarPosts[0]
    optimization.push('過去の高パフォーマンス投稿を参考にしてください')
    
    if (topPost.engagement?.likes > prediction.value) {
      optimization.push('投稿時間を最適化してください')
      optimization.push('コンテンツの長さを調整してください')
    }
  }

  return {
    improvement: improvement.length > 0 ? improvement : ['現在の設定で良好です'],
    optimization: optimization.length > 0 ? optimization : ['追加の最適化は不要です']
  }
}

// フォールバック予測を生成
function generateFallbackPrediction(postData: any, predictionType: string) {
  const baseValues = {
    'performance': 50,
    'satisfaction': 3,
    'engagement': 3
  }

  return {
    prediction: {
      value: baseValues[predictionType as keyof typeof baseValues] || 50,
      confidence: 30,
      factors: ['基本統計データ'],
      reasoning: '学習データが不足しているため、基本的な統計データに基づく予測です。'
    },
    learningData: {
      usedFeatures: extractPostFeatures(postData),
      similarPosts: 0,
      accuracy: 0
    },
    recommendations: {
      improvement: ['より多くの評価データを提供してください'],
      optimization: ['学習データの蓄積を待ってください']
    }
  }
}
