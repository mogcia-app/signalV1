import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { adminDb } from '@/lib/firebase/admin'
import { handleAdmin, handleAdminSimple, handleAdminCreate } from '../../_kit/handle'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
// APIの結果を常に動的に
export const dynamic = 'force-dynamic'

// Zod スキーマ
const CreateCheckSchema = z.object({
  pdcaCycleId: z.string().min(1),
  salesPersonId: z.string().min(1),
  actualResults: z.object({
    revenue: z.number().min(0).optional(),
    leads: z.number().min(0).optional(),
    deals: z.number().min(0).optional(),
    conversionRate: z.number().min(0).max(100).optional(),
    activities: z.object({
      leadFollowUps: z.number().min(0).optional(),
      meetings: z.number().min(0).optional(),
      proposals: z.number().min(0).optional(),
      research: z.number().min(0).optional(),
      calls: z.number().min(0).optional(),
      emails: z.number().min(0).optional(),
    }).optional(),
  }).optional(),
  planComparison: z.object({
    revenueGap: z.number().optional(),
    leadsGap: z.number().optional(),
    dealsGap: z.number().optional(),
    conversionRateGap: z.number().optional(),
  }).optional(),
  kpiAnalysis: z.array(z.string()).optional(),
  insights: z.array(z.string()).optional(),
  recommendations: z.array(z.string()).optional(),
})

// 評価・分析データ一覧取得
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    const url = new URL(request.url)
    const pdcaCycleId = url.searchParams.get('pdcaCycleId') ?? undefined
    const salesPersonId = url.searchParams.get('salesPersonId') ?? undefined
    const status = url.searchParams.get('status') ?? undefined

    // ここがポイント：最初から Query 型を明示
    let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> =
      adminDb.collection('checks')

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
    const checks = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return { checks }
  })
}

// 評価・分析データ作成
export async function POST(request: NextRequest) {
  return handleAdminCreate(request, CreateCheckSchema, 'check', async ({ user, body }) => {
    const { 
      pdcaCycleId, 
      salesPersonId, 
      actualResults, 
      planComparison, 
      kpiAnalysis,
      insights,
      recommendations
    } = body

    const checkData = {
      pdcaCycleId,
      salesPersonId,
      actualResults: {
        revenue: Number(actualResults?.revenue) || 0,
        leads: Number(actualResults?.leads) || 0,
        deals: Number(actualResults?.deals) || 0,
        conversionRate: Number(actualResults?.conversionRate) || 0,
        activities: {
          leadFollowUps: Number(actualResults?.activities?.leadFollowUps) || 0,
          meetings: Number(actualResults?.activities?.meetings) || 0,
          proposals: Number(actualResults?.activities?.proposals) || 0,
          research: Number(actualResults?.activities?.research) || 0,
          calls: Number(actualResults?.activities?.calls) || 0,
          emails: Number(actualResults?.activities?.emails) || 0,
        },
      },
      planComparison: {
        revenueGap: Number(planComparison?.revenueGap) || 0,
        leadsGap: Number(planComparison?.leadsGap) || 0,
        dealsGap: Number(planComparison?.dealsGap) || 0,
        conversionRateGap: Number(planComparison?.conversionRateGap) || 0,
      },
      kpiAnalysis: kpiAnalysis || [],
      insights: insights || [],
      recommendations: recommendations || [],
      status: 'completed',
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    }

    const docRef = await adminDb.collection('checks').add(checkData)

    return {
      id: docRef.id,
      success: true,
      checkId: docRef.id,
      message: '評価・分析データが正常に作成されました'
    }
  })
}
