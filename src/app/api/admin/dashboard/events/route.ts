import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 [dashboard/events] API呼び出し開始')
    
    // 一時的に認証をスキップしてテスト
    console.log('⚠️ [dashboard/events] 認証を一時的にスキップしてテスト中')
    
    const eventsData = {
      upcoming: [
        {
          id: '1',
          title: '定期メンテナンス',
          description: 'システムの定期メンテナンスを実施します',
          scheduledDate: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
          duration: 120,
          type: 'scheduled',
          status: 'upcoming'
        },
        {
          id: '2',
          title: 'データベース最適化',
          description: 'データベースの最適化処理を実行します',
          scheduledDate: new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString(),
          duration: 60,
          type: 'optimization',
          status: 'upcoming'
        }
      ],
      urgentNotifications: [
        {
          id: '1',
          type: 'critical',
          title: 'システムエラー',
          message: 'データベース接続に問題が発生しています',
          timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          actionRequired: true
        },
        {
          id: '2',
          type: 'warning',
          title: 'パフォーマンス警告',
          message: 'レスポンス時間が通常より長くなっています',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
          actionRequired: false
        }
      ],
      lastUpdated: new Date().toISOString()
    }
    
    return NextResponse.json({
      success: true,
      data: eventsData
    })
  } catch (error) {
    console.error('Error fetching events data:', error)
    return NextResponse.json({ error: 'イベントデータの取得に失敗しました' }, { status: 500 })
  }
}