import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { FieldValue } from 'firebase-admin/firestore'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
// APIの結果を常に動的に
export const dynamic = 'force-dynamic'

type AuthError = 'missing_token' | 'forbidden' | 'invalid'

function authErrorResponse(err: AuthError) {
  if (err === 'missing_token') {
    return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
  }
  if (err === 'forbidden') {
    return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
  }
  return NextResponse.json({ error: '認証エラー' }, { status: 401 })
}

// 個別営業リスト取得
export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ leadId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)

    const { leadId } = await ctx.params
    const leadDoc = await adminDb.collection('sales-leads').doc(leadId).get()

    if (!leadDoc.exists) {
      return NextResponse.json(
        { error: '営業リストが見つかりません' },
        { status: 404 }
      )
    }

    const leadData = {
      id: leadDoc.id,
      ...leadDoc.data()
    }

    return NextResponse.json({
      success: true,
      lead: leadData
    })

  } catch (e) {
    console.error('[GET /admin/sales/leads/[leadId]] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}

// 営業リスト更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ leadId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const { leadId } = await params
    const body = await request.json()
    const { 
      name, 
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

    const updateData: any = {
      updatedAt: FieldValue.serverTimestamp()
    }

    if (name !== undefined) updateData.name = name
    if (company !== undefined) updateData.company = company
    if (email !== undefined) updateData.email = email
    if (phone !== undefined) updateData.phone = phone
    if (status !== undefined) updateData.status = status
    if (source !== undefined) updateData.source = source
    if (assignedTo !== undefined) updateData.assignedTo = assignedTo
    if (value !== undefined) updateData.value = Number(value)
    if (notes !== undefined) updateData.notes = notes
    if (contactHistory !== undefined) updateData.contactHistory = contactHistory

    // ステータスが変更された場合、最終連絡日を更新
    if (status !== undefined) {
      updateData.lastContact = FieldValue.serverTimestamp()
    }

    await adminDb.collection('sales-leads').doc(leadId).update(updateData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'sales_lead_updated',
      details: {
        leadId,
        updatedBy: uid,
        changes: updateData
      },
      performedBy: uid,
      timestamp: FieldValue.serverTimestamp()
    })

    return NextResponse.json({
      success: true,
      message: '営業リストが正常に更新されました'
    })

  } catch (e) {
    console.error('[PUT /admin/sales/leads/[leadId]] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}

// 営業リスト削除
export async function DELETE(
  request: NextRequest,
  ctx: { params: Promise<{ leadId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const { leadId } = await ctx.params

    await adminDb.collection('sales-leads').doc(leadId).delete()

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'sales_lead_deleted',
      details: {
        leadId,
        deletedBy: uid
      },
      performedBy: uid,
      timestamp: FieldValue.serverTimestamp()
    })

    return NextResponse.json({
      success: true,
      message: '営業リストが正常に削除されました'
    })

  } catch (e) {
    console.error('[DELETE /admin/sales/leads/[leadId]] error:', e)
    return NextResponse.json({ error: 'internal_error' }, { status: 500 })
  }
}
