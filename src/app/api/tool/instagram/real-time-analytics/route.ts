import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  try {
    // 認証チェック
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, error: '認証が必要です' }, { status: 401 })
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    // クエリパラメータを取得
    const { searchParams } = new URL(req.url)
    const hours = parseInt(searchParams.get('hours') || '24')
    const postId = searchParams.get('postId')

    // リアルタイム分析データを取得
    const analyticsData = await getRealTimeAnalytics(userId, hours, postId)

    return NextResponse.json({ success: true, data: analyticsData })
  } catch (error) {
    console.error('リアルタイム分析エラー:', error)
    return NextResponse.json(
      { success: false, error: 'リアルタイム分析の取得に失敗しました' },
      { status: 500 }
    )
  }
}

async function getRealTimeAnalytics(userId: string, hours: number, postId?: string) {
  try {
    const now = new Date()
    const startTime = new Date(now.getTime() - (hours * 60 * 60 * 1000))
    
    let query = adminDb
      .collection('users')
      .doc(userId)
      .collection('posts')
      .where('date', '>=', startTime.toISOString())
      .orderBy('date', 'desc')

    if (postId) {
      query = query.where('id', '==', postId)
    }

    const postsSnapshot = await query.get()
    const posts = postsSnapshot.docs.map(doc => doc.data())

    // リアルタイム分析データを計算
    const analytics = {
      totalPosts: posts.length,
      totalLikes: posts.reduce((sum, post) => sum + (post.likes || 0), 0),
      totalComments: posts.reduce((sum, post) => sum + (post.comments || 0), 0),
      totalShares: posts.reduce((sum, post) => sum + (post.shares || 0), 0),
      totalSaves: posts.reduce((sum, post) => sum + (post.saves || 0), 0),
      totalReach: posts.reduce((sum, post) => sum + (post.reach || 0), 0),
      totalImpressions: posts.reduce((sum, post) => sum + (post.impressions || 0), 0),
      avgEngagementRate: calculateAvgEngagementRate(posts),
      topPerformingPosts: getTopPerformingPosts(posts, 5),
      hourlyBreakdown: getHourlyBreakdown(posts, hours),
      postTypeBreakdown: getPostTypeBreakdown(posts),
      engagementTrend: getEngagementTrend(posts, hours),
      recentActivity: getRecentActivity(posts, 10)
    }

    return analytics
  } catch (error) {
    console.error('リアルタイム分析データ取得エラー:', error)
    return {
      totalPosts: 0,
      totalLikes: 0,
      totalComments: 0,
      totalShares: 0,
      totalSaves: 0,
      totalReach: 0,
      totalImpressions: 0,
      avgEngagementRate: 0,
      topPerformingPosts: [],
      hourlyBreakdown: [],
      postTypeBreakdown: {},
      engagementTrend: [],
      recentActivity: []
    }
  }
}

function calculateAvgEngagementRate(posts: any[]) {
  if (posts.length === 0) return 0
  
  const totalEngagement = posts.reduce((sum, post) => {
    const followers = post.followers || 1000 // デフォルト値
    const engagement = (post.likes || 0) + (post.comments || 0) + (post.shares || 0) + (post.saves || 0)
    return sum + (engagement / followers) * 100
  }, 0)
  
  return Math.round((totalEngagement / posts.length) * 100) / 100
}

function getTopPerformingPosts(posts: any[], limit: number) {
  return posts
    .map(post => ({
      ...post,
      engagementScore: (post.likes || 0) + (post.comments || 0) * 2 + (post.shares || 0) * 3 + (post.saves || 0) * 2
    }))
    .sort((a, b) => b.engagementScore - a.engagementScore)
    .slice(0, limit)
}

function getHourlyBreakdown(posts: any[], hours: number) {
  const hourlyData = []
  const now = new Date()
  
  for (let i = hours - 1; i >= 0; i--) {
    const hourStart = new Date(now.getTime() - (i * 60 * 60 * 1000))
    const hourEnd = new Date(now.getTime() - ((i - 1) * 60 * 60 * 1000))
    
    const hourPosts = posts.filter(post => {
      const postDate = new Date(post.date)
      return postDate >= hourStart && postDate < hourEnd
    })
    
    hourlyData.push({
      hour: hourStart.getHours(),
      posts: hourPosts.length,
      likes: hourPosts.reduce((sum, post) => sum + (post.likes || 0), 0),
      comments: hourPosts.reduce((sum, post) => sum + (post.comments || 0), 0),
      shares: hourPosts.reduce((sum, post) => sum + (post.shares || 0), 0),
      saves: hourPosts.reduce((sum, post) => sum + (post.saves || 0), 0)
    })
  }
  
  return hourlyData
}

function getPostTypeBreakdown(posts: any[]) {
  const breakdown = {
    feed: { count: 0, totalLikes: 0, totalComments: 0, totalShares: 0, totalSaves: 0 },
    reel: { count: 0, totalLikes: 0, totalComments: 0, totalShares: 0, totalSaves: 0 },
    story: { count: 0, totalLikes: 0, totalComments: 0, totalShares: 0, totalSaves: 0 }
  }
  
  posts.forEach(post => {
    const type = post.type || 'feed'
    if (breakdown[type as keyof typeof breakdown]) {
      breakdown[type as keyof typeof breakdown].count++
      breakdown[type as keyof typeof breakdown].totalLikes += post.likes || 0
      breakdown[type as keyof typeof breakdown].totalComments += post.comments || 0
      breakdown[type as keyof typeof breakdown].totalShares += post.shares || 0
      breakdown[type as keyof typeof breakdown].totalSaves += post.saves || 0
    }
  })
  
  return breakdown
}

function getEngagementTrend(posts: any[], hours: number) {
  const trendData = []
  const now = new Date()
  
  for (let i = hours - 1; i >= 0; i--) {
    const hourStart = new Date(now.getTime() - (i * 60 * 60 * 1000))
    const hourEnd = new Date(now.getTime() - ((i - 1) * 60 * 60 * 1000))
    
    const hourPosts = posts.filter(post => {
      const postDate = new Date(post.date)
      return postDate >= hourStart && postDate < hourEnd
    })
    
    const totalEngagement = hourPosts.reduce((sum, post) => {
      return sum + (post.likes || 0) + (post.comments || 0) + (post.shares || 0) + (post.saves || 0)
    }, 0)
    
    trendData.push({
      time: hourStart.toISOString(),
      engagement: totalEngagement,
      posts: hourPosts.length
    })
  }
  
  return trendData
}

function getRecentActivity(posts: any[], limit: number) {
  return posts
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, limit)
    .map(post => ({
      id: post.id,
      title: post.title,
      type: post.type,
      date: post.date,
      likes: post.likes || 0,
      comments: post.comments || 0,
      shares: post.shares || 0,
      saves: post.saves || 0
    }))
}
