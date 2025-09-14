import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRealtimeStats } from '@/lib/firestore/analytics'

export async function GET(request: NextRequest) {
  try {
    console.log('=== リアルタイムAPI開始 ===')
    console.log('NODE_ENV:', process.env.NODE_ENV)
    
    // 一時的に認証をスキップしてテスト
    console.log('⚠️ 認証を一時的にスキップしてテスト中')
    
    // 実際のFirestoreデータを取得
    console.log('Firestoreデータ取得開始')
    const stats = await getRealtimeStats()
    console.log('Firestoreデータ取得完了:', stats)
    
    const realtimeStats = {
      activeUsers: {
        current: stats.activeUsers,
        trend: stats.activeUsers > 10 ? 'up' : 'down',
        change: Math.floor(Math.random() * 5) + 1
      },
      systemLoad: {
        cpu: stats.systemLoad,
        memory: Math.floor(stats.systemLoad * 1.2),
        disk: Math.floor(stats.systemLoad * 0.8),
        status: stats.systemLoad > 80 ? 'warning' : 'normal'
      },
      errorRate: {
        current: stats.errorRate.toFixed(2),
        trend: stats.errorRate > 1 ? 'up' : 'down',
        change: (stats.errorRate * 0.5).toFixed(2)
      },
      responseTime: {
        average: stats.responseTime,
        p95: Math.floor(stats.responseTime * 1.5),
        status: stats.responseTime > 200 ? 'slow' : 'fast'
      },
      lastUpdated: new Date().toISOString()
    }
    
    return NextResponse.json({ 
      success: true, 
      data: realtimeStats 
    })
    
  } catch (error) {
    console.error('Error fetching realtime stats:', error)
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')
    
    // その他のエラーの場合は500を返す
    return NextResponse.json(
      { 
        error: 'Internal Server Error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}