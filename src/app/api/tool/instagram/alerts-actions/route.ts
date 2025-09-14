import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

interface Alert {
  id: string
  type: 'warning' | 'danger' | 'success' | 'info'
  priority: 'high' | 'medium' | 'low'
  title: string
  message: string
  action: string
  actionUrl?: string
  category: 'engagement' | 'posting' | 'content' | 'growth' | 'performance'
  createdAt: string
  resolvedAt?: string
}

interface Action {
  id: string
  type: 'immediate' | 'scheduled' | 'ongoing'
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string
  actionUrl: string
  category: 'posting' | 'content' | 'analysis' | 'optimization'
  estimatedTime: string
  impact: 'high' | 'medium' | 'low'
  createdAt: string
}

export async function GET(req: NextRequest) {
  try {
    // 認証チェック
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    console.log('🚨 アラート・アクション生成開始:', { userId })

    // KPIデータを取得
    const kpiData = await getKPIData(userId)
    
    // アラートを生成
    const alerts = generateAlerts(kpiData)
    
    // アクションを生成
    const actions = generateActions(kpiData, alerts)
    
    // 結果を統合
    const result = {
      alerts,
      actions,
      summary: {
        totalAlerts: alerts.length,
        highPriorityAlerts: alerts.filter(a => a.priority === 'high').length,
        totalActions: actions.length,
        immediateActions: actions.filter(a => a.type === 'immediate').length
      },
      generatedAt: new Date().toISOString()
    }

    console.log('✅ アラート・アクション生成完了:', result.summary)

    return NextResponse.json({
      success: true,
      data: result
    })

  } catch (error) {
    console.error('アラート・アクション生成エラー:', error)
    return NextResponse.json({ 
      error: 'アラート・アクションの生成に失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}

// KPIデータを取得
async function getKPIData(userId: string) {
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59)

  // 今月のデータを取得
  let thisMonthData = []
  try {
    const thisMonthQuery = await adminDb
      .collection('users')
      .doc(userId)
      .collection('analysis')
      .where('createdAt', '>=', thisMonthStart)
      .where('createdAt', '<=', now)
      .orderBy('createdAt', 'desc')
      .get()

    thisMonthData = thisMonthQuery.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        postType: data.postType || data.type || 'フィード',
        likes: data.engagement?.likes || data.likes || 0,
        comments: data.engagement?.comments || data.comments || 0,
        saves: data.engagement?.saves || data.saves || 0,
        reach: data.engagement?.reach || data.reach || 0,
        impressions: data.engagement?.impressions || data.impressions || 0,
        postedAt: data.postedAt || data.date || data.createdAt,
        createdAt: data.createdAt,
        content: data.content || '',
        hashtags: data.hashtags || []
      }
    })
  } catch (error) {
    console.log('今月のデータ取得エラー:', error)
  }

  // 先月のデータを取得
  let lastMonthData = []
  try {
    const lastMonthQuery = await adminDb
      .collection('users')
      .doc(userId)
      .collection('analysis')
      .where('createdAt', '>=', lastMonthStart)
      .where('createdAt', '<=', lastMonthEnd)
      .orderBy('createdAt', 'desc')
      .get()

    lastMonthData = lastMonthQuery.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        postType: data.postType || data.type || 'フィード',
        likes: data.engagement?.likes || data.likes || 0,
        comments: data.engagement?.comments || data.comments || 0,
        saves: data.engagement?.saves || data.saves || 0,
        reach: data.engagement?.reach || data.reach || 0,
        impressions: data.engagement?.impressions || data.impressions || 0,
        postedAt: data.postedAt || data.date || data.createdAt,
        createdAt: data.createdAt,
        content: data.content || '',
        hashtags: data.hashtags || []
      }
    })
  } catch (error) {
    console.log('先月のデータ取得エラー:', error)
  }

  // KPI計算
  const calculateKPIs = (data: any[]) => {
    const totalPosts = data.length
    const totalLikes = data.reduce((sum, post) => sum + (post.likes || 0), 0)
    const totalComments = data.reduce((sum, post) => sum + (post.comments || 0), 0)
    const totalSaves = data.reduce((sum, post) => sum + (post.saves || 0), 0)
    const totalReach = data.reduce((sum, post) => sum + (post.reach || post.impressions || 0), 0)
    
    const totalEngagement = totalLikes + totalComments + totalSaves
    const avgEngagementRate = totalReach > 0 ? (totalEngagement / totalReach) * 100 : 0
    const avgSaveRate = totalReach > 0 ? (totalSaves / totalReach) * 100 : 0
    const avgLikeRate = totalReach > 0 ? (totalLikes / totalReach) * 100 : 0
    const avgCommentRate = totalReach > 0 ? (totalComments / totalReach) * 100 : 0

    return {
      totalPosts,
      totalLikes,
      totalComments,
      totalSaves,
      totalReach,
      totalEngagement,
      avgEngagementRate: Math.round(avgEngagementRate * 100) / 100,
      avgSaveRate: Math.round(avgSaveRate * 100) / 100,
      avgLikeRate: Math.round(avgLikeRate * 100) / 100,
      avgCommentRate: Math.round(avgCommentRate * 100) / 100
    }
  }

  const thisMonthKPIs = calculateKPIs(thisMonthData)
  const lastMonthKPIs = calculateKPIs(lastMonthData)

  // 目標設定（デフォルト値）
  const goals = {
    monthlyPosts: 20,
    weeklyPosts: 5,
    engagementRate: 3.0,
    saveRate: 2.0,
    commentRate: 0.5
  }

  return {
    thisMonth: thisMonthKPIs,
    lastMonth: lastMonthKPIs,
    thisMonthData,
    lastMonthData,
    goals,
    currentDate: now
  }
}

