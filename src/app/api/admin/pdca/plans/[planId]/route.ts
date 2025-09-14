import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'

// 個別計画取得
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ planId: string }> }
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

    const { planId } = await ctx.params
    const planDoc = await adminDb.collection('plans').doc(planId).get()

    if (!planDoc.exists) {
      return NextResponse.json(
        { error: '計画が見つかりません' },
        { status: 404 }
      )
    }

    const planData = {
      id: planDoc.id,
      ...planDoc.data()
    }

    return NextResponse.json({
      success: true,
      plan: planData
    })

  } catch (error) {
    console.error('計画取得エラー:', error)
    return NextResponse.json(
      { error: '計画の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 計画更新
export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ planId: string }> }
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

    const { planId } = await ctx.params
    const body = await request.json()
    const { targets, strategies, actionItems, notes, status } = body

    const updateData: any = {
      updatedAt: new Date()
    }

    if (targets !== undefined) {
      updateData.targets = {
        revenue: Number(targets.revenue),
        leads: Number(targets.leads),
        deals: Number(targets.deals),
        conversionRate: Number(targets.conversionRate) || 0
      }
    }
    if (strategies !== undefined) updateData.strategies = strategies
    if (actionItems !== undefined) updateData.actionItems = actionItems
    if (notes !== undefined) updateData.notes = notes
    if (status !== undefined) updateData.status = status

    await adminDb.collection('plans').doc(planId).update(updateData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'sales_plan_updated',
      details: {
        planId,
        updatedBy: authResult.uid,
        changes: updateData
      },
      performedBy: authResult.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '営業計画が正常に更新されました'
    })

  } catch (error) {
    console.error('計画更新エラー:', error)
    return NextResponse.json(
      { error: '計画の更新に失敗しました' },
      { status: 500 }
    )
  }
}

// 計画削除
export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ planId: string }> }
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

    const { planId } = await ctx.params

    await adminDb.collection('plans').doc(planId).delete()

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'sales_plan_deleted',
      details: {
        planId,
        deletedBy: authResult.uid
      },
      performedBy: authResult.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '営業計画が正常に削除されました'
    })

  } catch (error) {
    console.error('計画削除エラー:', error)
    return NextResponse.json(
      { error: '計画の削除に失敗しました' },
      { status: 500 }
    )
  }
}
