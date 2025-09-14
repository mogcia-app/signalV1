import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { FieldValue } from 'firebase-admin/firestore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type AuthError = 'missing_token' | 'forbidden' | 'invalid'

function authErrorResponse(err: AuthError) {
  switch (err) {
    case 'missing_token':
      return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
    case 'forbidden':
      return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
    case 'invalid':
      return NextResponse.json({ error: '無効なトークンです' }, { status: 401 })
    default:
      return NextResponse.json({ error: '認証エラーが発生しました' }, { status: 401 })
  }
}

// 個別アイテムの取得
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const { itemId } = await params

    // TODOとイベントの両方を検索
    const todoDoc = await adminDb.collection('schedule-todos').doc(itemId).get()
    const eventDoc = await adminDb.collection('schedule-events').doc(itemId).get()

    if (todoDoc.exists) {
      const todoData = todoDoc.data()
      if (todoData?.createdBy !== uid) {
        return NextResponse.json({ error: 'アクセス権限がありません' }, { status: 403 })
      }
      return NextResponse.json({ type: 'todo', data: { id: todoDoc.id, ...todoData } })
    }

    if (eventDoc.exists) {
      const eventData = eventDoc.data()
      if (eventData?.createdBy !== uid) {
        return NextResponse.json({ error: 'アクセス権限がありません' }, { status: 403 })
      }
      return NextResponse.json({ type: 'event', data: { id: eventDoc.id, ...eventData } })
    }

    return NextResponse.json({ error: 'アイテムが見つかりません' }, { status: 404 })

  } catch (error) {
    console.error('[GET /admin/schedule/[itemId]] error:', error)
    return NextResponse.json({ error: '内部エラーが発生しました' }, { status: 500 })
  }
}

// 個別アイテムの更新
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const { itemId } = await params
    const body = await request.json()
    const { type, data } = body

    if (!type || !data) {
      return NextResponse.json(
        { error: '必要なデータが不足しています' },
        { status: 400 }
      )
    }

    let updateData: any = {
      ...data,
      updatedAt: FieldValue.serverTimestamp()
    }

    let collectionName = ''
    let auditAction = ''

    if (type === 'todo') {
      collectionName = 'schedule-todos'
      auditAction = 'schedule_todo_updated'
    } else if (type === 'event') {
      collectionName = 'schedule-events'
      auditAction = 'schedule_event_updated'
    } else {
      return NextResponse.json(
        { error: '無効なタイプです' },
        { status: 400 }
      )
    }

    // アイテムの存在確認と権限チェック
    const docRef = adminDb.collection(collectionName).doc(itemId)
    const doc = await docRef.get()

    if (!doc.exists) {
      return NextResponse.json({ error: 'アイテムが見つかりません' }, { status: 404 })
    }

    const existingData = doc.data()
    if (existingData?.createdBy !== uid) {
      return NextResponse.json({ error: 'アクセス権限がありません' }, { status: 403 })
    }

    // 更新実行
    await docRef.update(updateData)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: auditAction,
      details: {
        itemId,
        itemType: type,
        updatedBy: uid,
        changes: data
      },
      performedBy: uid,
      timestamp: FieldValue.serverTimestamp()
    })

    return NextResponse.json({
      success: true,
      message: `${type === 'todo' ? 'TODO' : 'イベント'}が正常に更新されました`
    })

  } catch (error) {
    console.error('[PUT /admin/schedule/[itemId]] error:', error)
    return NextResponse.json({ error: '内部エラーが発生しました' }, { status: 500 })
  }
}

// 個別アイテムの削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const auth = await requireAdmin(request)
    if ('error' in auth) return authErrorResponse(auth.error as AuthError)
    const { uid } = auth

    const { itemId } = await params

    // TODOとイベントの両方を検索して削除
    let deleted = false
    let itemType = ''
    let auditAction = ''

    // TODOの削除
    const todoDoc = adminDb.collection('schedule-todos').doc(itemId)
    const todoData = await todoDoc.get()
    
    if (todoData.exists && todoData.data()?.createdBy === uid) {
      await todoDoc.delete()
      deleted = true
      itemType = 'todo'
      auditAction = 'schedule_todo_deleted'
    }

    // イベントの削除
    const eventDoc = adminDb.collection('schedule-events').doc(itemId)
    const eventData = await eventDoc.get()
    
    if (eventData.exists && eventData.data()?.createdBy === uid) {
      await eventDoc.delete()
      deleted = true
      itemType = 'event'
      auditAction = 'schedule_event_deleted'
    }

    if (!deleted) {
      return NextResponse.json({ error: 'アイテムが見つからないか、アクセス権限がありません' }, { status: 404 })
    }

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: auditAction,
      details: {
        itemId,
        itemType,
        deletedBy: uid
      },
      performedBy: uid,
      timestamp: FieldValue.serverTimestamp()
    })

    return NextResponse.json({
      success: true,
      message: `${itemType === 'todo' ? 'TODO' : 'イベント'}が正常に削除されました`
    })

  } catch (error) {
    console.error('[DELETE /admin/schedule/[itemId]] error:', error)
    return NextResponse.json({ error: '内部エラーが発生しました' }, { status: 500 })
  }
}
