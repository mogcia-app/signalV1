import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { findRelevantContexts } from '../../../../../../packages/ai/ragService'
import { performInstagramAIAnalysis } from '../../../../../../packages/ai/llmService'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  console.log('🚀 POST /api/tool/instagram/analysis が呼ばれました')
  
  try {
    // Authorization header の取得
    const authHeader = req.headers.get('authorization')
    console.log('🔑 Authorization header:', authHeader ? '存在' : 'なし')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ 認証ヘッダーが不正です')
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    console.log('✅ ID Token を取得しました（長さ:', idToken.length, '）')

    // Firebase Admin SDK でユーザー認証
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    console.log('✅ ユーザー認証成功:', decodedToken.uid)

    // リクエストボディの取得
    const { period, month, posts } = await req.json()
    console.log('📊 分析リクエスト:', { period, month, postsCount: posts?.length })

    if (!posts || !Array.isArray(posts) || posts.length === 0) {
      return NextResponse.json({ error: '投稿データが不足しています' }, { status: 400 })
    }

    // 分析の実行
    const analysisResults = await performAnalysis(posts, period, month)
    
    // RAGとLLMを使用した高度なAI分析
    const enhancedAnalysis = await performEnhancedAIAnalysis(decodedToken.uid, posts, analysisResults)
    
    // 分析結果をFirestoreに保存
    await saveAnalysisResults(decodedToken.uid, month, { ...analysisResults, ...enhancedAnalysis })

    console.log('✅ 分析完了:', analysisResults)

    return NextResponse.json({ 
      success: true, 
      data: analysisResults 
    })

  } catch (e: any) {
    console.error('POST error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'POST failed' }, { status: 500 })
  }
}

// 分析の実行
async function performAnalysis(posts: any[], period: string, month: string) {
  console.log('🔍 分析開始:', { postsCount: posts.length, period, month })

  // 投稿タイプ別の統計
  const postTypeStats = calculatePostTypeStats(posts)
  
  // エンゲージメント分析
  const engagementAnalysis = analyzeEngagement(posts)
  
  // パフォーマンス分析
  const performanceAnalysis = analyzePerformance(posts)
  
  // トレンド分析
  const trendAnalysis = analyzeTrends(posts)
  
  // 時間帯分析
  const timeAnalysis = analyzePostingTimes(posts)
  
  // ハッシュタグ分析
  const hashtagAnalysis = analyzeHashtags(posts)
  
  // コンテンツ分析
  const contentAnalysis = analyzeContent(posts)
  
  // 改善提案の生成
  const improvementSuggestions = generateImprovementSuggestions(posts, postTypeStats, engagementAnalysis)
  
  // AI分析の実行
  const aiAnalysis = await performAIAnalysis(posts, engagementAnalysis, performanceAnalysis)
  
  // 予測KPIの計算
  const predictedKPIs = calculatePredictedKPIs(posts, performanceAnalysis)
  
  // ベンチマーク比較
  const benchmarkComparison = compareWithBenchmarks(engagementAnalysis, performanceAnalysis)

  return {
    period,
    month,
    postTypeStats,
    engagementAnalysis,
    performanceAnalysis,
    trendAnalysis,
    timeAnalysis,
    hashtagAnalysis,
    contentAnalysis,
    aiAnalysis,
    improvementSuggestions,
    predictedKPIs,
    benchmarkComparison,
    analyzedAt: new Date().toISOString()
  }
}

// 投稿タイプ別統計の計算
function calculatePostTypeStats(posts: any[]) {
  const stats = {
    feed: { count: 0, totalEngagement: 0, avgEngagement: 0 },
    reel: { count: 0, totalEngagement: 0, avgEngagement: 0 },
    story: { count: 0, totalEngagement: 0, avgEngagement: 0 }
  }

  posts.forEach(post => {
    const type = post.type
    if (stats[type as keyof typeof stats]) {
      stats[type as keyof typeof stats].count++
      const engagement = post.engagement.likes + post.engagement.comments + post.engagement.shares
      stats[type as keyof typeof stats].totalEngagement += engagement
    }
  })

  // 平均エンゲージメントの計算
  Object.keys(stats).forEach(type => {
    const typeStats = stats[type as keyof typeof stats]
    typeStats.avgEngagement = typeStats.count > 0 ? Math.round(typeStats.totalEngagement / typeStats.count) : 0
  })

  return stats
}

