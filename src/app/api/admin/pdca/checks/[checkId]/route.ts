import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'

// 個別評価データ取得
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ checkId: string }> }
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

    const { checkId } = await ctx.params
    const checkDoc = await adminDb.collection('checks').doc(checkId).get()

    if (!checkDoc.exists) {
      return NextResponse.json(
        { error: '評価データが見つかりません' },
        { status: 404 }
      )
    }

    const checkData = {
      id: checkDoc.id,
      ...checkDoc.data()
    }

    return NextResponse.json({
      success: true,
      check: checkData
    })

  } catch (error) {
    console.error('評価データ取得エラー:', error)
    return NextResponse.json(
      { error: '評価データの取得に失敗しました' },
      { status: 500 }
    )
  }
}

// 評価データ更新
export async function PUT(
  request: NextRequest,
  ctx: { params: Promise<{ checkId: string }> }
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

    const { checkId } = await ctx.params
    const body = await request.json()
    const { 
      actualResults, 
      planComparison, 
      kpiAnalysis, 
      insights, 
      recommendations, 
      status 
    } = body

    const updateData: any = {
      updatedAt: new Date()
    }

    if (actualResults !== undefined) {
      updateData.actualResults = {
        revenue: Number(actualResults.revenue) || 0,
        leads: Number(actualResults.leads) || 0,
        deals: Number(actualResults.deals) || 0,
        conversionRate: Number(actualResults.conversionRate) || 0,
        activities: {
          leadFollowUps: Number(actualResults.activities?.leadFollowUps) || 0,
          meetings: Number(actualResults.activities?.meetings) || 0,
          proposals: Number(actualResults.activities?.proposals) || 0,
          research: Number(actualResults.activities?.research) || 0,
          calls: Number(actualResults.activities?.calls) || 0,
          emails: Number(actualResults.activities?.emails) || 0
        }
      }
    }
    if (planComparison !== undefined) {
      updateData.planComparison = {
        revenueAchievement: Number(planComparison.revenueAchievement) || 0,
        leadsAchievement: Number(planComparison.leadsAchievement) || 0,
        dealsAchievement: Number(planComparison.dealsAchievement) || 0,
        conversionRateAchievement: Number(planComparison.conversionRateAchievement) || 0,
        overallAchievement: Number(planComparison.overallAchievement) || 0
      }
    }
    if (kpiAnalysis !== undefined) {
      updateData.kpiAnalysis = {
        strengths: kpiAnalysis.strengths || [],
        weaknesses: kpiAnalysis.weaknesses || [],
        opportunities: kpiAnalysis.opportunities || [],
        threats: kpiAnalysis.threats || []
      }
    }
    if (insights !== undefined) updateData.insights = insights
    if (recommendations !== undefined) updateData.recommendations = recommendations
    if (status !== undefined) updateData.status = status

    await adminDb.collection('checks').doc(checkId).update(updateData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'check_updated',
      details: {
        checkId,
        updatedBy: authResult.uid,
        changes: updateData
      },
      performedBy: authResult.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '評価データが正常に更新されました'
    })

  } catch (error) {
    console.error('評価データ更新エラー:', error)
    return NextResponse.json(
      { error: '評価データの更新に失敗しました' },
      { status: 500 }
    )
  }
}

// 評価データ削除
export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ checkId: string }> }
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

    const { checkId } = await ctx.params

    await adminDb.collection('checks').doc(checkId).delete()

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'check_deleted',
      details: {
        checkId,
        deletedBy: authResult.uid,
      },
      performedBy: authResult.uid,
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '評価データが正常に削除されました'
    })

  } catch (error) {
    console.error('評価データ削除エラー:', error)
    return NextResponse.json(
      { error: '評価データの削除に失敗しました' },
      { status: 500 }
    )
  }
}