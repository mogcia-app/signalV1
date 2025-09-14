import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { adminDb } from '@/lib/firebase/admin'
import { handleAdmin, handleAdminSimple } from '../../_kit/handle'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
// APIの結果を常に動的に
export const dynamic = 'force-dynamic'

// Zod スキーマ
const CreatePlanSchema = z.object({
  pdcaCycleId: z.string().min(1),
  salesPersonId: z.string().min(1),
  targets: z.object({
    revenue: z.number().positive(),
    leads: z.number().positive(),
    deals: z.number().positive(),
  }),
  strategies: z.array(z.string()).optional(),
  actionItems: z.array(z.string()).optional(),
  notes: z.string().optional(),
})

// 計画一覧取得
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    const url = new URL(request.url)
    const pdcaCycleId = url.searchParams.get('pdcaCycleId') ?? undefined
    const salesPersonId = url.searchParams.get('salesPersonId') ?? undefined
    const status = url.searchParams.get('status') ?? undefined

    // ここがポイント：最初から Query 型を明示
    let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> =
      adminDb.collection('plans')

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
    const plans = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return { plans }
  })
}

// 計画作成
export async function POST(request: NextRequest) {
  return handleAdmin(request, CreatePlanSchema, async ({ user, body }) => {
    const { 
      pdcaCycleId, 
      salesPersonId, 
      targets, 
      strategies, 
      actionItems,
      notes 
    } = body

    const planData = {
      pdcaCycleId,
      salesPersonId,
      targets: {
        revenue: Number(targets.revenue),
        leads: Number(targets.leads),
        deals: Number(targets.deals),
      },
      strategies: strategies || [],
      actionItems: actionItems || [],
      notes: notes || '',
      status: 'active',
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    }

    const docRef = await adminDb.collection('plans').add(planData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'plan_created',
      details: {
        planId: docRef.id,
        pdcaCycleId,
        salesPersonId,
        createdBy: user.uid
      },
      timestamp: new Date(),
      performedBy: user.uid,
    })

    return {
      success: true,
      planId: docRef.id,
      message: '計画が正常に作成されました'
    }
  })
}
