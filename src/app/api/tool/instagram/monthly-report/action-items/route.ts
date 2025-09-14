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

    console.log('📋 アクションアイテム生成:', { userId, month, startDate, endDate })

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
          actionItems: [],
          insights: [],
          message: '分析データがありません'
        }
      })
    }

    // データ分析
    const stats = analyzePostData(analysisData)
    
    // アクションアイテム生成
    const actionItems = generateActionItems(stats, analysisData)
    
    // インサイト生成
    const insights = generateInsights(stats, analysisData)

    console.log('🎯 アクションアイテム生成完了:', { 
      actionItemsCount: actionItems.length,
      insightsCount: insights.length
    })

    return NextResponse.json({
      success: true,
      data: {
        actionItems,
        insights,
        month,
        generatedAt: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error('アクションアイテム生成エラー:', error)
    return NextResponse.json({ 
      error: 'アクションアイテム生成に失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}

// 投稿データ分析関数
function analyzePostData(analysisData: any[]) {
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
      acc[type] = { count: 0, totalEngagement: 0, totalReach: 0 }
    }
    acc[type].count++
    acc[type].totalEngagement += (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
    acc[type].totalReach += post.reach || post.impressions || 0
    return acc
  }, {})

  // ハッシュタグ分析
  const hashtagStats = analysisData
    .flatMap(post => post.hashtags || [])
    .reduce((acc, hashtag) => {
      acc[hashtag] = (acc[hashtag] || 0) + 1
      return acc
    }, {})

  // 時間帯分析
  const timeSlotStats = analysisData.reduce((acc, post) => {
    const hour = new Date(post.postedAt || post.createdAt).getHours()
    const slot = getTimeSlot(hour)
    if (!acc[slot]) {
      acc[slot] = { count: 0, totalEngagement: 0 }
    }
    acc[slot].count++
    acc[slot].totalEngagement += (post.likes || 0) + (post.comments || 0) + (post.saves || 0)
    return acc
  }, {})

  return {
    totalPosts,
    totalLikes,
    totalComments,
    totalSaves,
    totalReach,
    avgEngagementRate,
    postTypeStats,
    hashtagStats,
    timeSlotStats
  }
}

// 時間帯分類
function getTimeSlot(hour: number): string {
  if (hour >= 6 && hour < 12) return '朝 (6-12時)'
  if (hour >= 12 && hour < 18) return '昼 (12-18時)'
  if (hour >= 18 && hour < 22) return '夕方 (18-22時)'
  return '夜 (22-6時)'
}

// アクションアイテム生成
function generateActionItems(stats: any, analysisData: any[]) {
  const actionItems = []

  // エンゲージメント率が低い場合
  if (stats.avgEngagementRate < 3) {
    actionItems.push({
      id: 'low-engagement',
      priority: 'high',
      category: 'エンゲージメント',
      title: 'エンゲージメント率の改善',
      description: `現在のエンゲージメント率は${stats.avgEngagementRate.toFixed(1)}%です。より魅力的なコンテンツ作成を心がけましょう。`,
      actions: [
        'より視覚的に魅力的な画像・動画を使用する',
        'コメントを促す質問を投稿に含める',
        'ストーリーで双方向コンテンツを増やす'
      ]
    })
  }

  // 投稿タイプの偏り
  const postTypes = Object.keys(stats.postTypeStats)
  if (postTypes.length < 2) {
    actionItems.push({
      id: 'post-type-diversity',
      priority: 'medium',
      category: 'コンテンツ戦略',
      title: '投稿タイプの多様化',
      description: '投稿タイプが偏っています。バランスの取れたコンテンツ戦略を検討しましょう。',
      actions: [
        'フィード、リール、ストーリーをバランスよく投稿する',
        '各投稿タイプの特性を活かしたコンテンツを作成する',
        '投稿スケジュールを見直して多様性を確保する'
      ]
    })
  }

  // ハッシュタグの最適化
  const topHashtags = Object.entries(stats.hashtagStats)
    .sort(([,a], [,b]) => (b as number) - (a as number))
    .slice(0, 5)
  
  if (topHashtags.length < 3) {
    actionItems.push({
      id: 'hashtag-optimization',
      priority: 'medium',
      category: 'ハッシュタグ',
      title: 'ハッシュタグ戦略の見直し',
      description: 'ハッシュタグの使用が少ないようです。適切なハッシュタグでリーチを拡大しましょう。',
      actions: [
        '業界関連のハッシュタグを調査して追加する',
        'トレンドハッシュタグを適切に活用する',
        'ハッシュタグの組み合わせを最適化する'
      ]
    })
  }

  // 時間帯の最適化
  const bestTimeSlot = Object.entries(stats.timeSlotStats)
    .sort(([,a], [,b]) => (b as any).totalEngagement - (a as any).totalEngagement)[0]
  
  if (bestTimeSlot) {
    actionItems.push({
      id: 'time-optimization',
      priority: 'low',
      category: '投稿時間',
      title: '最適な投稿時間の活用',
      description: `${bestTimeSlot[0]}のエンゲージメントが良好です。この時間帯を積極的に活用しましょう。`,
      actions: [
        `主要投稿を${bestTimeSlot[0]}に集中させる`,
        '投稿スケジュールを最適化する',
        '時間帯別のコンテンツ戦略を検討する'
      ]
    })
  }

  // 投稿頻度の最適化
  if (stats.totalPosts < 10) {
    actionItems.push({
      id: 'posting-frequency',
      priority: 'medium',
      category: '投稿頻度',
      title: '投稿頻度の増加',
      description: '投稿数が少ないようです。定期的な投稿でアカウントの活性化を図りましょう。',
      actions: [
        '週3-4回の投稿を目標にする',
        '投稿スケジュールを事前に計画する',
        'バッチ投稿で効率化を図る'
      ]
    })
  }

  return actionItems
}

// インサイト生成
function generateInsights(stats: any, analysisData: any[]) {
  const insights = []

  // エンゲージメント率のインサイト
  if (stats.avgEngagementRate > 5) {
    insights.push({
      type: 'positive',
      title: '高いエンゲージメント率',
      description: `エンゲージメント率${stats.avgEngagementRate.toFixed(1)}%は良好です。現在の戦略を継続しましょう。`
    })
  } else if (stats.avgEngagementRate < 2) {
    insights.push({
      type: 'warning',
      title: 'エンゲージメント率の改善が必要',
      description: `エンゲージメント率${stats.avgEngagementRate.toFixed(1)}%は改善の余地があります。コンテンツの質を見直しましょう。`
    })
  }

  // 投稿タイプ別インサイト
  const bestPostType = Object.entries(stats.postTypeStats)
    .sort(([,a], [,b]) => (b as any).totalEngagement - (a as any).totalEngagement)[0]
  
  if (bestPostType) {
    insights.push({
      type: 'info',
      title: '最も効果的な投稿タイプ',
      description: `${bestPostType[0]}が最も高いエンゲージメントを獲得しています。この投稿タイプを積極的に活用しましょう。`
    })
  }

  // ハッシュタグインサイト
  const topHashtags = Object.entries(stats.hashtagStats)
    .sort(([,a], [,b]) => (b as number) - (a as number))
    .slice(0, 3)
  
  if (topHashtags.length > 0) {
    insights.push({
      type: 'info',
      title: '人気ハッシュタグ',
      description: `最も使用されているハッシュタグ: ${topHashtags.map(([tag]) => `#${tag}`).join(', ')}`
    })
  }

  return insights
}
