import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

// 比較分析の型定義
interface ComparisonAnalysis {
  period: string
  comparisonType: 'period' | 'post_type' | 'hashtag' | 'content' | 'time'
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
    const { 
      comparisonType, 
      baselinePeriod, 
      comparisonPeriod, 
      postType, 
      hashtags, 
      timeRange 
    } = await req.json()

    if (!comparisonType || !baselinePeriod || !comparisonPeriod) {
      return NextResponse.json({ error: '必須項目が不足しています' }, { status: 400 })
    }

    console.log('🔍 比較分析開始:', { comparisonType, baselinePeriod, comparisonPeriod })

    // 比較分析を実行
    const analysis = await performComparisonAnalysis(
      userId,
      comparisonType,
      baselinePeriod,
      comparisonPeriod,
      { postType, hashtags, timeRange }
    )

    console.log('✅ 比較分析完了:', analysis.analysis.insights.length, '件のインサイト')

    return NextResponse.json({
      success: true,
      data: analysis
    })

  } catch (error: any) {
    console.error('POST error:', error)
    return NextResponse.json({ success: false, error: error?.message ?? 'POST failed' }, { status: 500 })
  }
}

// 比較分析を実行
async function performComparisonAnalysis(
  userId: string,
  comparisonType: string,
  baselinePeriod: string,
  comparisonPeriod: string,
  filters: any
): Promise<ComparisonAnalysis> {
  // ベースライン期間のデータを取得
  const baselineData = await getPeriodData(userId, baselinePeriod, filters)
  
  // 比較期間のデータを取得
  const comparisonData = await getPeriodData(userId, comparisonPeriod, filters)

  // メトリクスを計算
  const baselineMetrics = calculateMetrics(baselineData.posts)
  const comparisonMetrics = calculateMetrics(comparisonData.posts)

  // ユーザー満足度を計算
  const baselineSatisfaction = await calculateUserSatisfaction(userId, baselineData.posts)
  const comparisonSatisfaction = await calculateUserSatisfaction(userId, comparisonData.posts)

  // パフォーマンス変化を分析
  const performanceChange = analyzePerformanceChange(baselineMetrics, comparisonMetrics)
  const satisfactionChange = analyzeSatisfactionChange(baselineSatisfaction, comparisonSatisfaction)

  // インサイトと推奨事項を生成
  const insights = generateInsights(performanceChange, satisfactionChange, comparisonType)
  const recommendations = generateRecommendations(performanceChange, satisfactionChange, comparisonType)

  // AI学習インサイトを生成
  const aiLearningInsights = await generateAILearningInsights(userId, baselineData, comparisonData)

  return {
    period: `${baselinePeriod} vs ${comparisonPeriod}`,
    comparisonType: comparisonType as any,
    baseline: {
      period: baselinePeriod,
      metrics: baselineMetrics,
      userSatisfaction: baselineSatisfaction
    },
    comparison: {
      period: comparisonPeriod,
      metrics: comparisonMetrics,
      userSatisfaction: comparisonSatisfaction
    },
    analysis: {
      performanceChange,
      satisfactionChange,
      insights,
      recommendations,
      aiLearningInsights
    }
  }
}

// 期間データを取得
async function getPeriodData(userId: string, period: string, filters: any) {
  let query = adminDb.collection('instagram_posts').where('userId', '==', userId)

  // 期間フィルタ
  const { startDate, endDate } = parsePeriod(period)
  if (startDate && endDate) {
    query = query.where('createdAt', '>=', startDate).where('createdAt', '<=', endDate)
  }

  // 投稿タイプフィルタ
  if (filters.postType) {
    query = query.where('type', '==', filters.postType)
  }

  const snapshot = await query.get()
  const posts = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }))

  // ハッシュタグフィルタ（クライアント側で処理）
  let filteredPosts = posts
  if (filters.hashtags && filters.hashtags.length > 0) {
    filteredPosts = posts.filter(post => 
      filters.hashtags.some((tag: string) => 
        post.hashtags && post.hashtags.includes(tag)
      )
    )
  }

  return { posts: filteredPosts }
}

// 期間をパース
function parsePeriod(period: string): { startDate: Date | null, endDate: Date | null } {
  const now = new Date()
  
  switch (period) {
    case 'this_month':
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
      return { startDate: thisMonthStart, endDate: thisMonthEnd }
    
    case 'last_month':
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59)
      return { startDate: lastMonthStart, endDate: lastMonthEnd }
    
    case 'this_week':
      const thisWeekStart = new Date(now)
      thisWeekStart.setDate(now.getDate() - now.getDay())
      thisWeekStart.setHours(0, 0, 0, 0)
      const thisWeekEnd = new Date(thisWeekStart)
      thisWeekEnd.setDate(thisWeekStart.getDate() + 6)
      thisWeekEnd.setHours(23, 59, 59, 999)
      return { startDate: thisWeekStart, endDate: thisWeekEnd }
    
    case 'last_week':
      const lastWeekStart = new Date(now)
      lastWeekStart.setDate(now.getDate() - now.getDay() - 7)
      lastWeekStart.setHours(0, 0, 0, 0)
      const lastWeekEnd = new Date(lastWeekStart)
      lastWeekEnd.setDate(lastWeekStart.getDate() + 6)
      lastWeekEnd.setHours(23, 59, 59, 999)
      return { startDate: lastWeekStart, endDate: lastWeekEnd }
    
    default:
      return { startDate: null, endDate: null }
  }
}

