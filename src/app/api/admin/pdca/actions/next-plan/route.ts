import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'

// 次期計画への改善提案反映
export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAdmin(request)
    if (authResult.error) {
      if (authResult.error === 'missing_token') {
        return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
      }
      if (authResult.error === 'forbidden') {
        return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
      }
      return NextResponse.json({ error: '認証エラー' }, { status: 401 })
    }

    const body = await request.json()
    const { 
      currentCycleId, 
      nextCycleId, 
      selectedActionIds,
      reflectionNotes 
    } = body

    if (!currentCycleId || !nextCycleId || !selectedActionIds || selectedActionIds.length === 0) {
      return NextResponse.json(
        { error: '必要なデータが不足しています' },
        { status: 400 }
      )
    }

    // 選択された改善提案を取得
    const actionsSnapshot = await adminDb
      .collection('actions')
      .where('id', 'in', selectedActionIds)
      .get()

    if (actionsSnapshot.empty) {
      return NextResponse.json(
        { error: '選択された改善提案が見つかりません' },
        { status: 404 }
      )
    }

    const actions = actionsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    // 次期計画を作成
    const nextPlanData = {
      pdcaCycleId: nextCycleId,
      salesPersonId: authResult.uid,
      targets: {
        revenue: 0,
        leads: 0,
        deals: 0,
        conversionRate: 0
      },
      strategies: [],
      actionItems: [],
      notes: '',
      status: 'draft',
      reflectionFromPreviousCycle: {
        cycleId: currentCycleId,
        actionIds: selectedActionIds,
        notes: reflectionNotes || '',
        reflectedAt: new Date()
      },
      createdAt: new Date(),
      updatedAt: new Date()
    }

    // 改善提案から次期計画の戦略とアクションアイテムを生成
    const strategies: string[] = []
    const actionItems: string[] = []

    actions.forEach(action => {
      if (action.expectedOutcome) {
        strategies.push(`改善提案「${action.title}」: ${action.expectedOutcome}`)
      }
      
      if (action.actionItems && action.actionItems.length > 0) {
        action.actionItems.forEach((item: string) => {
          actionItems.push(`${action.title} - ${item}`)
        })
      }
    })

    nextPlanData.strategies = strategies
    nextPlanData.actionItems = actionItems

    const planRef = await adminDb.collection('plans').add(nextPlanData)

    // 改善提案のステータスを「次期計画反映済み」に更新
    const batch = adminDb.batch()
    actions.forEach(action => {
      const actionRef = adminDb.collection('actions').doc(action.id)
      batch.update(actionRef, {
        status: 'reflected_in_next_plan',
        nextPlanId: planRef.id,
        updatedAt: new Date()
      })
    })

    await batch.commit()

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'improvement_actions_reflected_in_next_plan',
      details: {
        currentCycleId,
        nextCycleId,
        nextPlanId: planRef.id,
        actionIds: selectedActionIds,
        reflectedBy: authResult.uid
      },
      performedBy: authResult.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '改善提案が次期計画に正常に反映されました',
      nextPlanId: planRef.id
    })

  } catch (error) {
    console.error('次期計画反映エラー:', error)
    return NextResponse.json(
      { error: '次期計画への反映に失敗しました' },
      { status: 500 }
    )
  }
}
