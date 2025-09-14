import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { DashboardData } from '@/app/admin/dashboard/types/dashboard'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 統計データを取得
async function getStatsData() {
  try {
    const usersSnapshot = await adminDb.collection('users').get()
    const totalUsers = usersSnapshot.size

    const teamsSnapshot = await adminDb.collection('teams').get()
    const totalTeams = teamsSnapshot.size

    // 今月の新規ユーザー数
    const thisMonth = new Date()
    thisMonth.setDate(1)
    thisMonth.setHours(0, 0, 0, 0)
    
    const newUsersThisMonth = usersSnapshot.docs.filter(doc => {
      const userData = doc.data()
      const createdAt = userData.createdAt?.toDate()
      return createdAt && createdAt >= thisMonth
    }).length

    // 今月の新規チーム数
    const newTeamsThisMonth = teamsSnapshot.docs.filter(doc => {
      const teamData = doc.data()
      const createdAt = teamData.createdAt?.toDate()
      return createdAt && createdAt >= thisMonth
    }).length

    // アクティブユーザー数（過去7日間でログインしたユーザー）
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    
    const activeUsers = usersSnapshot.docs.filter(doc => {
      const userData = doc.data()
      const lastLoginAt = userData.lastLoginAt?.toDate()
      return lastLoginAt && lastLoginAt >= sevenDaysAgo
    }).length

    return {
      totalUsers,
      totalTeams,
      newUsersThisMonth,
      newTeamsThisMonth,
      activeUsers,
      toolActivity: Math.floor(Math.random() * 1000) + 500, // モックデータ
      adminActivity: Math.floor(Math.random() * 100) + 50, // モックデータ
    }
  } catch (error) {
    console.error('Error fetching stats data:', error)
    return null
  }
}

// リアルタイム統計を取得
async function getRealtimeData() {
  try {
    return {
      activeUsers: {
        current: Math.floor(Math.random() * 50) + 10,
        trend: Math.random() > 0.5 ? 'up' : 'down',
        change: Math.floor(Math.random() * 10) + 1,
      },
      systemLoad: {
        cpu: Math.floor(Math.random() * 80) + 10,
        memory: Math.floor(Math.random() * 70) + 20,
        disk: Math.floor(Math.random() * 60) + 15,
        status: 'normal' as const,
      },
      errorRate: {
        current: (Math.random() * 2).toFixed(2),
        trend: Math.random() > 0.5 ? 'up' : 'down',
        change: (Math.random() * 1).toFixed(2),
      },
      responseTime: {
        average: Math.floor(Math.random() * 200) + 100,
        p95: Math.floor(Math.random() * 500) + 200,
        status: 'normal' as const,
      },
      lastUpdated: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching realtime data:', error)
    return null
  }
}

// チャートデータを取得
async function getChartsData() {
  try {
    // 過去6ヶ月のユーザー成長データ
    const userGrowth = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      userGrowth.push({
        month: date.toLocaleDateString('ja-JP', { year: 'numeric', month: 'short' }),
        users: Math.floor(Math.random() * 100) + 50,
        teams: Math.floor(Math.random() * 20) + 10,
      })
    }

    // 過去7日間のアクティビティデータ
    const activity = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      const toolActivity = Math.floor(Math.random() * 200) + 100
      const adminActivity = Math.floor(Math.random() * 50) + 20
      activity.push({
        date: date.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' }),
        toolActivity,
        adminActivity,
        totalActivity: toolActivity + adminActivity,
      })
    }

    return {
      userGrowth,
      activity,
      usage: {
        database: Math.floor(Math.random() * 30) + 40,
        storage: Math.floor(Math.random() * 20) + 30,
        bandwidth: Math.floor(Math.random() * 15) + 25,
        cache: Math.floor(Math.random() * 10) + 60,
      },
      performance: activity.map(item => ({
        date: item.date,
        responseTime: Math.floor(Math.random() * 100) + 150,
        uptime: 99.5 + Math.random() * 0.5,
        errors: Math.floor(Math.random() * 5),
      })),
      lastUpdated: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching charts data:', error)
    return null
  }
}

