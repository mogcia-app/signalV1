import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [dashboard/performance] API呼び出し開始')
    
    // 一時的に認証をスキップしてテスト
    console.log('⚠️ [dashboard/performance] 認証を一時的にスキップしてテスト中')
    
    const performanceData = {
      responseTime: {
        average: Math.floor(Math.random() * 100) + 50,
        p95: Math.floor(Math.random() * 200) + 100,
        p99: Math.floor(Math.random() * 500) + 200,
        trend: 'stable'
      },
      throughput: {
        requestsPerSecond: Math.floor(Math.random() * 1000) + 500,
        peakRequests: Math.floor(Math.random() * 2000) + 1000,
        trend: 'increasing'
      },
      errorRate: {
        current: (Math.random() * 2).toFixed(2),
        average: (Math.random() * 1.5).toFixed(2),
        trend: 'decreasing'
      },
      uptime: {
        current: 99.9,
        last30Days: 99.8,
        trend: 'stable'
      },
      lastUpdated: new Date().toISOString()
    }
    
    return NextResponse.json({
      success: true,
      data: performanceData
    })
  } catch (error) {
    console.error('Error fetching performance data:', error)
    return NextResponse.json({ error: 'パフォーマンスデータの取得に失敗しました' }, { status: 500 })
  }
}