// エンゲージメント分析
function analyzeEngagement(posts: any[]) {
  const totalPosts = posts.length
  
  const totalLikes = posts.reduce((sum, post) => sum + post.engagement.likes, 0)
  const totalComments = posts.reduce((sum, post) => sum + post.engagement.comments, 0)
  const totalShares = posts.reduce((sum, post) => sum + post.engagement.shares, 0)
  const totalSaves = posts.reduce((sum, post) => sum + post.engagement.saves, 0)
  const totalReach = posts.reduce((sum, post) => sum + post.engagement.reach, 0)

  return {
    totalPosts,
    totalLikes,
    totalComments,
    totalShares,
    totalSaves,
    totalReach,
    avgLikes: Math.round(totalLikes / totalPosts),
    avgComments: Math.round(totalComments / totalPosts),
    avgShares: Math.round(totalShares / totalPosts),
    avgSaves: Math.round(totalSaves / totalPosts),
    avgReach: Math.round(totalReach / totalPosts),
    engagementRate: totalReach > 0 ? Math.round((totalLikes + totalComments + totalShares) / totalReach * 10000) / 100 : 0
  }
}

// パフォーマンス分析
function analyzePerformance(posts: any[]) {
  const feedPosts = posts.filter(post => post.type === 'feed')
  const reelPosts = posts.filter(post => post.type === 'reel')
  const storyPosts = posts.filter(post => post.type === 'story')

  return {
    feed: {
      count: feedPosts.length,
      avgSaveRate: feedPosts.length > 0 ? 
        Math.round(feedPosts.reduce((sum, post) => sum + post.performance.saveRate, 0) / feedPosts.length * 10) / 10 : 0
    },
    reel: {
      count: reelPosts.length,
      avgPlayRate: reelPosts.length > 0 ? 
        Math.round(reelPosts.reduce((sum, post) => sum + post.performance.playRate, 0) / reelPosts.length * 10) / 10 : 0
    },
    story: {
      count: storyPosts.length,
      avgViewRate: storyPosts.length > 0 ? 
        Math.round(storyPosts.reduce((sum, post) => sum + post.performance.viewRate, 0) / storyPosts.length * 10) / 10 : 0,
      avgTapRate: storyPosts.length > 0 ? 
        Math.round(storyPosts.reduce((sum, post) => sum + post.performance.tapRate, 0) / storyPosts.length * 10) / 10 : 0
    }
  }
}

// トレンド分析
function analyzeTrends(posts: any[]) {
  // 日付順にソート
  const sortedPosts = [...posts].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  
  if (sortedPosts.length < 2) {
    return { hasTrend: false, trend: 'stable', growthRate: 0 }
  }

  // 前半と後半のエンゲージメントを比較
  const midPoint = Math.floor(sortedPosts.length / 2)
  const firstHalf = sortedPosts.slice(0, midPoint)
  const secondHalf = sortedPosts.slice(midPoint)

  const firstHalfEngagement = firstHalf.reduce((sum, post) => 
    sum + post.engagement.likes + post.engagement.comments + post.engagement.shares, 0
  )
  const secondHalfEngagement = secondHalf.reduce((sum, post) => 
    sum + post.engagement.likes + post.engagement.comments + post.engagement.shares, 0
  )

  const growthRate = firstHalfEngagement > 0 ? 
    ((secondHalfEngagement - firstHalfEngagement) / firstHalfEngagement) * 100 : 0

  let trend = 'stable'
  if (growthRate > 10) trend = 'growing'
  else if (growthRate < -10) trend = 'declining'

  return {
    hasTrend: true,
    trend,
    growthRate: Math.round(growthRate * 10) / 10
  }
}

