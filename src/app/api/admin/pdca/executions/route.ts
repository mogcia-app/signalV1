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

// 実行状況一覧取得
export async function GET(request: NextRequest) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)

    const url = new URL(request.url)
    const pdcaCycleId = url.searchParams.get('pdcaCycleId') ?? undefined
    const salesPersonId = url.searchParams.get('salesPersonId') ?? undefined
    const status = url.searchParams.get('status') ?? undefined

    // ここがポイント：最初から Query 型を明示
    let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> =
      adminDb.collection('executions')

    if (pdcaCycleId) {
      query = query.where('pdcaCycleId', '==', pdcaCycleId)
    }
    if (salesPersonId) {
      query = query.where('salesPersonId', '==', salesPersonId)
    }
    if (status) {
      query = query.where('status', '==', status)
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get()
    const executions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return NextResponse.json({ executions }, { status: 200 })

  } catch (e) {
    console.error('[GET /admin/pdca/executions] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}

// 実行状況作成
export async function POST(request: NextRequest) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const body = await request.json()
    const { 
      pdcaCycleId, 
      salesPersonId, 
      activities, 
      progress, 
      notes,
      weeklyPlan 
    } = body

    if (!pdcaCycleId || !salesPersonId) {
      return NextResponse.json(
        { error: '必要なデータが不足しています' },
        { status: 400 }
      )
    }

    const executionData = {
      pdcaCycleId,
      salesPersonId,
      activities: {
        leadFollowUps: Number(activities?.leadFollowUps) || 0,
        meetings: Number(activities?.meetings) || 0,
        proposals: Number(activities?.proposals) || 0,
        research: Number(activities?.research) || 0,
        calls: Number(activities?.calls) || 0,
        emails: Number(activities?.emails) || 0
      },
      progress: Number(progress) || 0,
      notes: notes || '',
      weeklyPlan: weeklyPlan || {
        monday: '',
        tuesday: '',
        wednesday: '',
        thursday: '',
        friday: '',
        saturday: '',
        sunday: ''
      },
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const docRef = await adminDb.collection('executions').add(executionData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'execution_created',
      details: {
        executionId: docRef.id,
        pdcaCycleId,
        salesPersonId,
        createdBy: uid
      },
      performedBy: uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '実行状況が正常に作成されました',
      executionId: docRef.id
    })

  } catch (e) {
    console.error('[POST /admin/pdca/executions] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}
