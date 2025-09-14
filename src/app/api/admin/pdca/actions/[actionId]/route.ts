import { NextRequest } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminDb } from '@/lib/firebase/admin'
import { handleAdminRequest, ValidationError } from '@/lib/errors'

// 個別改善提案取得
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ actionId: string }> }
) {
  return handleAdminRequest(request, async (user) => {
    const { actionId } = await ctx.params
    const actionDoc = await adminDb.collection('actions').doc(actionId).get()

    if (!actionDoc.exists) {
      throw new ValidationError('改善提案が見つかりません', 404)
    }

    const actionData = {
      id: actionDoc.id,
      ...actionDoc.data()
    }

    return {
      success: true,
      action: actionData
    }
  })
}

// 改善提案更新
export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ actionId: string }> }
) {
  return handleAdminRequest(request, async (user) => {
    const { actionId } = await ctx.params
    const body = await request.json()
    const { 
      title, 
      description, 
      category, 
      priority, 
      impact, 
      effort, 
      dueDate, 
      assignedTo, 
      actionItems, 
      expectedOutcome, 
      status, 
      progress, 
      actualOutcome 
    } = body

    const updateData: any = {
      updatedAt: new Date()
    }

    if (title !== undefined) updateData.title = title
    if (description !== undefined) updateData.description = description
    if (category !== undefined) updateData.category = category
    if (priority !== undefined) updateData.priority = priority
    if (impact !== undefined) updateData.impact = impact
    if (effort !== undefined) updateData.effort = effort
    if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null
    if (assignedTo !== undefined) updateData.assignedTo = assignedTo
    if (actionItems !== undefined) updateData.actionItems = actionItems
    if (expectedOutcome !== undefined) updateData.expectedOutcome = expectedOutcome
    if (status !== undefined) updateData.status = status
    if (progress !== undefined) updateData.progress = Number(progress)
    if (actualOutcome !== undefined) updateData.actualOutcome = actualOutcome

    // 完了時の処理
    if (status === 'completed' && !updateData.completedAt) {
      updateData.completedAt = new Date()
    }

    await adminDb.collection('actions').doc(actionId).update(updateData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'improvement_action_updated',
      details: {
        actionId,
        updatedBy: user.uid,
        changes: updateData
      },
      performedBy: user.uid,
      timestamp: new Date()
    })

    return {
      success: true,
      message: '改善提案が正常に更新されました'
    }
  })
}

// 改善提案削除
export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ actionId: string }> }
) {
  return handleAdminRequest(request, async (user) => {
    const { actionId } = await ctx.params

    await adminDb.collection('actions').doc(actionId).delete()

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'improvement_action_deleted',
      details: {
        actionId,
        deletedBy: user.uid
      },
      performedBy: user.uid,
      timestamp: new Date()
    })

    return {
      success: true,
      message: '改善提案が正常に削除されました'
    }
  })
}