// メトリクスを計算
function calculateMetrics(posts: any[]) {
  if (posts.length === 0) {
    return {
      totalPosts: 0,
      avgLikes: 0,
      avgReach: 0,
      avgEngagement: 0,
      totalEngagement: 0
    }
  }

  const totalLikes = posts.reduce((sum, post) => sum + (post.engagement?.likes || 0), 0)
  const totalReach = posts.reduce((sum, post) => sum + (post.engagement?.reach || 0), 0)
  const totalEngagement = posts.reduce((sum, post) => {
    const engagement = post.engagement || {}
    return sum + (engagement.likes || 0) + (engagement.comments || 0) + 
           (engagement.shares || 0) + (engagement.saves || 0)
  }, 0)

  return {
    totalPosts: posts.length,
    avgLikes: Math.round(totalLikes / posts.length),
    avgReach: Math.round(totalReach / posts.length),
    avgEngagement: Math.round((totalEngagement / totalReach) * 100) / 100,
    totalEngagement
  }
}

// ユーザー満足度を計算
async function calculateUserSatisfaction(userId: string, posts: any[]) {
  if (posts.length === 0) {
    return {
      exceeded: 0,
      met: 0,
      below: 0,
      avgSatisfaction: 0
    }
  }

  // フィードバックデータを取得
  const postIds = posts.map(post => post.id)
  const feedbackSnapshot = await adminDb.collection('user_feedback')
    .where('userId', '==', userId)
    .where('postId', 'in', postIds)
    .get()

  const feedbacks = feedbackSnapshot.docs.map(doc => doc.data())
  
  if (feedbacks.length === 0) {
    return {
      exceeded: 0,
      met: 0,
      below: 0,
      avgSatisfaction: 0
    }
  }

  const exceeded = feedbacks.filter(f => f.expectation === 'exceeded').length
  const met = feedbacks.filter(f => f.expectation === 'met').length
  const below = feedbacks.filter(f => f.expectation === 'below').length
  const avgSatisfaction = feedbacks.reduce((sum, f) => sum + f.satisfaction, 0) / feedbacks.length

  return {
    exceeded,
    met,
    below,
    avgSatisfaction: Math.round(avgSatisfaction * 100) / 100
  }
}

// パフォーマンス変化を分析
function analyzePerformanceChange(baseline: any, comparison: any) {
  const likesChange = comparison.avgLikes - baseline.avgLikes
  const reachChange = comparison.avgReach - baseline.avgReach
  const engagementChange = comparison.avgEngagement - baseline.avgEngagement

  return {
    likes: {
      value: likesChange,
      percentage: baseline.avgLikes > 0 ? Math.round((likesChange / baseline.avgLikes) * 100) : 0,
      trend: likesChange > 0 ? 'up' : likesChange < 0 ? 'down' : 'stable'
    },
    reach: {
      value: reachChange,
      percentage: baseline.avgReach > 0 ? Math.round((reachChange / baseline.avgReach) * 100) : 0,
      trend: reachChange > 0 ? 'up' : reachChange < 0 ? 'down' : 'stable'
    },
    engagement: {
      value: engagementChange,
      percentage: baseline.avgEngagement > 0 ? Math.round((engagementChange / baseline.avgEngagement) * 100) : 0,
      trend: engagementChange > 0 ? 'up' : engagementChange < 0 ? 'down' : 'stable'
    }
  }
}

// 満足度変化を分析
function analyzeSatisfactionChange(baseline: any, comparison: any) {
  const exceededChange = comparison.exceeded - baseline.exceeded
  const metChange = comparison.met - baseline.met
  const belowChange = comparison.below - baseline.below
  const satisfactionChange = comparison.avgSatisfaction - baseline.avgSatisfaction

  return {
    exceeded: {
      value: exceededChange,
      percentage: baseline.exceeded > 0 ? Math.round((exceededChange / baseline.exceeded) * 100) : 0
    },
    met: {
      value: metChange,
      percentage: baseline.met > 0 ? Math.round((metChange / baseline.met) * 100) : 0
    },
    below: {
      value: belowChange,
      percentage: baseline.below > 0 ? Math.round((belowChange / baseline.below) * 100) : 0
    },
    avgSatisfaction: {
      value: satisfactionChange,
      percentage: baseline.avgSatisfaction > 0 ? Math.round((satisfactionChange / baseline.avgSatisfaction) * 100) : 0
    }
  }
}

