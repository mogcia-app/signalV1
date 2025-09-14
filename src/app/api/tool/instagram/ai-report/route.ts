import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { findRelevantContexts } from '@/packages/ai/ragService'
import { performInstagramAIAnalysis } from '@/packages/ai/llmService'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    // 認証チェック
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, error: '認証が必要です' }, { status: 401 })
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    // リクエストボディを取得
    const { month, timeRange } = await req.json()
    if (!month) {
      return NextResponse.json({ success: false, error: '月の指定が必要です' }, { status: 400 })
    }

    // AIレポートを生成
    const aiReport = await generateAIReport(userId, month, timeRange || '720')

    return NextResponse.json({ success: true, data: aiReport })
  } catch (error) {
    console.error('AIレポート生成エラー:', error)
    return NextResponse.json(
      { success: false, error: 'AIレポートの生成に失敗しました' },
      { status: 500 }
    )
  }
}

async function generateAIReport(userId: string, month: string, timeRange: string) {
  try {
    // 月次データを取得
    const monthlyData = await getMonthlyData(userId, month)
    const previousMonth = getPreviousMonth(month)
    const previousMonthData = await getMonthlyData(userId, previousMonth)
    
    // ユーザープロファイルを取得
    const userProfile = await getUserProfile(userId)
    
    // RAGクエリを生成
    const ragQuery = generateAIReportQuery(monthlyData, previousMonthData, month, timeRange)
    
    // 関連するコンテキストを検索
    const relevantContexts = await findRelevantContexts(ragQuery, userId, 'instagram')
    
    // AI分析データを準備
    const analysisData = {
      monthlyData,
      previousMonthData,
      month,
      timeRange,
      userProfile,
      relevantContexts
    }
    
    // AIでレポートを生成
    const aiAnalysis = await performInstagramAIAnalysis(
      'monthly_ai_report',
      analysisData,
      relevantContexts
    )
    
    // 構造化されたレポートデータを生成
    const structuredReport = {
      summary: {
        title: `${month}月のInstagram分析レポート`,
        period: `${month}月`,
        overallScore: calculateOverallScore(monthlyData, previousMonthData),
        keyHighlights: generateKeyHighlights(monthlyData, previousMonthData),
        recommendations: aiAnalysis.recommendations || []
      },
      performance: {
        posts: {
          total: monthlyData.totalPosts,
          growth: calculateGrowthRate(monthlyData.totalPosts, previousMonthData.totalPosts),
          breakdown: {
            feed: monthlyData.feedPosts,
            reel: monthlyData.reelPosts,
            story: monthlyData.storyPosts
          }
        },
        engagement: {
          likes: {
            total: monthlyData.totalLikes,
            growth: calculateGrowthRate(monthlyData.totalLikes, previousMonthData.totalLikes),
            rate: monthlyData.avgEngagementRate
          },
          comments: {
            total: monthlyData.totalComments,
            growth: calculateGrowthRate(monthlyData.totalComments, previousMonthData.totalComments)
          },
          shares: {
            total: monthlyData.totalShares,
            growth: calculateGrowthRate(monthlyData.totalShares, previousMonthData.totalShares)
          },
          saves: {
            total: monthlyData.totalSaves,
            growth: calculateGrowthRate(monthlyData.totalSaves, previousMonthData.totalSaves)
          }
        },
        reach: {
          total: monthlyData.totalReach,
          growth: calculateGrowthRate(monthlyData.totalReach, previousMonthData.totalReach),
          impressions: monthlyData.totalImpressions
        }
      },
      insights: {
        topPerformingContent: identifyTopPerformingContent(monthlyData),
        trends: identifyTrends(monthlyData, previousMonthData),
        opportunities: identifyOpportunities(monthlyData, previousMonthData),
        challenges: identifyChallenges(monthlyData, previousMonthData)
      },
      aiAnalysis: {
        summary: aiAnalysis.summary || 'AI分析結果がありません',
        insights: aiAnalysis.insights || [],
        recommendations: aiAnalysis.recommendations || [],
        trends: aiAnalysis.trends || []
      },
      nextMonth: {
        goals: generateNextMonthGoals(monthlyData, previousMonthData),
        focusAreas: generateFocusAreas(monthlyData, previousMonthData),
        actionItems: generateActionItems(monthlyData, previousMonthData)
      }
    }

    return structuredReport
  } catch (error) {
    console.error('AIレポート生成エラー:', error)
    return {
      summary: {
        title: `${month}月のInstagram分析レポート`,
        period: `${month}月`,
        overallScore: 0,
        keyHighlights: ['データの取得に失敗しました'],
        recommendations: ['データの確認をお願いします']
      },
      performance: {},
      insights: {},
      aiAnalysis: {
        summary: 'AI分析の実行中にエラーが発生しました',
        insights: [],
        recommendations: [],
        trends: []
      },
      nextMonth: {
        goals: [],
        focusAreas: [],
        actionItems: []
      }
    }
  }
}