// 改善提案の生成
function generateImprovementSuggestions(posts: any[], postTypeStats: any, engagementAnalysis: any) {
  const suggestions = []

  // データ量に関する提案
  if (posts.length < 10) {
    suggestions.push({
      type: 'data_volume',
      priority: 'high',
      title: 'データ量の増加',
      description: 'より正確な分析のため、10件以上の投稿データを蓄積しましょう',
      action: '継続的な投稿とデータ入力'
    })
  }

  // 投稿タイプの多様性
  if (postTypeStats.reel.count === 0) {
    suggestions.push({
      type: 'content_diversity',
      priority: 'medium',
      title: 'リール投稿の開始',
      description: '動画コンテンツでエンゲージメント向上を狙いましょう',
      action: 'リール投稿の計画と実行'
    })
  }

  if (postTypeStats.story.count === 0) {
    suggestions.push({
      type: 'content_diversity',
      priority: 'medium',
      title: 'ストーリー投稿の開始',
      description: '日常的なコンテンツでフォロワーとの親近感を高めましょう',
      action: 'ストーリー投稿の定期化'
    })
  }

  // エンゲージメント率の改善
  if (engagementAnalysis.engagementRate < 2) {
    suggestions.push({
      type: 'engagement',
      priority: 'high',
      title: 'エンゲージメント率の改善',
      description: '現在のエンゲージメント率が低めです。コンテンツの質向上を検討しましょう',
      action: 'コンテンツ戦略の見直し'
    })
  }

  // コメント数の改善
  if (engagementAnalysis.avgComments < 2) {
    suggestions.push({
      type: 'engagement',
      priority: 'medium',
      title: 'コメント誘発の強化',
      description: 'コメントを促す質問や対話的なコンテンツを増やしましょう',
      action: '質問形式の投稿増加'
    })
  }

  return suggestions
}

// 予測KPIの計算
function calculatePredictedKPIs(posts: any[], performanceAnalysis: any) {
  const predictions = {
    feed: { saveRate: 0, confidence: 0 },
    reel: { playRate: 0, confidence: 0 },
    story: { viewRate: 0, tapRate: 0, confidence: 0 }
  }

  // データ量に基づく信頼度計算
  const confidence = Math.min(posts.length * 5, 80) // 最大80%

  // フィード保存率の予測
  if (performanceAnalysis.feed.count > 0) {
    predictions.feed.saveRate = performanceAnalysis.feed.avgSaveRate
    predictions.feed.confidence = confidence
  }

  // リール再生率の予測
  if (performanceAnalysis.reel.count > 0) {
    predictions.reel.playRate = performanceAnalysis.reel.avgPlayRate
    predictions.reel.confidence = confidence
  }

  // ストーリー指標の予測
  if (performanceAnalysis.story.count > 0) {
    predictions.story.viewRate = performanceAnalysis.story.avgViewRate
    predictions.story.tapRate = performanceAnalysis.story.avgTapRate
    predictions.story.confidence = confidence
  }

  return predictions
}

// 時間帯分析
function analyzePostingTimes(posts: any[]) {
  const hourlyStats = Array.from({ length: 24 }, (_, i) => ({
    hour: i,
    count: 0,
    totalEngagement: 0,
    avgEngagement: 0
  }))

  posts.forEach(post => {
    const postDate = new Date(post.date)
    const hour = postDate.getHours()
    const engagement = post.engagement.likes + post.engagement.comments + post.engagement.shares
    
    hourlyStats[hour].count++
    hourlyStats[hour].totalEngagement += engagement
  })

  // 平均エンゲージメントを計算
  hourlyStats.forEach(stat => {
    stat.avgEngagement = stat.count > 0 ? Math.round(stat.totalEngagement / stat.count) : 0
  })

  // ベスト投稿時間を特定
  const bestHour = hourlyStats.reduce((best, current) => 
    current.avgEngagement > best.avgEngagement ? current : best
  )

  return {
    hourlyStats,
    bestPostingTime: {
      hour: bestHour.hour,
      avgEngagement: bestHour.avgEngagement,
      count: bestHour.count
    },
    recommendations: generateTimeRecommendations(hourlyStats)
  }
}