// インサイトを生成
function generateInsights(performanceChange: any, satisfactionChange: any, comparisonType: string): string[] {
  const insights = []

  // パフォーマンスインサイト
  if (performanceChange.likes.trend === 'up') {
    insights.push(`いいね数が${performanceChange.likes.percentage}%向上しました`)
  } else if (performanceChange.likes.trend === 'down') {
    insights.push(`いいね数が${Math.abs(performanceChange.likes.percentage)}%減少しました`)
  }

  if (performanceChange.engagement.trend === 'up') {
    insights.push(`エンゲージメント率が${performanceChange.engagement.percentage}%向上しました`)
  } else if (performanceChange.engagement.trend === 'down') {
    insights.push(`エンゲージメント率が${Math.abs(performanceChange.engagement.percentage)}%減少しました`)
  }

  // 満足度インサイト
  if (satisfactionChange.exceeded.value > 0) {
    insights.push(`期待を上回る投稿が${satisfactionChange.exceeded.value}件増加しました`)
  }

  if (satisfactionChange.avgSatisfaction.value > 0) {
    insights.push(`平均満足度が${satisfactionChange.avgSatisfaction.value}ポイント向上しました`)
  }

  return insights
}

// 推奨事項を生成
function generateRecommendations(performanceChange: any, satisfactionChange: any, comparisonType: string): string[] {
  const recommendations = []

  if (performanceChange.likes.trend === 'down') {
    recommendations.push('いいね数を向上させるため、より魅力的なコンテンツの作成を検討してください')
  }

  if (performanceChange.engagement.trend === 'down') {
    recommendations.push('エンゲージメント率を向上させるため、オーディエンスとの対話を増やしてください')
  }

  if (satisfactionChange.below.value > 0) {
    recommendations.push('期待を下回る投稿が増えているため、投稿戦略の見直しを検討してください')
  }

  return recommendations
}

// AI学習インサイトを生成
async function generateAILearningInsights(userId: string, baselineData: any, comparisonData: any) {
  try {
    // AI学習データを取得
    const learningDoc = await adminDb.collection('ai_learning_data').doc(userId).get()
    if (!learningDoc.exists) {
      return {
        patternChanges: [],
        userPreferenceChanges: [],
        performanceFactors: []
      }
    }

    const learningData = learningDoc.data()
    
    // パターン変化を分析
    const patternChanges = analyzePatternChanges(learningData)
    
    // ユーザー好みの変化を分析
    const userPreferenceChanges = analyzeUserPreferenceChanges(learningData)
    
    // パフォーマンス要因を分析
    const performanceFactors = analyzePerformanceFactors(learningData)

    return {
      patternChanges,
      userPreferenceChanges,
      performanceFactors
    }

  } catch (error) {
    console.error('AI学習インサイト生成エラー:', error)
    return {
      patternChanges: [],
      userPreferenceChanges: [],
      performanceFactors: []
    }
  }
}

// パターン変化を分析
function analyzePatternChanges(learningData: any): string[] {
  const changes = []
  
  if (learningData.featurePreferences) {
    const features = Object.keys(learningData.featurePreferences)
    features.forEach(feature => {
      const pref = learningData.featurePreferences[feature]
      const total = pref.positive + pref.negative + pref.neutral
      if (total > 0) {
        const positiveRate = (pref.positive / total) * 100
        if (positiveRate > 70) {
          changes.push(`${feature}が高く評価される傾向があります`)
        } else if (positiveRate < 30) {
          changes.push(`${feature}が低く評価される傾向があります`)
        }
      }
    })
  }

  return changes
}

// ユーザー好みの変化を分析
function analyzeUserPreferenceChanges(learningData: any): string[] {
  const changes = []
  
  if (learningData.satisfactionHistory && learningData.satisfactionHistory.length > 5) {
    const recent = learningData.satisfactionHistory.slice(-5)
    const older = learningData.satisfactionHistory.slice(-10, -5)
    
    if (recent.length > 0 && older.length > 0) {
      const recentAvg = recent.reduce((sum: number, f: any) => sum + f.satisfaction, 0) / recent.length
      const olderAvg = older.reduce((sum: number, f: any) => sum + f.satisfaction, 0) / older.length
      
      if (recentAvg > olderAvg + 0.5) {
        changes.push('最近の投稿に対する満足度が向上しています')
      } else if (recentAvg < olderAvg - 0.5) {
        changes.push('最近の投稿に対する満足度が低下しています')
      }
    }
  }

  return changes
}

// パフォーマンス要因を分析
function analyzePerformanceFactors(learningData: any): string[] {
  const factors = []
  
  if (learningData.performancePatterns) {
    const patterns = Object.keys(learningData.performancePatterns)
    patterns.forEach(pattern => {
      const data = learningData.performancePatterns[pattern]
      if (data.count > 2) {
        const avgSatisfaction = data.satisfaction / data.count
        if (avgSatisfaction > 4) {
          factors.push(`${pattern}が高い満足度につながっています`)
        } else if (avgSatisfaction < 2) {
          factors.push(`${pattern}が低い満足度につながっています`)
        }
      }
    })
  }

  return factors
}