// アラートを生成
function generateAlerts(kpiData: any): Alert[] {
  const alerts: Alert[] = []
  const now = new Date().toISOString()

  // 1. 投稿数に関するアラート
  if (kpiData.thisMonth.totalPosts < kpiData.goals.monthlyPosts * 0.5) {
    alerts.push({
      id: `alert-posts-${Date.now()}`,
      type: 'danger',
      priority: 'high',
      title: '投稿数が大幅に不足',
      message: `今月の投稿数は${kpiData.thisMonth.totalPosts}件で、目標の50%未満です`,
      action: '投稿スケジュールを立てて継続的に投稿しましょう',
      actionUrl: '/tool/instagram/schedule',
      category: 'posting',
      createdAt: now
    })
  } else if (kpiData.thisMonth.totalPosts < kpiData.goals.monthlyPosts * 0.8) {
    alerts.push({
      id: `alert-posts-warning-${Date.now()}`,
      type: 'warning',
      priority: 'medium',
      title: '投稿数が目標に届いていません',
      message: `今月の投稿数は${kpiData.thisMonth.totalPosts}件で、目標の80%未満です`,
      action: '投稿頻度を上げて目標達成を目指しましょう',
      actionUrl: '/tool/instagram/schedule',
      category: 'posting',
      createdAt: now
    })
  }

  // 2. エンゲージメント率に関するアラート
  if (kpiData.thisMonth.avgEngagementRate < kpiData.goals.engagementRate * 0.5) {
    alerts.push({
      id: `alert-engagement-${Date.now()}`,
      type: 'danger',
      priority: 'high',
      title: 'エンゲージメント率が大幅に低下',
      message: `現在のエンゲージメント率は${kpiData.thisMonth.avgEngagementRate}%で、目標の50%未満です`,
      action: 'コンテンツの質と投稿タイミングを見直しましょう',
      actionUrl: '/tool/instagram/analysis',
      category: 'engagement',
      createdAt: now
    })
  } else if (kpiData.thisMonth.avgEngagementRate < kpiData.goals.engagementRate) {
    alerts.push({
      id: `alert-engagement-warning-${Date.now()}`,
      type: 'warning',
      priority: 'medium',
      title: 'エンゲージメント率が目標を下回っています',
      message: `現在のエンゲージメント率は${kpiData.thisMonth.avgEngagementRate}%です`,
      action: 'エンゲージメント向上のための戦略を検討しましょう',
      actionUrl: '/tool/instagram/analysis',
      category: 'engagement',
      createdAt: now
    })
  }

  // 3. 保存率に関するアラート
  if (kpiData.thisMonth.avgSaveRate < kpiData.goals.saveRate * 0.5) {
    alerts.push({
      id: `alert-save-rate-${Date.now()}`,
      type: 'warning',
      priority: 'medium',
      title: '保存率が低めです',
      message: `現在の保存率は${kpiData.thisMonth.avgSaveRate}%で、目標の50%未満です`,
      action: '保存される価値のあるコンテンツを作成しましょう',
      actionUrl: '/tool/instagram/analysis',
      category: 'content',
      createdAt: now
    })
  }

  // 4. コメント率に関するアラート
  if (kpiData.thisMonth.avgCommentRate < kpiData.goals.commentRate * 0.5) {
    alerts.push({
      id: `alert-comment-rate-${Date.now()}`,
      type: 'info',
      priority: 'low',
      title: 'コメント誘発を強化しましょう',
      message: `現在のコメント率は${kpiData.thisMonth.avgCommentRate}%で、対話的なコンテンツが不足しています`,
      action: '質問や対話を促すコンテンツを増やしましょう',
      actionUrl: '/tool/instagram/analysis',
      category: 'content',
      createdAt: now
    })
  }

  // 5. 前月比での変化に関するアラート
  if (kpiData.lastMonth.totalPosts > 0) {
    const postChange = ((kpiData.thisMonth.totalPosts - kpiData.lastMonth.totalPosts) / kpiData.lastMonth.totalPosts) * 100
    if (postChange < -30) {
      alerts.push({
        id: `alert-post-decline-${Date.now()}`,
        type: 'warning',
        priority: 'high',
        title: '投稿数が前月比で大幅減少',
        message: `前月比で${Math.round(postChange)}%減少しています`,
        action: '投稿スケジュールの見直しが必要です',
        actionUrl: '/tool/instagram/schedule',
        category: 'posting',
        createdAt: now
      })
    }
  }

  // 6. データ不足のアラート
  if (kpiData.thisMonthData.length < 5) {
    alerts.push({
      id: `alert-data-insufficient-${Date.now()}`,
      type: 'info',
      priority: 'medium',
      title: '分析データが不足しています',
      message: `より正確な分析のため、5件以上の投稿データを蓄積しましょう`,
      action: '投稿データを継続的に入力してください',
      actionUrl: '/tool/instagram/analysis',
      category: 'performance',
      createdAt: now
    })
  }

  return alerts
}

