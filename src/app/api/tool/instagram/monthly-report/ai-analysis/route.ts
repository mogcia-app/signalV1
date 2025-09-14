import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    // 認証チェック
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    const { month } = await req.json()
    
    if (!month) {
      return NextResponse.json({ error: '月の指定が必要です' }, { status: 400 })
    }

    // 月の開始日と終了日を計算
    const [year, monthNum] = month.split('-')
    const startDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1)
    const endDate = new Date(parseInt(year), parseInt(monthNum), 0, 23, 59, 59)

    console.log('🤖 AI分析開始:', { userId, month, startDate, endDate })

    // 投稿分析データを取得
    const analysisQuery = await adminDb
      .collection('users')
      .doc(userId)
      .collection('analysis')
      .where('createdAt', '>=', startDate)
      .where('createdAt', '<=', endDate)
      .orderBy('createdAt', 'desc')
      .get()

    const analysisData = analysisQuery.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt
    }))

    console.log('📈 分析データ取得:', { count: analysisData.length })

    if (analysisData.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          insights: [],
          recommendations: [],
          trends: [],
          message: '分析データがありません'
        }
      })
    }

    // AI分析を実行
    const aiAnalysis = await performAIAnalysis(analysisData, month)

    console.log('🤖 AI分析完了:', { 
      insightsCount: aiAnalysis.insights.length,
      recommendationsCount: aiAnalysis.recommendations.length,
      trendsCount: aiAnalysis.trends.length
    })

    return NextResponse.json({
      success: true,
      data: {
        ...aiAnalysis,
        month,
        generatedAt: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('AI分析エラー:', error)
    return NextResponse.json({ 
      error: 'AI分析に失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}

// AI分析実行関数
async function performAIAnalysis(analysisData: any[], month: string) {
  // データの前処理と統計計算
  const stats = calculateAdvancedStats(analysisData)
  
  // パターン分析
  const patterns = analyzePatterns(analysisData)
  
  // トレンド分析
  const trends = analyzeTrends(analysisData)
  
  // インサイト生成
  const insights = generateAIInsights(stats, patterns, trends)
  
  // 推奨事項生成
  const recommendations = generateAIRecommendations(stats, patterns, trends)
  
  // 予測分析
  const predictions = generatePredictions(stats, patterns, trends)

  return {
    insights,
    recommendations,
    trends,
    predictions,
    patterns,
    stats
  }
}

// 高度な統計計算
function calculateAdvancedStats(analysisData: any[]) {
  const totalPosts = analysisData.length
  const totalLikes = analysisData.reduce((sum, post) => sum + (post.likes || 0), 0)
  const totalComments = analysisData.reduce((sum, post) => sum + (post.comments || 0), 0)
  const totalSaves = analysisData.reduce((sum, post) => sum + (post.saves || 0), 0)
  const totalReach = analysisData.reduce((sum, post) => sum + (post.reach || post.impressions || 0), 0)
  
  const avgEngagementRate = totalReach > 0 ? ((totalLikes + totalComments + totalSaves) / totalReach) * 100 : 0
  
  // 投稿タイプ別分析
  const postTypeStats = analysisData.reduce((acc, post) => {
    const type = post.postType || 'フィード'
    if (!acc[type]) {
      acc[type] = { count: 0, totalEngagement: 0, totalReach: 0, posts: [] }
    }
    const engagement = (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
    acc[type].count++
    acc[type].totalEngagement += engagement
    acc[type].totalReach += post.reach || post.impressions || 0
    acc[type].posts.push({ ...post, engagement })
    return acc
  }, {})

  // 時間帯別分析
  const timeSlotStats = analysisData.reduce((acc, post) => {
    const hour = new Date(post.postedAt || post.createdAt).getHours()
    const slot = getTimeSlot(hour)
    if (!acc[slot]) {
      acc[slot] = { count: 0, totalEngagement: 0, posts: [] }
    }
    const engagement = (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
    acc[slot].count++
    acc[slot].totalEngagement += engagement
    acc[slot].posts.push({ ...post, engagement })
    return acc
  }, {})

  // ハッシュタグ分析
  const hashtagStats = analysisData
    .flatMap(post => (post.hashtags || []).map(hashtag => ({ hashtag, post })))
    .reduce((acc, { hashtag, post }) => {
      if (!acc[hashtag]) {
        acc[hashtag] = { count: 0, totalEngagement: 0, posts: [] }
      }
      const engagement = (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
      acc[hashtag].count++
      acc[hashtag].totalEngagement += engagement
      acc[hashtag].posts.push({ ...post, engagement })
      return acc
    }, {})

  // エンゲージメント率の分布
  const engagementRates = analysisData.map(post => {
    const reach = post.reach || post.impressions || 0
    const engagement = (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
    return reach > 0 ? (engagement / reach) * 100 : 0
  }).filter(rate => rate > 0)

  const avgEngagementRate = engagementRates.length > 0 
    ? engagementRates.reduce((sum, rate) => sum + rate, 0) / engagementRates.length 
    : 0

  const medianEngagementRate = engagementRates.length > 0
    ? engagementRates.sort((a, b) => a - b)[Math.floor(engagementRates.length / 2)]
    : 0

  return {
    totalPosts,
    totalLikes,
    totalComments,
    totalSaves,
    totalReach,
    avgEngagementRate,
    medianEngagementRate,
    postTypeStats,
    timeSlotStats,
    hashtagStats,
    engagementRates
  }
}

// パターン分析
function analyzePatterns(analysisData: any[]) {
  const patterns = []

  // 投稿頻度パターン
  const postingDays = analysisData.map(post => 
    new Date(post.postedAt || post.createdAt).getDay()
  )
  const dayFrequency = postingDays.reduce((acc, day) => {
    acc[day] = (acc[day] || 0) + 1
    return acc
  }, {})

  const mostActiveDay = Object.entries(dayFrequency)
    .sort(([,a], [,b]) => (b as number) - (a as number))[0]

  if (mostActiveDay) {
    patterns.push({
      type: 'posting_frequency',
      title: '最もアクティブな曜日',
      description: `${getDayName(parseInt(mostActiveDay[0]))}に${mostActiveDay[1]}件投稿しています`,
      confidence: 'high'
    })
  }

  // エンゲージメントパターン
  const highEngagementPosts = analysisData.filter(post => {
    const reach = post.reach || post.impressions || 0
    const engagement = (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
    return reach > 0 && (engagement / reach) * 100 > 5
  })

  if (highEngagementPosts.length > 0) {
    const commonHashtags = highEngagementPosts
      .flatMap(post => post.hashtags || [])
      .reduce((acc, hashtag) => {
        acc[hashtag] = (acc[hashtag] || 0) + 1
        return acc
      }, {})

    const topHashtag = Object.entries(commonHashtags)
      .sort(([,a], [,b]) => (b as number) - (a as number))[0]

    if (topHashtag) {
      patterns.push({
        type: 'engagement_pattern',
        title: '高エンゲージメント投稿の特徴',
        description: `#${topHashtag[0]}を使用した投稿が高エンゲージメントを獲得しています`,
        confidence: 'medium'
      })
    }
  }

  return patterns
}

// トレンド分析
function analyzeTrends(analysisData: any[]) {
  const trends = []

  // 週別トレンド
  const weeklyData = analysisData.reduce((acc, post) => {
    const date = new Date(post.postedAt || post.createdAt)
    const week = Math.ceil(date.getDate() / 7)
    if (!acc[week]) {
      acc[week] = { posts: 0, engagement: 0 }
    }
    acc[week].posts++
    acc[week].engagement += (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
    return acc
  }, {})

  const weeklyTrend = Object.entries(weeklyData)
    .sort(([a], [b]) => parseInt(a) - parseInt(b))
    .map(([week, data]) => ({
      week: parseInt(week),
      posts: (data as any).posts,
      engagement: (data as any).engagement
    }))

  if (weeklyTrend.length > 1) {
    const firstWeek = weeklyTrend[0]
    const lastWeek = weeklyTrend[weeklyTrend.length - 1]
    const engagementTrend = lastWeek.engagement > firstWeek.engagement ? 'up' : 'down'
    
    trends.push({
      type: 'weekly_engagement',
      title: '週別エンゲージメントトレンド',
      description: `第1週から第${lastWeek.week}週にかけてエンゲージメントが${engagementTrend === 'up' ? '上昇' : '下降'}しています`,
      trend: engagementTrend,
      confidence: 'medium'
    })
  }

  return trends
}

// AIインサイト生成
function generateAIInsights(stats: any, patterns: any[], trends: any[]) {
  const insights = []

  // エンゲージメント率のインサイト
  if (stats.avgEngagementRate > 5) {
    insights.push({
      type: 'positive',
      title: '優秀なエンゲージメント率',
      description: `平均エンゲージメント率${stats.avgEngagementRate.toFixed(1)}%は業界平均を上回っています`,
      impact: 'high',
      category: 'performance'
    })
  } else if (stats.avgEngagementRate < 2) {
    insights.push({
      type: 'warning',
      title: 'エンゲージメント率の改善が必要',
      description: `平均エンゲージメント率${stats.avgEngagementRate.toFixed(1)}%は改善の余地があります`,
      impact: 'high',
      category: 'performance'
    })
  }

  // 投稿タイプ別インサイト
  const bestPostType = Object.entries(stats.postTypeStats)
    .sort(([,a], [,b]) => (b as any).totalEngagement - (a as any).totalEngagement)[0]

  if (bestPostType) {
    insights.push({
      type: 'info',
      title: '最も効果的な投稿タイプ',
      description: `${bestPostType[0]}が最も高いエンゲージメントを獲得しています`,
      impact: 'medium',
      category: 'content_strategy'
    })
  }

  // 時間帯インサイト
  const bestTimeSlot = Object.entries(stats.timeSlotStats)
    .sort(([,a], [,b]) => (b as any).totalEngagement - (a as any).totalEngagement)[0]

  if (bestTimeSlot) {
    insights.push({
      type: 'info',
      title: '最適な投稿時間帯',
      description: `${bestTimeSlot[0]}の投稿が最も高いエンゲージメントを獲得しています`,
      impact: 'medium',
      category: 'timing'
    })
  }

  return insights
}

// AI推奨事項生成
function generateAIRecommendations(stats: any, patterns: any[], trends: any[]) {
  const recommendations = []

  // エンゲージメント率に基づく推奨事項
  if (stats.avgEngagementRate < 3) {
    recommendations.push({
      priority: 'high',
      category: 'content_quality',
      title: 'コンテンツ品質の向上',
      description: 'エンゲージメント率を向上させるため、より魅力的なコンテンツの作成を推奨します',
      actions: [
        '視覚的にインパクトのある画像・動画を使用する',
        'ストーリーテリングを活用した投稿を作成する',
        'ユーザーがコメントしたくなる質問を投稿に含める'
      ],
      expectedImpact: 'エンゲージメント率20-30%向上'
    })
  }

  // 投稿頻度に基づく推奨事項
  if (stats.totalPosts < 15) {
    recommendations.push({
      priority: 'medium',
      category: 'posting_frequency',
      title: '投稿頻度の最適化',
      description: 'より頻繁な投稿でフォロワーとの接点を増やしましょう',
      actions: [
        '週3-4回のフィード投稿を目標にする',
        'ストーリーズを毎日投稿する',
        'リールコンテンツを週2-3回投稿する'
      ],
      expectedImpact: 'リーチ10-15%向上'
    })
  }

  // ハッシュタグ戦略の推奨事項
  const hashtagCount = Object.keys(stats.hashtagStats).length
  if (hashtagCount < 10) {
    recommendations.push({
      priority: 'medium',
      category: 'hashtag_strategy',
      title: 'ハッシュタグ戦略の拡充',
      description: 'より多様なハッシュタグを使用してリーチを拡大しましょう',
      actions: [
        '業界関連のハッシュタグを調査して追加する',
        'トレンドハッシュタグを適切に活用する',
        'ニッチなハッシュタグも試す'
      ],
      expectedImpact: 'リーチ15-20%向上'
    })
  }

  return recommendations
}

// 予測分析
function generatePredictions(stats: any, patterns: any[], trends: any[]) {
  const predictions = []

  // エンゲージメント率の予測
  if (stats.avgEngagementRate > 0) {
    const predictedEngagement = stats.avgEngagementRate * 1.1 // 10%向上を予測
    predictions.push({
      type: 'engagement_forecast',
      title: '来月のエンゲージメント率予測',
      description: `現在のトレンドを維持すれば、来月は${predictedEngagement.toFixed(1)}%程度のエンゲージメント率が期待できます`,
      confidence: 'medium',
      timeframe: '1ヶ月'
    })
  }

  // 投稿数予測
  const weeklyPostingRate = stats.totalPosts / 4 // 4週間で割る
  const predictedPosts = Math.round(weeklyPostingRate * 4)
  predictions.push({
    type: 'posting_forecast',
    title: '来月の投稿数予測',
    description: `現在の投稿ペースを維持すれば、来月は約${predictedPosts}件の投稿が予想されます`,
    confidence: 'high',
    timeframe: '1ヶ月'
  })

  return predictions
}

// 時間帯分類
function getTimeSlot(hour: number): string {
  if (hour >= 6 && hour < 12) return '朝 (6-12時)'
  if (hour >= 12 && hour < 18) return '昼 (12-18時)'
  if (hour >= 18 && hour < 22) return '夕方 (18-22時)'
  return '夜 (22-6時)'
}

// 曜日名取得
function getDayName(day: number): string {
  const days = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日']
  return days[day] || '不明'
}
