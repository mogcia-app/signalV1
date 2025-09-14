import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { adminDb } from '@/lib/firebase/admin'
import { handleAdmin, handleAdminSimple, handleAdminCreate } from '../../_kit/handle'
import { FieldValue } from 'firebase-admin/firestore'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
// APIの結果を常に動的に
export const dynamic = 'force-dynamic'

// Zod スキーマ
const CreateLeadSchema = z.object({
  company: z.string().min(1, '会社名は必須です'),
  email: z.string().email('有効なメールアドレスを入力してください'),
  phone: z.string().optional(),
  status: z.enum(['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'closed', 'lost']).default('new'),
  source: z.enum(['Webサイト', '電話', 'メール', 'SNS', '広告', '紹介', 'その他']).default('その他'),
  assignedTo: z.string().optional(),
  value: z.number().positive().optional(),
  notes: z.string().optional(),
  contactHistory: z.array(z.string()).default([]),
})

// 営業リスト一覧取得
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') ?? undefined
    const source = searchParams.get('source') ?? undefined
    const assignedTo = searchParams.get('assignedTo') ?? undefined
    const search = searchParams.get('search') ?? undefined

    // ここがポイント：最初から Query 型を明示
    let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> =
      adminDb.collection('sales-leads')

    if (status && status !== 'all') {
      query = query.where('status', '==', status)
    }
    if (source && source !== 'all') {
      query = query.where('source', '==', source)
    }
    if (assignedTo && assignedTo !== 'all') {
      query = query.where('assignedTo', '==', assignedTo)
    }

    const snapshot = await query.orderBy('createdAt', 'desc').get()
    let leads = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    } as any))

    // 検索フィルター（クライアントサイドで処理）
    if (search) {
      const searchLower = search.toLowerCase()
      leads = leads.filter(lead => 
        (lead.company?.toLowerCase()?.includes(searchLower)) ||
        (lead.email?.toLowerCase()?.includes(searchLower))
      )
    }

    return { leads }
  })
}

// 営業リスト作成
export async function POST(request: NextRequest) {
  return handleAdminCreate(request, CreateLeadSchema, 'sales_lead', async ({ user, body }) => {
    const { 
      company, 
      email, 
      phone, 
      status, 
      source, 
      assignedTo, 
      value,
      notes,
      contactHistory
    } = body

    const now = FieldValue.serverTimestamp()
    const leadData = {
      company,
      email,
      phone: phone || '',
      status: status || 'new',
      source: source || 'その他',
      assignedTo: assignedTo || null,
      value: value || 0,
      notes: notes || '',
      contactHistory: contactHistory || [],
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
      teamId: user.teamId || null,
    }

    const docRef = await adminDb.collection('sales-leads').add(leadData)

    return {
      id: docRef.id,
      success: true,
      leadId: docRef.id,
      message: '営業リードが正常に作成されました'
    }
  })
}
