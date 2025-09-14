import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'

// 個別実行状況取得
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ executionId: string }> }
) {
  try {
    const authResult = await requireAdmin(request)
    if ('error' in authResult) {
      if (authResult.error === 'missing_token') {
        return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
      }
      if (authResult.error === 'forbidden') {
        return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
      }
      return NextResponse.json({ error: '認証エラー' }, { status: 401 })
    }

    const { executionId } = await ctx.params
    const executionDoc = await adminDb.collection('executions').doc(executionId).get()

    if (!executionDoc.exists) {
      return NextResponse.json(
        { error: '実行状況が見つかりません' },
        { status: 404 }
      )
    }

    const executionData = {
      id: executionDoc.id,
      ...executionDoc.data()
    }

    return NextResponse.json({
      success: true,
      execution: executionData
    })

  } catch (error) {
    console.error('実行状況取得エラー:', error)
    return NextResponse.json(
      { error: '実行状況の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 実行状況更新
export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ executionId: string }> }
) {
  try {
    const authResult = await requireAdmin(request)
    if ('error' in authResult) {
      if (authResult.error === 'missing_token') {
        return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
      }
      if (authResult.error === 'forbidden') {
        return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
      }
      return NextResponse.json({ error: '認証エラー' }, { status: 401 })
    }

    const { executionId } = await ctx.params
    const body = await request.json()
    const { activities, progress, notes, weeklyPlan, status } = body

    const updateData: any = {
      updatedAt: new Date()
    }

    if (activities !== undefined) {
      updateData.activities = {
        leadFollowUps: Number(activities.leadFollowUps) || 0,
        meetings: Number(activities.meetings) || 0,
        proposals: Number(activities.proposals) || 0,
        research: Number(activities.research) || 0,
        calls: Number(activities.calls) || 0,
        emails: Number(activities.emails) || 0
      }
    }
    if (progress !== undefined) updateData.progress = Number(progress)
    if (notes !== undefined) updateData.notes = notes
    if (weeklyPlan !== undefined) updateData.weeklyPlan = weeklyPlan
    if (status !== undefined) updateData.status = status

    await adminDb.collection('executions').doc(executionId).update(updateData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'execution_updated',
      details: {
        executionId,
        updatedBy: authResult.uid,
        changes: updateData
      },
      performedBy: authResult.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '実行状況が正常に更新されました'
    })

  } catch (error) {
    console.error('実行状況更新エラー:', error)
    return NextResponse.json(
      { error: '実行状況の更新に失敗しました' },
      { status: 500 }
    )
  }
}

// 実行状況削除
export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ executionId: string }> }
) {
  try {
    const authResult = await requireAdmin(request)
    if ('error' in authResult) {
      if (authResult.error === 'missing_token') {
        return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
      }
      if (authResult.error === 'forbidden') {
        return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
      }
      return NextResponse.json({ error: '認証エラー' }, { status: 401 })
    }

    const { executionId } = await ctx.params

    await adminDb.collection('executions').doc(executionId).delete()

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'execution_deleted',
      details: {
        executionId,
        deletedBy: authResult.uid
      },
      performedBy: authResult.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '実行状況が正常に削除されました'
    })

  } catch (error) {
    console.error('実行状況削除エラー:', error)
    return NextResponse.json(
      { error: '実行状況の削除に失敗しました' },
      { status: 500 }
    )
  }
}
