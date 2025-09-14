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
const CreateActionSchema = z.object({
  pdcaCycleId: z.string().min(1),
  salesPersonId: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  impact: z.enum(['low', 'medium', 'high']).optional(),
  effort: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.string().optional(),
  assignedTo: z.string().optional(),
  actionItems: z.array(z.string()).optional(),
  expectedOutcome: z.string().optional(),
  relatedCheckId: z.string().optional(),
})

// 改善提案・アクション一覧取得
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    const url = new URL(request.url)
    const pdcaCycleId = url.searchParams.get('pdcaCycleId') ?? undefined
    const salesPersonId = url.searchParams.get('salesPersonId') ?? undefined
    const status = url.searchParams.get('status') ?? undefined
    const priority = url.searchParams.get('priority') ?? undefined

    // ここがポイント：最初から Query 型を明示
    let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> =
      adminDb.collection('actions')

    if (pdcaCycleId) {
      query = query.where('pdcaCycleId', '==', pdcaCycleId)
    }
    if (salesPersonId) {
      query = query.where('salesPersonId', '==', salesPersonId)
    }
    if (status) {
      query = query.where('status', '==', status)
    }
    if (priority) {
      query = query.where('priority', '==', priority)
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get()
    const actions = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return { actions }
  })
}

// 改善提案・アクション作成
export async function POST(request: NextRequest) {
  return handleAdminCreate(request, CreateActionSchema, 'action', async ({ user, body }) => {
    const { 
      pdcaCycleId, 
      salesPersonId, 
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
      relatedCheckId
    } = body

    const actionData = {
      pdcaCycleId,
      salesPersonId,
      title,
      description,
      category: category || 'general',
      priority: priority || 'medium',
      impact: impact || 'medium',
      effort: effort || 'medium',
      dueDate: dueDate ? new Date(dueDate) : null,
      assignedTo: assignedTo || null,
      actionItems: actionItems || [],
      expectedOutcome: expectedOutcome || '',
      relatedCheckId: relatedCheckId || null,
      status: 'pending',
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: user.uid,
    }

    const docRef = await adminDb.collection('actions').add(actionData)

    return {
      id: docRef.id,
      success: true,
      actionId: docRef.id,
      message: 'アクションが正常に作成されました'
    }
  })
}
