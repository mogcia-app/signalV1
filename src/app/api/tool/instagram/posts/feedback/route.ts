import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

// ユーザー評価の型定義
interface UserFeedback {
  postId: string
  userId: string
  expectation: 'exceeded' | 'met' | 'below' // 期待を上回った/期待通り/期待を下回った
  satisfaction: number // 1-5の満足度
  comments?: string
  tags?: string[] // カスタムタグ
  timestamp: Date
}

// 期待値分析の型定義
interface ExpectationAnalysis {
  postId: string
  userId: string
  expectedPerformance: {
    likes: number
    reach: number
    engagement: number
  }
  actualPerformance: {
    likes: number
    reach: number
    engagement: number
  }
  performanceGap: {
    likes: number // 実際 - 期待
    reach: number
    engagement: number
  }
  gapPercentage: {
    likes: number // パーセンテージ
    reach: number
    engagement: number
  }
  userExpectation: 'exceeded' | 'met' | 'below'
  aiLearningData: {
    features: string[] // 投稿の特徴
    performanceFactors: string[] // パフォーマンス要因
    userSatisfaction: number
    expectationAccuracy: number // AIの予測精度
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
    const { postId, expectation, satisfaction, comments, tags } = await req.json()

    if (!postId || !expectation || !satisfaction) {
      return NextResponse.json({ error: '必須項目が不足しています' }, { status: 400 })
    }

    // 投稿データを取得
    const postDoc = await adminDb.collection('instagram_posts').doc(postId).get()
    if (!postDoc.exists) {
      return NextResponse.json({ error: '投稿が見つかりません' }, { status: 404 })
    }

    const postData = postDoc.data()
    if (postData?.userId !== userId) {
      return NextResponse.json({ error: '権限がありません' }, { status: 403 })
    }

    // ユーザーフィードバックを作成
    const feedback: UserFeedback = {
      postId,
      userId,
      expectation,
      satisfaction: Math.max(1, Math.min(5, satisfaction)),
      comments: comments || '',
      tags: tags || [],
      timestamp: new Date()
    }

    // 期待値分析を実行
    const expectationAnalysis = await performExpectationAnalysis(postId, userId, postData, expectation)

    // フィードバックを保存
    await adminDb.collection('user_feedback').add(feedback)

    // 期待値分析を保存
    await adminDb.collection('expectation_analysis').add(expectationAnalysis)

    // AI学習データを更新
    await updateAILearningData(userId, postData, feedback, expectationAnalysis)

    console.log('✅ ユーザーフィードバック保存完了:', { postId, expectation, satisfaction })

    return NextResponse.json({
      success: true,
      data: {
        feedback,
        expectationAnalysis
      }
    })

  } catch (error: any) {
    console.error('POST error:', error)
    return NextResponse.json({ success: false, error: error?.message ?? 'POST failed' }, { status: 500 })
  }
}

// 期待値分析を実行
async function performExpectationAnalysis(
  postId: string, 
  userId: string, 
  postData: any, 
  userExpectation: string
): Promise<ExpectationAnalysis> {
  // 過去の投稿データから期待値を計算
  const userPosts = await getUserPostsForExpectation(userId)
  const expectedPerformance = calculateExpectedPerformance(userPosts, postData)
  
  const actualPerformance = {
    likes: postData.engagement?.likes || 0,
    reach: postData.engagement?.reach || 0,
    engagement: calculateEngagementRate(postData.engagement || {})
  }

  const performanceGap = {
    likes: actualPerformance.likes - expectedPerformance.likes,
    reach: actualPerformance.reach - expectedPerformance.reach,
    engagement: actualPerformance.engagement - expectedPerformance.engagement
  }

  const gapPercentage = {
    likes: expectedPerformance.likes > 0 ? (performanceGap.likes / expectedPerformance.likes) * 100 : 0,
    reach: expectedPerformance.reach > 0 ? (performanceGap.reach / expectedPerformance.reach) * 100 : 0,
    engagement: expectedPerformance.engagement > 0 ? (performanceGap.engagement / expectedPerformance.engagement) * 100 : 0
  }

  // 投稿の特徴を抽出
  const features = extractPostFeatures(postData)
  const performanceFactors = analyzePerformanceFactors(postData, performanceGap)

  return {
    postId,
    userId,
    expectedPerformance,
    actualPerformance,
    performanceGap,
    gapPercentage,
    userExpectation: userExpectation as 'exceeded' | 'met' | 'below',
    aiLearningData: {
      features,
      performanceFactors,
      userSatisfaction: 0, // 後で計算
      expectationAccuracy: 0 // 後で計算
    }
  }
}

// ユーザーの過去投稿を取得（期待値計算用）
async function getUserPostsForExpectation(userId: string) {
  const snapshot = await adminDb.collection('instagram_posts')
    .where('userId', '==', userId)
    .orderBy('createdAt', 'desc')
    .limit(20)
    .get()

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }))
}

// 期待パフォーマンスを計算
function calculateExpectedPerformance(userPosts: any[], currentPost: any) {
  if (userPosts.length === 0) {
    return { likes: 0, reach: 0, engagement: 0 }
  }

  // 同じ投稿タイプの過去投稿をフィルタ
  const sameTypePosts = userPosts.filter(post => post.type === currentPost.type)
  const referencePosts = sameTypePosts.length > 0 ? sameTypePosts : userPosts

  // 平均値を計算
  const avgLikes = referencePosts.reduce((sum, post) => sum + (post.engagement?.likes || 0), 0) / referencePosts.length
  const avgReach = referencePosts.reduce((sum, post) => sum + (post.engagement?.reach || 0), 0) / referencePosts.length
  const avgEngagement = referencePosts.reduce((sum, post) => {
    const engagement = calculateEngagementRate(post.engagement || {})
    return sum + engagement
  }, 0) / referencePosts.length

  return {
    likes: Math.round(avgLikes),
    reach: Math.round(avgReach),
    engagement: Math.round(avgEngagement * 100) / 100
  }
}