// ハッシュタグ分析
function analyzeHashtags(posts: any[]) {
  const hashtagMap = new Map<string, { count: number; totalEngagement: number; avgEngagement: number }>()
  
  posts.forEach(post => {
    if (post.hashtags) {
      const hashtags = post.hashtags.split(' ').filter((tag: string) => tag.startsWith('#'))
      const engagement = post.engagement.likes + post.engagement.comments + post.engagement.shares
      
      hashtags.forEach((hashtag: string) => {
        const cleanTag = hashtag.toLowerCase()
        if (hashtagMap.has(cleanTag)) {
          const existing = hashtagMap.get(cleanTag)!
          existing.count++
          existing.totalEngagement += engagement
          existing.avgEngagement = Math.round(existing.totalEngagement / existing.count)
        } else {
          hashtagMap.set(cleanTag, {
            count: 1,
            totalEngagement: engagement,
            avgEngagement: engagement
          })
        }
      })
    }
  })

  // ハッシュタグをエンゲージメント順にソート
  const sortedHashtags = Array.from(hashtagMap.entries())
    .map(([tag, stats]) => ({ tag, ...stats }))
    .sort((a, b) => b.avgEngagement - a.avgEngagement)

  return {
    totalUniqueHashtags: hashtagMap.size,
    topHashtags: sortedHashtags.slice(0, 10),
    recommendations: generateHashtagRecommendations(sortedHashtags)
  }
}

// コンテンツ分析
function analyzeContent(posts: any[]) {
  const contentLengths = posts.map(post => post.content.length)
  const avgContentLength = Math.round(contentLengths.reduce((sum, len) => sum + len, 0) / posts.length)
  
  // エンゲージメント率とコンテンツ長の相関
  const contentEngagementCorrelation = calculateContentEngagementCorrelation(posts)
  
  // エモーション分析（簡単なキーワードベース）
  const emotionAnalysis = analyzeEmotions(posts)
  
  return {
    avgContentLength,
    contentEngagementCorrelation,
    emotionAnalysis,
    recommendations: generateContentRecommendations(avgContentLength, contentEngagementCorrelation)
  }
}

// RAGとLLMを使用した高度なAI分析
async function performEnhancedAIAnalysis(userId: string, posts: any[], analysisResults: any) {
  try {
    console.log('🤖 高度なAI分析開始:', { userId, postsCount: posts.length })

    // 1. RAGで過去の戦略データを検索
    const ragQuery = generateRAGQuery(posts, analysisResults)
    const ragResult = await findRelevantContexts(userId, ragQuery, {
      topK: 3,
      minSimilarity: 0.6,
      sns: 'instagram',
      includePerformanceData: true
    })

    console.log('🔍 RAG検索結果:', {
      found: ragResult.relevantContexts.length,
      averageSimilarity: ragResult.stats.averageSimilarity
    })

    // 2. ユーザープロファイルを取得
    const userProfile = await getUserProfile(userId)

    // 3. LLMで高度な分析を実行
    const aiAnalysis = await performInstagramAIAnalysis({
      posts,
      engagementAnalysis: analysisResults.engagementAnalysis,
      performanceAnalysis: analysisResults.performanceAnalysis,
      timeAnalysis: analysisResults.timeAnalysis,
      hashtagAnalysis: analysisResults.hashtagAnalysis,
      contentAnalysis: analysisResults.contentAnalysis,
      ragContext: ragResult.contextPrompt,
      userProfile
    })

    console.log('✅ 高度なAI分析完了:', {
      overallScore: aiAnalysis.overallScore,
      insightsCount: aiAnalysis.insights?.length || 0,
      confidence: aiAnalysis.confidence
    })

    return {
      aiAnalysis: aiAnalysis,
      ragContext: {
        found: ragResult.relevantContexts.length,
        averageSimilarity: ragResult.stats.averageSimilarity,
        topSimilarity: ragResult.stats.topSimilarity
      }
    }

  } catch (error) {
    console.error('❌ 高度なAI分析エラー:', error)
    // フォールバック: 基本的なAI分析を実行
    return await performBasicAIAnalysis(posts, analysisResults)
  }
}