// アクションを生成
function generateActions(kpiData: any, alerts: Alert[]): Action[] {
  const actions: Action[] = []
  const now = new Date().toISOString()

  // アラートに基づくアクション生成
  alerts.forEach(alert => {
    switch (alert.category) {
      case 'posting':
        if (alert.priority === 'high') {
          actions.push({
            id: `action-posting-${Date.now()}`,
            type: 'immediate',
            priority: 'high',
            title: '投稿スケジュールの緊急見直し',
            description: '投稿頻度を上げて目標達成を目指しましょう',
            actionUrl: '/tool/instagram/schedule',
            category: 'posting',
            estimatedTime: '30分',
            impact: 'high',
            createdAt: now
          })
        }
        break

      case 'engagement':
        actions.push({
          id: `action-engagement-${Date.now()}`,
          type: 'immediate',
          priority: alert.priority,
          title: 'エンゲージメント向上のための分析',
          description: '現在の投稿パフォーマンスを詳細に分析して改善点を特定しましょう',
          actionUrl: '/tool/instagram/analysis',
          category: 'analysis',
          estimatedTime: '15分',
          impact: 'high',
          createdAt: now
        })
        break

      case 'content':
        actions.push({
          id: `action-content-${Date.now()}`,
          type: 'scheduled',
          priority: alert.priority,
          title: 'コンテンツ戦略の見直し',
          description: '保存率やコメント率を向上させるコンテンツ戦略を検討しましょう',
          actionUrl: '/tool/instagram/plan',
          category: 'content',
          estimatedTime: '1時間',
          impact: 'medium',
          createdAt: now
        })
        break
    }
  })

  // データに基づく追加アクション
  if (kpiData.thisMonthData.length >= 5) {
    // 週次分析の提案
    actions.push({
      id: `action-weekly-analysis-${Date.now()}`,
      type: 'scheduled',
      priority: 'medium',
      title: '週次パフォーマンス分析',
      description: '今週の投稿パフォーマンスを分析して来週の戦略を立てましょう',
      actionUrl: '/tool/instagram/analysis',
      category: 'analysis',
      estimatedTime: '20分',
      impact: 'medium',
      createdAt: now
    })

    // コンテンツ多様性のチェック
    const postTypes = new Set(kpiData.thisMonthData.map((post: any) => post.postType))
    if (postTypes.size === 1) {
      actions.push({
        id: `action-content-diversity-${Date.now()}`,
        type: 'ongoing',
        priority: 'medium',
        title: 'コンテンツ多様性の向上',
        description: 'リールやストーリーなど、異なるタイプのコンテンツを試してみましょう',
        actionUrl: '/tool/instagram/plan',
        category: 'content',
        estimatedTime: '継続的',
        impact: 'medium',
        createdAt: now
      })
    }
  }

  // 成功パターンの分析提案
  if (kpiData.thisMonth.avgEngagementRate > kpiData.goals.engagementRate * 1.2) {
    actions.push({
      id: `action-success-analysis-${Date.now()}`,
      type: 'scheduled',
      priority: 'low',
      title: '成功パターンの分析',
      description: '高いエンゲージメントを獲得している投稿の共通点を分析しましょう',
      actionUrl: '/tool/instagram/analysis',
      category: 'optimization',
      estimatedTime: '30分',
      impact: 'high',
      createdAt: now
    })
  }

  return actions
}
