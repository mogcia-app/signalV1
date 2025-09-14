import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase-admin'
import { auditLogger } from '../../../../../packages/firestore/audit'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
// APIの結果を常に動的に
export const dynamic = 'force-dynamic'

// 監査ログ一覧取得
export async function GET(request: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('[audit-logs] 開発環境: 認証をスキップします')
    } else {
      // 認証チェック
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }

      const idToken = authHeader.split('Bearer ')[1]
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (!decodedToken.role || decodedToken.role !== 'admin') {
          return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
        }
      } catch (error) {
        console.error('Token verification failed:', error)
        return NextResponse.json({ error: '認証に失敗しました' }, { status: 401 })
      }
    }

    const url = new URL(request.url)
    
    // クエリパラメータの取得
    const action = url.searchParams.get('action') || undefined
    const performedBy = url.searchParams.get('performedBy') || undefined
    const resourceType = url.searchParams.get('resourceType') || undefined
    const resourceId = url.searchParams.get('resourceId') || undefined
    const severity = url.searchParams.get('severity') || undefined
    const source = url.searchParams.get('source') || undefined
    const startDate = url.searchParams.get('startDate') ? new Date(url.searchParams.get('startDate')!) : undefined
    const endDate = url.searchParams.get('endDate') ? new Date(url.searchParams.get('endDate')!) : undefined
    const page = parseInt(url.searchParams.get('page') || '1')
    const limit = parseInt(url.searchParams.get('limit') || '50')

    // オフセットの計算
    const offset = (page - 1) * limit

    try {
      // 監査ログの検索
      const logs = await auditLogger.query({
        action,
        performedBy,
        resourceType,
        resourceId,
        startDate,
        endDate,
        severity: severity as 'low' | 'medium' | 'high' | 'critical' | undefined,
        source,
        limit: limit + 1, // 次のページがあるかチェックするため+1
        offset,
      })

      // 次のページがあるかチェック
      const hasNextPage = logs.length > limit
      const actualLogs = hasNextPage ? logs.slice(0, limit) : logs
      const totalPages = Math.ceil((offset + actualLogs.length) / limit)

      return NextResponse.json({
        logs: actualLogs,
        pagination: {
          currentPage: page,
          totalPages,
          hasNextPage,
          hasPreviousPage: page > 1,
          totalItems: offset + actualLogs.length,
        },
        filters: {
          action,
          performedBy,
          resourceType,
          resourceId,
          severity,
          source,
          startDate: startDate?.toISOString(),
          endDate: endDate?.toISOString(),
        },
      })
    } catch (error) {
      console.error('Error fetching audit logs:', error)
      return NextResponse.json({ error: '監査ログの取得に失敗しました' }, { status: 500 })
    }
  } catch (error) {
    console.error('Audit logs API error:', error)
    return NextResponse.json({ error: 'サーバーエラーが発生しました' }, { status: 500 })
  }
}