// アラートデータを取得
async function getAlertsData() {
  try {
    return {
      systemAlerts: [
        {
          id: '1',
          type: 'warning' as const,
          title: 'メモリ使用率が高い',
          message: 'システムメモリの使用率が80%を超えています',
          timestamp: new Date().toISOString(),
          severity: 'medium' as const,
          status: 'active' as const,
        },
        {
          id: '2',
          type: 'info' as const,
          title: '定期メンテナンス予定',
          message: '明日の午前2時から定期メンテナンスを実施します',
          timestamp: new Date().toISOString(),
          severity: 'low' as const,
          status: 'active' as const,
        },
      ],
      pendingTasks: [
        {
          id: '1',
          title: 'ユーザーデータのバックアップ',
          description: '月次バックアップの実行',
          priority: 'high' as const,
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          assignee: 'システム管理者',
          status: 'pending' as const,
        },
      ],
      maintenanceSchedule: [
        {
          id: '1',
          title: 'データベース最適化',
          description: 'インデックスの再構築とクエリ最適化',
          scheduledDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          duration: 120,
          type: 'scheduled' as const,
          status: 'upcoming' as const,
        },
      ],
      urgentNotifications: [],
      lastUpdated: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching alerts data:', error)
    return null
  }
}

// ヘルスデータを取得
async function getHealthData() {
  try {
    return {
      database: {
        status: 'healthy' as const,
        connectionCount: Math.floor(Math.random() * 20) + 5,
        responseTime: Math.floor(Math.random() * 50) + 10,
        uptime: 99.9,
        size: {
          used: Math.floor(Math.random() * 50) + 100,
          total: 200,
          percentage: Math.floor(Math.random() * 30) + 50,
        },
      },
      api: {
        status: 'healthy' as const,
        averageResponseTime: Math.floor(Math.random() * 100) + 50,
        p95ResponseTime: Math.floor(Math.random() * 200) + 100,
        successRate: 99.5 + Math.random() * 0.5,
        requestsPerMinute: Math.floor(Math.random() * 1000) + 500,
      },
      storage: {
        status: 'healthy' as const,
        total: {
          size: 1000,
          used: Math.floor(Math.random() * 300) + 200,
          percentage: Math.floor(Math.random() * 20) + 30,
        },
        breakdown: {
          database: Math.floor(Math.random() * 100) + 50,
          logs: Math.floor(Math.random() * 50) + 20,
          backups: Math.floor(Math.random() * 200) + 100,
        },
      },
      system: {
        cpu: {
          usage: Math.floor(Math.random() * 40) + 20,
          cores: 8,
          temperature: Math.floor(Math.random() * 20) + 40,
        },
        memory: {
          usage: Math.floor(Math.random() * 30) + 40,
          total: 32,
          used: Math.floor(Math.random() * 10) + 12,
          swap: {
            usage: Math.floor(Math.random() * 10) + 5,
          },
        },
        disk: {
          usage: Math.floor(Math.random() * 20) + 30,
          total: 500,
          used: Math.floor(Math.random() * 100) + 150,
        },
      },
      network: {
        status: 'healthy' as const,
        bandwidth: {
          incoming: Math.floor(Math.random() * 100) + 50,
          outgoing: Math.floor(Math.random() * 80) + 30,
        },
        latency: {
          average: Math.floor(Math.random() * 20) + 10,
        },
        connections: {
          active: Math.floor(Math.random() * 100) + 50,
        },
        errors: {
          dropped: Math.floor(Math.random() * 5),
          retransmitted: Math.floor(Math.random() * 3),
          checksum: Math.floor(Math.random() * 2),
        },
      },
      lastUpdated: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching health data:', error)
    return null
  }
}

// イベントデータを取得
async function getEventsData() {
  try {
    return {
      summary: {
        totalEvents: Math.floor(Math.random() * 100) + 50,
        criticalEvents: Math.floor(Math.random() * 5),
        highEvents: Math.floor(Math.random() * 10) + 5,
        unresolvedEvents: Math.floor(Math.random() * 8) + 2,
      },
      systemErrors: [
        {
          id: '1',
          type: 'Database Connection Error',
          message: 'データベース接続が一時的に失敗しました',
          timestamp: new Date().toISOString(),
          severity: 'high' as const,
          resolved: false,
        },
      ],
      securityEvents: [
        {
          id: '1',
          type: 'Failed Login Attempt',
          description: '不正なログイン試行が検出されました',
          timestamp: new Date().toISOString(),
          severity: 'medium' as const,
        },
      ],
      configChanges: [
        {
          id: '1',
          type: 'User Role Update',
          description: 'ユーザーの権限が更新されました',
          timestamp: new Date().toISOString(),
          changedBy: 'admin@example.com',
        },
      ],
      maintenanceEvents: [
        {
          id: '1',
          type: 'Scheduled Maintenance',
          description: '定期メンテナンスが完了しました',
          timestamp: new Date().toISOString(),
          duration: 60,
        },
      ],
      lastUpdated: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching events data:', error)
    return null
  }
}

// パフォーマンスデータを取得
async function getPerformanceData() {
  try {
    return {
      summary: {
        overallScore: Math.floor(Math.random() * 20) + 80,
        bottlenecks: ['メモリ使用率', 'データベースクエリ'],
        recommendations: ['キャッシュの最適化', 'インデックスの追加'],
      },
      pageLoadTimes: {
        average: Math.floor(Math.random() * 200) + 300,
        p95: Math.floor(Math.random() * 500) + 600,
        trend: 'stable' as const,
        pages: [
          {
            name: 'ダッシュボード',
            loadTime: Math.floor(Math.random() * 100) + 200,
            bounceRate: Math.random() * 10 + 5,
          },
          {
            name: 'ユーザー管理',
            loadTime: Math.floor(Math.random() * 150) + 250,
            bounceRate: Math.random() * 15 + 8,
          },
        ],
      },
      memoryUsage: {
        percentage: Math.floor(Math.random() * 30) + 50,
        current: Math.floor(Math.random() * 5) + 8,
        total: 16,
        trend: 'stable' as const,
        breakdown: {
          heap: Math.floor(Math.random() * 3) + 4,
          stack: Math.floor(Math.random() * 2) + 1,
          cache: Math.floor(Math.random() * 2) + 2,
          buffers: Math.floor(Math.random() * 1) + 1,
        },
        garbageCollection: {
          efficiency: Math.floor(Math.random() * 20) + 80,
          averagePause: Math.floor(Math.random() * 10) + 5,
        },
      },
      cpuUsage: {
        current: Math.floor(Math.random() * 30) + 20,
        cores: 8,
        peak: Math.floor(Math.random() * 20) + 70,
        average: Math.floor(Math.random() * 15) + 30,
        temperature: Math.floor(Math.random() * 10) + 45,
        frequency: Math.floor(Math.random() * 1000) + 2000,
        processes: [
          {
            name: 'Node.js',
            cpu: Math.floor(Math.random() * 20) + 10,
            memory: Math.floor(Math.random() * 2) + 1,
          },
          {
            name: 'Database',
            cpu: Math.floor(Math.random() * 15) + 5,
            memory: Math.floor(Math.random() * 3) + 2,
          },
        ],
      },
      databasePerformance: {
        connections: {
          active: Math.floor(Math.random() * 10) + 5,
          max: 50,
        },
        queryTimes: {
          average: Math.floor(Math.random() * 50) + 20,
          p95: Math.floor(Math.random() * 100) + 50,
          slowQueries: Math.floor(Math.random() * 5),
        },
        cache: {
          hitRate: Math.floor(Math.random() * 20) + 80,
        },
        locks: {
          deadlocks: Math.floor(Math.random() * 3),
        },
      },
      lastUpdated: new Date().toISOString(),
    }
  } catch (error) {
    console.error('Error fetching performance data:', error)
    return null
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log('🚀 [BFF] ダッシュボードデータ取得開始')

    // 認証チェック（開発環境ではスキップ）
    if (process.env.NODE_ENV !== 'development') {
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }
    }

    // 並列でデータを取得
    const [stats, realtime, charts, alerts, health, events, performance] = await Promise.allSettled([
      getStatsData(),
      getRealtimeData(),
      getChartsData(),
      getAlertsData(),
      getHealthData(),
      getEventsData(),
      getPerformanceData(),
    ])

    const dashboardData: DashboardData = {
      stats: stats.status === 'fulfilled' ? stats.value : null,
      realtime: realtime.status === 'fulfilled' ? realtime.value : null,
      charts: charts.status === 'fulfilled' ? charts.value : null,
      alerts: alerts.status === 'fulfilled' ? alerts.value : null,
      health: health.status === 'fulfilled' ? health.value : null,
      events: events.status === 'fulfilled' ? events.value : null,
      performance: performance.status === 'fulfilled' ? performance.value : null,
    }

    console.log('✅ [BFF] ダッシュボードデータ取得成功')

    return NextResponse.json({
      success: true,
      data: dashboardData,
    })
  } catch (error) {
    console.error('❌ [BFF] ダッシュボードデータ取得エラー:', error)
    return NextResponse.json({
      success: false,
      error: 'ダッシュボードデータの取得に失敗しました',
    }, { status: 500 })
  }
}