// RAG検索クエリを生成
function generateRAGQuery(posts: any[], analysisResults: any): string {
  const queryParts = []
  
  // 投稿データから
  const postTypes = [...new Set(posts.map(p => p.type))]
  queryParts.push(`Instagram ${postTypes.join(', ')} 投稿分析`)
  
  // エンゲージメント情報から
  if (analysisResults.engagementAnalysis) {
    const eng = analysisResults.engagementAnalysis
    queryParts.push(`エンゲージメント率 ${eng.engagementRate.toFixed(1)}%`)
  }
  
  // パフォーマンス情報から
  if (analysisResults.performanceAnalysis) {
    const perf = analysisResults.performanceAnalysis
    queryParts.push(`平均いいね ${Math.round(perf.averageLikes)}`)
  }
  
  // ハッシュタグ情報から
  if (analysisResults.hashtagAnalysis?.effectiveHashtags) {
    queryParts.push(`ハッシュタグ ${analysisResults.hashtagAnalysis.effectiveHashtags.slice(0, 3).join(' ')}`)
  }
  
  return queryParts.join(' ')
}

// ユーザープロファイルを取得
async function getUserProfile(userId: string) {
  try {
    const userDoc = await adminDb.collection('users').doc(userId).get()
    if (!userDoc.exists) return null
    
    const userData = userDoc.data()
    const aiProfiles = userData?.aiProfiles?.instagram
    
    if (!aiProfiles) return null
    
    return {
      businessType: aiProfiles.businessType || '',
      targetAudience: aiProfiles.targetAudience || '',
      contentStrategy: aiProfiles.contentStrategy || '',
      goals: aiProfiles.goals || ''
    }
  } catch (error) {
    console.error('❌ ユーザープロファイル取得エラー:', error)
    return null
  }
}

// 基本的なAI分析（フォールバック）
async function performBasicAIAnalysis(posts: any[], analysisResults: any) {
  return {
    aiAnalysis: {
      overallScore: 75,
      insights: [
        {
          type: 'info',
          category: 'basic',
          title: '基本分析結果',
          description: '高度なAI分析が利用できないため、基本的な分析結果を表示しています。',
          confidence: 60
        }
      ],
      recommendations: [
        'エンゲージメント率の向上を目指しましょう',
        '投稿の一貫性を保ちましょう'
      ],
      nextSteps: [
        '定期的な投稿スケジュールを設定する',
        'ハッシュタグ戦略を見直す'
      ],
      confidence: 60
    },
    ragContext: {
      found: 0,
      averageSimilarity: 0,
      topSimilarity: 0
    }
  }
}

