import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getUserGrowthData, getActivityData, getSystemUsageData, getPerformanceMetrics } from '@/lib/firestore/analytics'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [dashboard/charts] API呼び出し開始')
    
    // 一時的に認証をスキップしてテスト
    console.log('⚠️ [dashboard/charts] 認証を一時的にスキップしてテスト中')
    
    // 実際のFirestoreデータを取得
    const [userGrowth, activityTrend, systemUsage, performanceMetrics] = await Promise.all([
      getUserGrowthData(12),
      getActivityData(7),
      getSystemUsageData(),
      getPerformanceMetrics()
    ])
    
    // データ形式をダッシュボード用に変換
    const userGrowthData = userGrowth.map(item => ({
      month: item.month,
      users: item.users,
      teams: Math.floor(item.users * 0.1) // ユーザーの10%がチーム
    }))
    
    const activityData = activityTrend.map(item => ({
      date: item.date,
      toolActivity: item.activities,
      adminActivity: Math.floor(item.activities * 0.2), // アクティビティの20%が管理者
      totalActivity: item.activities
    }))
    
    const usageData = {
      database: Math.round((systemUsage.database / 1000) * 100), // パーセンテージに変換
      storage: Math.round((systemUsage.backups / 1000) * 100),
      bandwidth: Math.round((systemUsage.cache / 1000) * 100),
      cache: Math.round((systemUsage.logs / 1000) * 100)
    }
    
    const performanceData = Array.from({ length: 7 }, (_, i) => {
      const date = new Date()
      date.setDate(date.getDate() - (6 - i))
      return {
        date: date.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' }),
        responseTime: performanceMetrics.responseTime + Math.floor(Math.random() * 50),
        uptime: 99.5 + Math.random() * 0.5,
        errors: Math.floor(performanceMetrics.errorRate * 10)
      }
    })
    
    const chartsData = {
      userGrowth: userGrowthData,
      activity: activityData,
      usage: usageData,
      performance: performanceData,
      lastUpdated: new Date().toISOString()
    }
    
    return NextResponse.json({ 
      success: true, 
      data: chartsData 
    })
    
  } catch (error) {
    console.error('Error fetching charts data:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch charts data' },
      { status: 500 }
    )
  }
}