async function getMonthlyData(userId: string, month: string) {
  try {
    const analysisDoc = await adminDb
      .collection('users')
      .doc(userId)
      .collection('analysisData')
      .doc(month)
      .get()

    if (analysisDoc.exists) {
      const data = analysisDoc.data()
      return {
        totalPosts: data?.totalPosts || 0,
        feedPosts: data?.feedPosts || 0,
        reelPosts: data?.reelPosts || 0,
        storyPosts: data?.storyPosts || 0,
        totalLikes: data?.totalLikes || 0,
        totalComments: data?.totalComments || 0,
        totalShares: data?.totalShares || 0,
        totalSaves: data?.totalSaves || 0,
        totalReach: data?.totalReach || 0,
        totalImpressions: data?.totalImpressions || 0,
        avgEngagementRate: data?.avgEngagementRate || 0,
        avgSaveRate: data?.avgSaveRate || 0,
        avgPlayRate: data?.avgPlayRate || 0,
        avgViewRate: data?.avgViewRate || 0
      }
    }

    return {
      totalPosts: 0,
      feedPosts: 0,
      reelPosts: 0,
      storyPosts: 0,
      totalLikes: 0,
      totalComments: 0,
      totalShares: 0,
      totalSaves: 0,
      totalReach: 0,
      totalImpressions: 0,
      avgEngagementRate: 0,
      avgSaveRate: 0,
      avgPlayRate: 0,
      avgViewRate: 0
    }
  } catch (error) {
    console.error('月次データ取得エラー:', error)
    return {
      totalPosts: 0,
      feedPosts: 0,
      reelPosts: 0,
      storyPosts: 0,
      totalLikes: 0,
      totalComments: 0,
      totalShares: 0,
      totalSaves: 0,
      totalReach: 0,
      totalImpressions: 0,
      avgEngagementRate: 0,
      avgSaveRate: 0,
      avgPlayRate: 0,
      avgViewRate: 0
    }
  }
}

function getPreviousMonth(month: string): string {
  const [year, monthNum] = month.split('-').map(Number)
  let prevYear = year
  let prevMonth = monthNum - 1

  if (prevMonth === 0) {
    prevMonth = 12
    prevYear = year - 1
  }

  return `${prevYear}-${String(prevMonth).padStart(2, '0')}`
}

async function getUserProfile(userId: string) {
  try {
    const userDoc = await adminDb.collection('users').doc(userId).get()
    const userData = userDoc.data()
    
    return {
      userId,
      displayName: userData?.displayName || 'ユーザー',
      email: userData?.email || '',
      createdAt: userData?.createdAt || null
    }
  } catch (error) {
    console.error('ユーザープロファイル取得エラー:', error)
    return {
      userId,
      displayName: 'ユーザー',
      email: '',
      createdAt: null
    }
  }
}

function generateAIReportQuery(monthlyData: any, previousMonthData: any, month: string, timeRange: string) {
  return `
    Instagram月次レポート分析: ${month}
    今月の投稿数: ${monthlyData.totalPosts} (フィード: ${monthlyData.feedPosts}, リール: ${monthlyData.reelPosts}, ストーリー: ${monthlyData.storyPosts})
    今月のエンゲージメント: いいね ${monthlyData.totalLikes}, コメント ${monthlyData.totalComments}, 保存 ${monthlyData.totalSaves}
    前月比較: 投稿数 ${previousMonthData.totalPosts}, いいね ${previousMonthData.totalLikes}
    エンゲージメント率: ${monthlyData.avgEngagementRate}%, 保存率: ${monthlyData.avgSaveRate}%
    リーチ: ${monthlyData.totalReach}, インプレッション: ${monthlyData.totalImpressions}
    
    この月のパフォーマンスを分析し、以下の観点でレポートを生成してください：
    1. 全体的なパフォーマンス評価
    2. 前月との比較分析
    3. 成功要因の特定
    4. 改善点の提案
    5. 来月の戦略提案
    
    過去の成功戦略や改善提案を参考に、具体的で実行可能なアドバイスを提供してください。
  `.trim()
}