// AI分析の実行
async function performAIAnalysis(posts: any[], engagementAnalysis: any, performanceAnalysis: any) {
  try {
    // ここでAIサービスを呼び出してより高度な分析を実行
    // 現在は基本的な分析結果を返す
    const insights = []
    
    // エンゲージメント率の分析
    if (engagementAnalysis.engagementRate > 5) {
      insights.push({
        type: 'positive',
        category: 'engagement',
        title: '高いエンゲージメント率',
        description: '現在のエンゲージメント率は業界平均を上回っています',
        confidence: 85
      })
    } else if (engagementAnalysis.engagementRate < 2) {
      insights.push({
        type: 'warning',
        category: 'engagement',
        title: 'エンゲージメント率の改善が必要',
        description: 'エンゲージメント率を向上させるための戦略を検討しましょう',
        confidence: 90
      })
    }

    // コンテンツ多様性の分析
    const contentTypes = new Set(posts.map(post => post.type))
    if (contentTypes.size === 1) {
      insights.push({
        type: 'suggestion',
        category: 'content_diversity',
        title: 'コンテンツ多様性の向上',
        description: '異なるタイプのコンテンツを試して、より幅広いオーディエンスにアプローチしましょう',
        confidence: 75
      })
    }

    return {
      insights,
      overallScore: calculateOverallScore(engagementAnalysis, performanceAnalysis),
      nextSteps: generateNextSteps(insights)
    }
  } catch (error) {
    console.error('AI分析エラー:', error)
    return {
      insights: [],
      overallScore: 0,
      nextSteps: []
    }
  }
}

// ベンチマーク比較
function compareWithBenchmarks(engagementAnalysis: any, performanceAnalysis: any) {
  // 業界平均値（例）
  const industryBenchmarks = {
    engagementRate: 2.5, // 2.5%
    avgLikes: 50,
    avgComments: 5,
    avgSaves: 3
  }

  const comparison = {
    engagementRate: {
      current: engagementAnalysis.engagementRate,
      benchmark: industryBenchmarks.engagementRate,
      difference: engagementAnalysis.engagementRate - industryBenchmarks.engagementRate,
      status: engagementAnalysis.engagementRate > industryBenchmarks.engagementRate ? 'above' : 'below'
    },
    likes: {
      current: engagementAnalysis.avgLikes,
      benchmark: industryBenchmarks.avgLikes,
      difference: engagementAnalysis.avgLikes - industryBenchmarks.avgLikes,
      status: engagementAnalysis.avgLikes > industryBenchmarks.avgLikes ? 'above' : 'below'
    },
    comments: {
      current: engagementAnalysis.avgComments,
      benchmark: industryBenchmarks.avgComments,
      difference: engagementAnalysis.avgComments - industryBenchmarks.avgComments,
      status: engagementAnalysis.avgComments > industryBenchmarks.avgComments ? 'above' : 'below'
    }
  }

  return comparison
}

// 時間帯推奨の生成
function generateTimeRecommendations(hourlyStats: any[]) {
  const recommendations = []
  
  const topHours = hourlyStats
    .filter(stat => stat.count > 0)
    .sort((a, b) => b.avgEngagement - a.avgEngagement)
    .slice(0, 3)

  if (topHours.length > 0) {
    recommendations.push({
      type: 'timing',
      title: '最適な投稿時間',
      description: `${topHours[0].hour}時台が最もエンゲージメントが高いです`,
      priority: 'high'
    })
  }

  return recommendations
}

// ハッシュタグ推奨の生成
function generateHashtagRecommendations(sortedHashtags: any[]) {
  const recommendations = []
  
  if (sortedHashtags.length > 0) {
    recommendations.push({
      type: 'hashtag',
      title: '効果的なハッシュタグ',
      description: `${sortedHashtags[0].tag}が最もエンゲージメントを獲得しています`,
      priority: 'medium'
    })
  }

  return recommendations
}

// コンテンツ推奨の生成
function generateContentRecommendations(avgLength: number, correlation: number) {
  const recommendations = []
  
  if (avgLength < 50) {
    recommendations.push({
      type: 'content',
      title: 'コンテンツ長の最適化',
      description: 'もう少し詳細な説明を加えて、エンゲージメントを向上させましょう',
      priority: 'medium'
    })
  } else if (avgLength > 200) {
    recommendations.push({
      type: 'content',
      title: 'コンテンツの簡潔化',
      description: 'より簡潔で分かりやすいコンテンツを心がけましょう',
      priority: 'low'
    })
  }

  return recommendations
}

