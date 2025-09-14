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

    console.log('🧠 マインドマップ生成:', { userId, month, startDate, endDate })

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
          mindMapData: [],
          message: '分析データがありません'
        }
      })
    }

    // マインドマップデータ生成
    const mindMapData = generateMindMapData(analysisData)

    console.log('🧠 マインドマップ生成完了:', { 
      nodesCount: mindMapData.length
    })

    return NextResponse.json({
      success: true,
      data: {
        mindMapData,
        month,
        generatedAt: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('マインドマップ生成エラー:', error)
    return NextResponse.json({ 
      error: 'マインドマップ生成に失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}

// マインドマップデータ生成関数
function generateMindMapData(analysisData: any[]) {
  // 投稿タイプ別の統計を計算
  const postTypeStats = analysisData.reduce((acc, post) => {
    const type = post.postType || 'フィード'
    if (!acc[type]) {
      acc[type] = {
        count: 0,
        totalLikes: 0,
        totalComments: 0,
        totalSaves: 0,
        totalReach: 0,
        posts: []
      }
    }
    
    const likes = post.likes || 0
    const comments = post.comments || 0
    const saves = post.saves || 0
    const reach = post.reach || post.impressions || 0
    
    acc[type].count++
    acc[type].totalLikes += likes
    acc[type].totalComments += comments
    acc[type].totalSaves += saves
    acc[type].totalReach += reach
    acc[type].posts.push({
      id: post.id,
      content: post.content || '投稿内容',
      likes,
      comments,
      saves,
      reach,
      engagementRate: reach > 0 ? ((likes + comments + saves) / reach) * 100 : 0
    })
    
    return acc
  }, {})

  // カテゴリ別の統計を計算
  const categoryStats = analysisData.reduce((acc, post) => {
    const category = post.category || 'その他'
    if (!acc[category]) {
      acc[category] = {
        count: 0,
        totalLikes: 0,
        totalComments: 0,
        totalSaves: 0,
        totalReach: 0
      }
    }
    
    const likes = post.likes || 0
    const comments = post.comments || 0
    const saves = post.saves || 0
    const reach = post.reach || post.impressions || 0
    
    acc[category].count++
    acc[category].totalLikes += likes
    acc[category].totalComments += comments
    acc[category].totalSaves += saves
    acc[category].totalReach += reach
    
    return acc
  }, {})

  // ハッシュタグ別の統計を計算
  const hashtagStats = analysisData
    .flatMap(post => (post.hashtags || []).map(hashtag => ({ hashtag, post })))
    .reduce((acc, { hashtag, post }) => {
      if (!acc[hashtag]) {
        acc[hashtag] = {
          count: 0,
          totalLikes: 0,
          totalComments: 0,
          totalSaves: 0,
          totalReach: 0
        }
      }
      
      const likes = post.likes || 0
      const comments = post.comments || 0
      const saves = post.saves || 0
      const reach = post.reach || post.impressions || 0
      
      acc[hashtag].count++
      acc[hashtag].totalLikes += likes
      acc[hashtag].totalComments += comments
      acc[hashtag].totalSaves += saves
      acc[hashtag].totalReach += reach
      
      return acc
    }, {})

  // マインドマップノードを生成
  const mindMapNodes = []

  // 中央のアカウントノード
  const totalPosts = analysisData.length
  const totalLikes = analysisData.reduce((sum, post) => sum + (post.likes || 0), 0)
  const totalComments = analysisData.reduce((sum, post) => sum + (post.comments || 0), 0)
  const totalSaves = analysisData.reduce((sum, post) => sum + (post.saves || 0), 0)
  const totalReach = analysisData.reduce((sum, post) => sum + (post.reach || post.impressions || 0), 0)
  const avgEngagementRate = totalReach > 0 ? ((totalLikes + totalComments + totalSaves) / totalReach) * 100 : 0

  mindMapNodes.push({
    id: 'account',
    type: 'account',
    label: 'アカウント',
    size: 120,
    position: { x: 0, y: 0 },
    color: '#3B82F6',
    stats: {
      totalPosts,
      totalLikes,
      totalComments,
      totalSaves,
      totalReach,
      avgEngagementRate: Math.round(avgEngagementRate * 100) / 100
    }
  })

  // 投稿タイプノード
  const postTypeNodes = Object.entries(postTypeStats).map(([type, stats], index) => {
    const angle = (index * 120) * (Math.PI / 180) // 120度間隔
    const distance = 200
    const x = Math.cos(angle) * distance
    const y = Math.sin(angle) * distance
    
    const totalEngagement = stats.totalLikes + stats.totalComments + stats.totalSaves
    const avgEngagementRate = stats.totalReach > 0 ? (totalEngagement / stats.totalReach) * 100 : 0
    
    // サイズは投稿数とエンゲージメント率の組み合わせで決定
    const size = Math.max(60, Math.min(100, 60 + (stats.count * 2) + (avgEngagementRate * 2)))
    
    return {
      id: `post-type-${type}`,
      type: 'postType',
      label: type,
      size: Math.round(size),
      position: { x, y },
      color: getPostTypeColor(type),
      stats: {
        count: stats.count,
        totalLikes: stats.totalLikes,
        totalComments: stats.totalComments,
        totalSaves: stats.totalSaves,
        totalReach: stats.totalReach,
        avgEngagementRate: Math.round(avgEngagementRate * 100) / 100,
        topPosts: stats.posts
          .sort((a, b) => b.engagementRate - a.engagementRate)
          .slice(0, 3)
      }
    }
  })

  mindMapNodes.push(...postTypeNodes)

  // カテゴリノード（投稿数が多いもののみ）
  const topCategories = Object.entries(categoryStats)
    .filter(([, stats]) => stats.count >= 2) // 2件以上
    .sort(([,a], [,b]) => b.count - a.count)
    .slice(0, 4) // 最大4つ

  const categoryNodes = topCategories.map(([category, stats], index) => {
    const angle = (index * 90) * (Math.PI / 180) + Math.PI // 180度オフセット
    const distance = 300
    const x = Math.cos(angle) * distance
    const y = Math.sin(angle) * distance
    
    const totalEngagement = stats.totalLikes + stats.totalComments + stats.totalSaves
    const avgEngagementRate = stats.totalReach > 0 ? (totalEngagement / stats.totalReach) * 100 : 0
    
    const size = Math.max(50, Math.min(80, 50 + (stats.count * 3) + (avgEngagementRate * 1.5)))
    
    return {
      id: `category-${category}`,
      type: 'category',
      label: category,
      size: Math.round(size),
      position: { x, y },
      color: getCategoryColor(category),
      stats: {
        count: stats.count,
        totalLikes: stats.totalLikes,
        totalComments: stats.totalComments,
        totalSaves: stats.totalSaves,
        totalReach: stats.totalReach,
        avgEngagementRate: Math.round(avgEngagementRate * 100) / 100
      }
    }
  })

  mindMapNodes.push(...categoryNodes)

  // 人気ハッシュタグノード（使用頻度の高いもののみ）
  const topHashtags = Object.entries(hashtagStats)
    .filter(([, stats]) => stats.count >= 2) // 2回以上使用
    .sort(([,a], [,b]) => b.count - a.count)
    .slice(0, 3) // 最大3つ

  const hashtagNodes = topHashtags.map(([hashtag, stats], index) => {
    const angle = (index * 120) * (Math.PI / 180) + Math.PI / 2 // 90度オフセット
    const distance = 400
    const x = Math.cos(angle) * distance
    const y = Math.sin(angle) * distance
    
    const totalEngagement = stats.totalLikes + stats.totalComments + stats.totalSaves
    const avgEngagementRate = stats.totalReach > 0 ? (totalEngagement / stats.totalReach) * 100 : 0
    
    const size = Math.max(40, Math.min(70, 40 + (stats.count * 4) + (avgEngagementRate * 1)))
    
    return {
      id: `hashtag-${hashtag}`,
      type: 'hashtag',
      label: `#${hashtag}`,
      size: Math.round(size),
      position: { x, y },
      color: getHashtagColor(hashtag),
      stats: {
        count: stats.count,
        totalLikes: stats.totalLikes,
        totalComments: stats.totalComments,
        totalSaves: stats.totalSaves,
        totalReach: stats.totalReach,
        avgEngagementRate: Math.round(avgEngagementRate * 100) / 100
      }
    }
  })

  mindMapNodes.push(...hashtagNodes)

  return mindMapNodes
}

// 投稿タイプの色を取得
function getPostTypeColor(type: string): string {
  switch (type) {
    case 'フィード': return '#3B82F6'
    case 'リール': return '#10B981'
    case 'ストーリー': return '#8B5CF6'
    default: return '#6B7280'
  }
}

// カテゴリの色を取得
function getCategoryColor(category: string): string {
  const colors = ['#F59E0B', '#EF4444', '#EC4899', '#06B6D4', '#84CC16', '#F97316']
  const hash = category.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0)
    return a & a
  }, 0)
  return colors[Math.abs(hash) % colors.length]
}

// ハッシュタグの色を取得
function getHashtagColor(hashtag: string): string {
  const colors = ['#6366F1', '#A855F7', '#D946EF', '#F43F5E', '#FB7185', '#FBBF24']
  const hash = hashtag.split('').reduce((a, b) => {
    a = ((a << 5) - a) + b.charCodeAt(0)
    return a & a
  }, 0)
  return colors[Math.abs(hash) % colors.length]
}