function calculateOverallScore(current: any, previous: any): number {
  const engagementScore = current.avgEngagementRate || 0
  const growthScore = calculateGrowthRate(current.totalLikes, previous.totalLikes)
  const consistencyScore = current.totalPosts > 0 ? Math.min(100, (current.totalPosts / 30) * 100) : 0
  
  return Math.round((engagementScore + growthScore + consistencyScore) / 3)
}

function calculateGrowthRate(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0
  return Math.round(((current - previous) / previous) * 100)
}

function generateKeyHighlights(current: any, previous: any): string[] {
  const highlights = []
  
  if (current.totalLikes > previous.totalLikes) {
    highlights.push(`いいね数が前月比${calculateGrowthRate(current.totalLikes, previous.totalLikes)}%増加`)
  }
  
  if (current.avgEngagementRate > 5) {
    highlights.push(`エンゲージメント率${current.avgEngagementRate}%を達成`)
  }
  
  if (current.totalPosts > 20) {
    highlights.push(`${current.totalPosts}件の投稿を完了`)
  }
  
  if (highlights.length === 0) {
    highlights.push('今月のデータを分析中です')
  }
  
  return highlights
}

function identifyTopPerformingContent(data: any): string[] {
  const insights = []
  
  if (data.reelPosts > data.feedPosts) {
    insights.push('リール投稿がフィード投稿を上回りました')
  }
  
  if (data.avgSaveRate > 8) {
    insights.push('保存率が高いコンテンツが多く見られます')
  }
  
  return insights
}

function identifyTrends(current: any, previous: any): string[] {
  const trends = []
  
  const likesGrowth = calculateGrowthRate(current.totalLikes, previous.totalLikes)
  if (likesGrowth > 20) {
    trends.push('いいね数の大幅な増加傾向')
  } else if (likesGrowth < -10) {
    trends.push('いいね数の減少傾向')
  }
  
  return trends
}

function identifyOpportunities(current: any, previous: any): string[] {
  const opportunities = []
  
  if (current.storyPosts < 10) {
    opportunities.push('ストーリー投稿の頻度を増やす余地があります')
  }
  
  if (current.avgEngagementRate < 5) {
    opportunities.push('エンゲージメント率の向上に取り組めます')
  }
  
  return opportunities
}

function identifyChallenges(current: any, previous: any): string[] {
  const challenges = []
  
  if (current.totalPosts < 15) {
    challenges.push('投稿頻度の維持が課題です')
  }
  
  if (current.avgEngagementRate < 3) {
    challenges.push('エンゲージメント率の向上が必要です')
  }
  
  return challenges
}

function generateNextMonthGoals(current: any, previous: any): string[] {
  return [
    `投稿数を${Math.max(30, current.totalPosts + 5)}件に増加`,
    `エンゲージメント率を${Math.max(8, current.avgEngagementRate + 2)}%に向上`,
    'リール投稿の割合を40%以上に維持'
  ]
}

function generateFocusAreas(current: any, previous: any): string[] {
  const focusAreas = []
  
  if (current.avgEngagementRate < 5) {
    focusAreas.push('エンゲージメント率の向上')
  }
  
  if (current.storyPosts < 10) {
    focusAreas.push('ストーリー投稿の活用')
  }
  
  focusAreas.push('コンテンツの質の向上')
  
  return focusAreas
}

function generateActionItems(current: any, previous: any): string[] {
  return [
    '投稿スケジュールの最適化',
    'ハッシュタグ戦略の見直し',
    'エンゲージメント率の高いコンテンツの分析',
    '投稿時間の最適化'
  ]
}