// コンテンツ長とエンゲージメントの相関計算
function calculateContentEngagementCorrelation(posts: any[]) {
  if (posts.length < 2) return 0

  const lengths = posts.map(post => post.content.length)
  const engagements = posts.map(post => 
    post.engagement.likes + post.engagement.comments + post.engagement.shares
  )

  const avgLength = lengths.reduce((sum, len) => sum + len, 0) / lengths.length
  const avgEngagement = engagements.reduce((sum, eng) => sum + eng, 0) / engagements.length

  let numerator = 0
  let lengthSumSq = 0
  let engagementSumSq = 0

  for (let i = 0; i < posts.length; i++) {
    const lengthDiff = lengths[i] - avgLength
    const engagementDiff = engagements[i] - avgEngagement
    
    numerator += lengthDiff * engagementDiff
    lengthSumSq += lengthDiff * lengthDiff
    engagementSumSq += engagementDiff * engagementDiff
  }

  const denominator = Math.sqrt(lengthSumSq * engagementSumSq)
  return denominator === 0 ? 0 : Math.round((numerator / denominator) * 100) / 100
}

// エモーション分析
function analyzeEmotions(posts: any[]) {
  const positiveWords = ['楽しい', '嬉しい', '素晴らしい', '最高', 'ありがとう', '感謝']
  const negativeWords = ['残念', '悲しい', '困った', '問題', '失敗']
  
  let positiveCount = 0
  let negativeCount = 0
  
  posts.forEach(post => {
    const content = post.content.toLowerCase()
    positiveWords.forEach(word => {
      if (content.includes(word)) positiveCount++
    })
    negativeWords.forEach(word => {
      if (content.includes(word)) negativeCount++
    })
  })

  return {
    positiveCount,
    negativeCount,
    sentiment: positiveCount > negativeCount ? 'positive' : negativeCount > positiveCount ? 'negative' : 'neutral'
  }
}

// 総合スコアの計算
function calculateOverallScore(engagementAnalysis: any, performanceAnalysis: any) {
  let score = 0
  
  // エンゲージメント率スコア (0-40点)
  if (engagementAnalysis.engagementRate > 5) score += 40
  else if (engagementAnalysis.engagementRate > 3) score += 30
  else if (engagementAnalysis.engagementRate > 2) score += 20
  else score += 10

  // コメント率スコア (0-30点)
  const commentRate = engagementAnalysis.avgComments / Math.max(engagementAnalysis.avgLikes, 1) * 100
  if (commentRate > 10) score += 30
  else if (commentRate > 5) score += 20
  else if (commentRate > 2) score += 10

  // 保存率スコア (0-30点)
  const saveRate = engagementAnalysis.avgSaves / Math.max(engagementAnalysis.avgLikes, 1) * 100
  if (saveRate > 5) score += 30
  else if (saveRate > 3) score += 20
  else if (saveRate > 1) score += 10

  return Math.min(score, 100)
}

// 次のステップの生成
function generateNextSteps(insights: any[]) {
  const nextSteps = []
  
  insights.forEach(insight => {
    switch (insight.category) {
      case 'engagement':
        nextSteps.push('エンゲージメント向上のためのコンテンツ戦略を検討する')
        break
      case 'content_diversity':
        nextSteps.push('多様なコンテンツタイプを試す')
        break
    }
  })

  return [...new Set(nextSteps)] // 重複を除去
}

// 分析結果をFirestoreに保存
async function saveAnalysisResults(userId: string, month: string, results: any) {
  try {
    const userRef = adminDb.collection('users').doc(userId)
    
    await userRef.set({
      analysisData: {
        lastUpdated: new Date(),
        monthlyAnalysis: {
          [month]: results
        }
      }
    }, { merge: true })

    console.log('✅ 分析結果をFirestoreに保存完了')
  } catch (error) {
    console.error('❌ 分析結果の保存エラー:', error)
  }
}
