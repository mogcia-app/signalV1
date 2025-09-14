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

// 個別PDCAサイクル取得
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ cycleId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)

    const { cycleId } = await ctx.params
    // ... existing code ...
    const cycleDoc = await adminDb.collection('pdca-cycles').doc(cycleId).get()

    if (!cycleDoc.exists) {
      return NextResponse.json(
        { error: 'PDCAサイクルが見つかりません' },
        { status: 404 }
      )
    }

    const cycleData = {
      id: cycleDoc.id,
      ...cycleDoc.data()
    }

    // 関連データも取得
    const [planSnapshot, executionSnapshot, checkSnapshot, actionSnapshot] = await Promise.all([
      adminDb.collection('plans').where('pdcaCycleId', '==', cycleId).get(),
      adminDb.collection('executions').where('pdcaCycleId', '==', cycleId).get(),
      adminDb.collection('checks').where('pdcaCycleId', '==', cycleId).get(),
      adminDb.collection('actions').where('pdcaCycleId', '==', cycleId).get()
    ])

    const plan = planSnapshot.docs[0] ? {
      id: planSnapshot.docs[0].id,
      ...planSnapshot.docs[0].data()
    } : null

    const execution = executionSnapshot.docs[0] ? {
      id: executionSnapshot.docs[0].id,
      ...executionSnapshot.docs[0].data()
    } : null

    const check = checkSnapshot.docs[0] ? {
      id: checkSnapshot.docs[0].id,
      ...checkSnapshot.docs[0].data()
    } : null

    const action = actionSnapshot.docs[0] ? {
      id: actionSnapshot.docs[0].id,
      ...actionSnapshot.docs[0].data()
    } : null

    return NextResponse.json({
      success: true,
      cycle: {
        ...cycleData,
        plan,
        execution,
        check,
        action
      }
    })

  } catch (e) {
    console.error('[GET /admin/pdca/[cycleId]] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}

// PDCAサイクル更新
export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ cycleId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)

    const { cycleId } = await ctx.params
    const body = await request.json()
    const { name, description, period, startDate, endDate, status } = body

    const updateData: any = {
      updatedAt: new Date()
    }

    if (name !== undefined) updateData.name = name
    if (description !== undefined) updateData.description = description
    if (period !== undefined) updateData.period = period
    if (startDate !== undefined) updateData.startDate = new Date(startDate)
    if (endDate !== undefined) updateData.endDate = new Date(endDate)
    if (status !== undefined) updateData.status = status

    await adminDb.collection('pdca-cycles').doc(cycleId).update(updateData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'pdca_cycle_updated',
      details: {
        cycleId,
        updatedBy: auth.uid,
        changes: updateData
      },
      performedBy: auth.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'PDCAサイクルが正常に更新されました'
    })

  } catch (e) {
    console.error('[PUT /admin/pdca/[cycleId]] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}

// PDCAサイクル削除
export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ cycleId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)

    const { cycleId } = await ctx.params

    // 関連データも削除
    const batch = adminDb.batch()

    // 計画データ削除
    const plansSnapshot = await adminDb.collection('plans').where('pdcaCycleId', '==', cycleId).get()
    plansSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
    })

    // 実行データ削除
    const executionsSnapshot = await adminDb.collection('executions').where('pdcaCycleId', '==', cycleId).get()
    executionsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
    })

    // 評価データ削除
    const checksSnapshot = await adminDb.collection('checks').where('pdcaCycleId', '==', cycleId).get()
    checksSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
    })

    // 改善提案データ削除
    const actionsSnapshot = await adminDb.collection('actions').where('pdcaCycleId', '==', cycleId).get()
    actionsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
    })

    // サイクル自体を削除
    batch.delete(adminDb.collection('pdca-cycles').doc(cycleId))

    await batch.commit()

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'pdca_cycle_deleted',
      details: {
        cycleId,
        deletedBy: auth.uid
      },
      performedBy: auth.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'PDCAサイクルが正常に削除されました'
    })

  } catch (e) {
    console.error('[DELETE /admin/pdca/[cycleId]] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}
