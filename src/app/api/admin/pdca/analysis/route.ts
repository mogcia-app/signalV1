import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { handleAdminSimple } from '../../_kit/handle'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
// APIの結果を常に動的に
export const dynamic = 'force-dynamic'

// 計画 vs 実績の比較分析
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    const url = new URL(request.url)
    const pdcaCycleId = url.searchParams.get('pdcaCycleId') ?? undefined
    const salesPersonId = url.searchParams.get('salesPersonId') ?? undefined

    if (!pdcaCycleId) {
      throw new Error('PDCAサイクルIDが必要です')
    }

    // 計画データ取得
    const planSnapshot = await adminDb
      .collection('plans')
      .where('pdcaCycleId', '==', pdcaCycleId)
      .limit(1)
      .get()

    if (planSnapshot.empty) {
      throw new Error('計画データが見つかりません')
    }

    const plan = planSnapshot.docs[0].data()

    // 実行データ取得
    const executionSnapshot = await adminDb
      .collection('executions')
      .where('pdcaCycleId', '==', pdcaCycleId)
      .limit(1)
      .get()

    const execution = executionSnapshot.empty ? null : executionSnapshot.docs[0].data()

    // 評価データ取得
    const checkSnapshot = await adminDb
      .collection('checks')
      .where('pdcaCycleId', '==', pdcaCycleId)
      .limit(1)
      .get()

    const check = checkSnapshot.empty ? null : checkSnapshot.docs[0].data()

    // 比較分析データ作成
    const analysisData = {
      plan: {
        targets: plan.targets,
        strategies: plan.strategies,
        actionItems: plan.actionItems
      },
      execution: execution ? {
        activities: execution.activities,
        progress: execution.progress,
        weeklyPlan: execution.weeklyPlan
      } : null,
      check: check ? {
        actualResults: check.actualResults,
        planComparison: check.planComparison,
        kpiAnalysis: check.kpiAnalysis
      } : null,
      comparison: generateComparison(plan, execution, check)
    }

    return {
      success: true,
      analysis: analysisData
    }
  })
}

// 比較分析データ生成
function generateComparison(plan: any, execution: any, check: any) {
  if (!plan || !check) {
    return null
  }

  const targets = plan.targets || {}
  const actualResults = check.actualResults || {}

  return {
    revenue: {
      planned: targets.revenue || 0,
      actual: actualResults.revenue || 0,
      achievement: targets.revenue ? (actualResults.revenue / targets.revenue) * 100 : 0
    },
    leads: {
      planned: targets.leads || 0,
      actual: actualResults.leads || 0,
      achievement: targets.leads ? (actualResults.leads / targets.leads) * 100 : 0
    },
    deals: {
      planned: targets.deals || 0,
      actual: actualResults.deals || 0,
      achievement: targets.deals ? (actualResults.deals / targets.deals) * 100 : 0
    },
    conversionRate: {
      planned: targets.conversionRate || 0,
      actual: actualResults.conversionRate || 0,
      difference: (actualResults.conversionRate || 0) - (targets.conversionRate || 0)
    }
  }
}
