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

    console.log('📊 エンゲージメントランキング生成:', { userId, month, startDate, endDate })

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
          ranking: [],
          totalPosts: 0,
          message: '分析データがありません'
        }
      })
    }

    // エンゲージメント率を計算してランキング生成
    const rankingData = analysisData.map(post => {
      const likes = post.likes || 0
      const comments = post.comments || 0
      const saves = post.saves || 0
      const reach = post.reach || post.impressions || 1 // リーチが0の場合は1で割る
      
      const totalEngagement = likes + comments + saves
      const engagementRate = reach > 0 ? (totalEngagement / reach) * 100 : 0
      
      return {
        id: post.id,
        content: post.content || '投稿内容',
        postType: post.postType || 'フィード',
        hashtags: post.hashtags || [],
        postedAt: post.postedAt || post.createdAt,
        likes,
        comments,
        saves,
        reach,
        totalEngagement,
        engagementRate: Math.round(engagementRate * 100) / 100, // 小数点2桁まで
        category: post.category || 'その他'
      }
    })

    // エンゲージメント率でソート（降順）
    const ranking = rankingData
      .sort((a, b) => b.engagementRate - a.engagementRate)
      .slice(0, 10) // トップ10

    // 統計情報を計算
    const stats = {
      totalPosts: analysisData.length,
      averageEngagementRate: Math.round(
        (rankingData.reduce((sum, post) => sum + post.engagementRate, 0) / rankingData.length) * 100
      ) / 100,
      bestPost: ranking[0] || null,
      postTypeDistribution: rankingData.reduce((acc, post) => {
        acc[post.postType] = (acc[post.postType] || 0) + 1
        return acc
      }, {}),
      topHashtags: rankingData
        .flatMap(post => post.hashtags)
        .reduce((acc, hashtag) => {
          acc[hashtag] = (acc[hashtag] || 0) + 1
          return acc
        }, {})
    }

    // トップハッシュタグをソート
    const topHashtags = Object.entries(stats.topHashtags)
      .sort(([,a], [,b]) => (b as number) - (a as number))
      .slice(0, 5)
      .map(([hashtag, count]) => ({ hashtag, count }))

    console.log('🏆 ランキング生成完了:', { 
      rankingCount: ranking.length,
      averageEngagement: stats.averageEngagementRate,
      bestPost: stats.bestPost?.content
    })

    return NextResponse.json({
      success: true,
      data: {
        ranking,
        stats: {
          ...stats,
          topHashtags
        },
        month,
        generatedAt: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('エンゲージメントランキング生成エラー:', error)
    return NextResponse.json({ 
      error: 'ランキング生成に失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}