// エンゲージメント率を計算
function calculateEngagementRate(engagement: any): number {
  const likes = engagement.likes || 0
  const comments = engagement.comments || 0
  const shares = engagement.shares || 0
  const saves = engagement.saves || 0
  const reach = engagement.reach || 1

  return ((likes + comments + shares + saves) / reach) * 100
}

// 投稿の特徴を抽出
function extractPostFeatures(postData: any): string[] {
  const features = []
  
  if (postData.type) features.push(`type:${postData.type}`)
  if (postData.hashtags && postData.hashtags.length > 0) features.push(`hashtags:${postData.hashtags.length}`)
  if (postData.content) {
    const contentLength = postData.content.length
    if (contentLength < 100) features.push('content:short')
    else if (contentLength < 300) features.push('content:medium')
    else features.push('content:long')
  }
  
  // 投稿時間の特徴
  const postDate = new Date(postData.createdAt?.toDate?.() || postData.createdAt)
  const hour = postDate.getHours()
  if (hour >= 6 && hour < 12) features.push('time:morning')
  else if (hour >= 12 && hour < 18) features.push('time:afternoon')
  else if (hour >= 18 && hour < 22) features.push('time:evening')
  else features.push('time:night')
  
  const dayOfWeek = postDate.getDay()
  if (dayOfWeek === 0 || dayOfWeek === 6) features.push('day:weekend')
  else features.push('day:weekday')

  return features
}

// パフォーマンス要因を分析
function analyzePerformanceFactors(postData: any, performanceGap: any): string[] {
  const factors = []
  
  if (performanceGap.likes > 0) factors.push('likes:positive')
  else if (performanceGap.likes < -50) factors.push('likes:negative')
  
  if (performanceGap.reach > 0) factors.push('reach:positive')
  else if (performanceGap.reach < -100) factors.push('reach:negative')
  
  if (performanceGap.engagement > 0) factors.push('engagement:positive')
  else if (performanceGap.engagement < -1) factors.push('engagement:negative')

  return factors
}

// AI学習データを更新
async function updateAILearningData(
  userId: string, 
  postData: any, 
  feedback: UserFeedback, 
  expectationAnalysis: ExpectationAnalysis
) {
  try {
    // ユーザーの学習データを取得または作成
    const learningDoc = await adminDb.collection('ai_learning_data').doc(userId).get()
    let learningData = learningDoc.exists ? learningDoc.data() : {
      userId,
      totalFeedback: 0,
      expectationAccuracy: 0,
      featurePreferences: {},
      performancePatterns: {},
      satisfactionHistory: [],
      createdAt: new Date(),
      updatedAt: new Date()
    }

    // 学習データを更新
    learningData.totalFeedback += 1
    learningData.satisfactionHistory.push({
      satisfaction: feedback.satisfaction,
      expectation: feedback.expectation,
      timestamp: new Date()
    })

    // 特徴の好みを更新
    expectationAnalysis.aiLearningData.features.forEach(feature => {
      if (!learningData.featurePreferences[feature]) {
        learningData.featurePreferences[feature] = { positive: 0, negative: 0, neutral: 0 }
      }
      
      if (feedback.expectation === 'exceeded') {
        learningData.featurePreferences[feature].positive += 1
      } else if (feedback.expectation === 'below') {
        learningData.featurePreferences[feature].negative += 1
      } else {
        learningData.featurePreferences[feature].neutral += 1
      }
    })

    // パフォーマンスパターンを更新
    expectationAnalysis.aiLearningData.performanceFactors.forEach(factor => {
      if (!learningData.performancePatterns[factor]) {
        learningData.performancePatterns[factor] = { count: 0, satisfaction: 0 }
      }
      
      learningData.performancePatterns[factor].count += 1
      learningData.performancePatterns[factor].satisfaction += feedback.satisfaction
    })

    // 期待値精度を計算
    const recentFeedback = learningData.satisfactionHistory.slice(-10)
    const accuracy = calculateExpectationAccuracy(recentFeedback)
    learningData.expectationAccuracy = accuracy

    learningData.updatedAt = new Date()

    // 学習データを保存
    await adminDb.collection('ai_learning_data').doc(userId).set(learningData)

    console.log('✅ AI学習データ更新完了:', { userId, totalFeedback: learningData.totalFeedback })

  } catch (error) {
    console.error('❌ AI学習データ更新エラー:', error)
  }
}

// 期待値精度を計算
function calculateExpectationAccuracy(feedbackHistory: any[]): number {
  if (feedbackHistory.length === 0) return 0

  let correctPredictions = 0
  feedbackHistory.forEach(feedback => {
    // 満足度が4以上なら「期待を上回った」、2以下なら「期待を下回った」、3なら「期待通り」
    const predictedExpectation = feedback.satisfaction >= 4 ? 'exceeded' : 
                                feedback.satisfaction <= 2 ? 'below' : 'met'
    
    if (predictedExpectation === feedback.expectation) {
      correctPredictions += 1
    }
  })

  return Math.round((correctPredictions / feedbackHistory.length) * 100)
}
