import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
// APIの結果を常に動的に
export const dynamic = 'force-dynamic'

type AuthError = 'missing_token' | 'forbidden' | 'invalid'

function authErrorResponse(err: AuthError) {
  if (err === 'missing_token') {
    return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
  }
  if (err === 'forbidden') {
    return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
  }
  return NextResponse.json({ error: '認証エラー' }, { status: 401 })
}

// PDCAサイクル一覧取得
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)

    const url = new URL(request.url)
    const salesPersonId = url.searchParams.get('salesPersonId') ?? undefined
    const status = url.searchParams.get('status') ?? undefined
    const period = url.searchParams.get('period') ?? undefined

    // ここがポイント：最初から Query 型を明示
    let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> =
      adminDb.collection('pdca-cycles')

    if (salesPersonId) {
      query = query.where('salesPersonId', '==', salesPersonId)
    }
    if (status) {
      query = query.where('status', '==', status)
    }
    if (period) {
      query = query.where('period', '==', period)
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get()
    const cycles = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return NextResponse.json({ cycles }, { status: 200 })

  } catch (e) {
    console.error('[GET /admin/pdca] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}

// PDCAサイクル作成
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const body = await request.json()
    const { name, description, period, startDate, endDate, salesPersonId } = body

    if (!name || !period || !startDate || !endDate || !salesPersonId) {
      return NextResponse.json(
        { error: '必要なデータが不足しています' },
        { status: 400 }
      )
    }

    const cycleData = {
      name,
      description: description || '',
      period,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      salesPersonId,
      status: 'planning',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const docRef = await adminDb.collection('pdca-cycles').add(cycleData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'pdca_cycle_created',
      details: {
        cycleId: docRef.id,
        cycleName: name,
        createdBy: uid
      },
      performedBy: uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'PDCAサイクルが正常に作成されました',
      cycleId: docRef.id
    }, { status: 201 })

  } catch (e) {
    console.error('[POST /admin/pdca] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}
