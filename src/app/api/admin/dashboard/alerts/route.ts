import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [dashboard/alerts] API呼び出し開始')
    
    // 一時的に認証をスキップしてテスト
    console.log('⚠️ [dashboard/alerts] 認証を一時的にスキップしてテスト中')
    
    const alertsData = {
      critical: [
        {
          id: '1',
          type: 'system_error',
          title: 'データベース接続エラー',
          message: 'データベースへの接続に失敗しました',
          timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          severity: 'critical',
          status: 'active'
        }
      ],
      warning: [
        {
          id: '2',
          type: 'performance_warning',
          title: 'レスポンス時間が長い',
          message: 'APIのレスポンス時間が通常より長くなっています',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
          severity: 'warning',
          status: 'active'
        }
      ],
      info: [
        {
          id: '3',
          type: 'maintenance',
          title: '定期メンテナンス予定',
          message: '明日の午前2時から定期メンテナンスを実施します',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 4).toISOString(),
          severity: 'info',
          status: 'scheduled'
        }
      ],
      lastUpdated: new Date().toISOString()
    }
    
    return NextResponse.json({
      success: true,
      data: alertsData
    })
  } catch (error) {
    console.error('Error fetching alerts data:', error)
    return NextResponse.json({ error: 'アラートデータの取得に失敗しました' }, { status: 500 })
  }
}