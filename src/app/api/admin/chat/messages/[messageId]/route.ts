import { NextRequest } from 'next/server'
import { handleAdminSimple } from '../../../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// メッセージ編集
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
) {
  return handleAdminSimple(request, async (user) => {
    try {
      const { messageId } = await params
      const body = await request.json()
      const { content } = body

      if (!content || content.trim().length === 0) {
        throw new Error('メッセージ内容が必要です')
      }

      // メッセージの存在確認と権限チェック
      const messageDoc = await adminDb.collection('admin_chat_messages').doc(messageId).get()
      if (!messageDoc.exists) {
        throw new Error('メッセージが見つかりません')
      }

      const messageData = messageDoc.data()
      if (messageData?.senderId !== user.uid) {
        throw new Error('このメッセージを編集する権限がありません')
      }

      // メッセージを更新
      await adminDb.collection('admin_chat_messages').doc(messageId).update({
        content: content.trim(),
        isEdited: true,
        editedAt: new Date()
      })

      // 監査ログ記録
      await adminDb.collection('audit_logs').add({
        action: 'admin_chat_message_edited',
        performedBy: user.uid,
        timestamp: new Date(),
        details: {
          messageId,
          oldContent: messageData?.content,
          newContent: content.trim(),
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'admin_chat_message',
        resourceId: messageId,
        severity: 'low',
        source: 'admin'
      })

      return {
        success: true,
        message: 'メッセージを編集しました'
      }
    } catch (error) {
      console.error('Error editing chat message:', error)
      throw new Error('メッセージの編集に失敗しました')
    }
  })
}

// メッセージ削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
) {
  return handleAdminSimple(request, async (user) => {
    try {
      const { messageId } = await params

      // メッセージの存在確認と権限チェック
      const messageDoc = await adminDb.collection('admin_chat_messages').doc(messageId).get()
      if (!messageDoc.exists) {
        throw new Error('メッセージが見つかりません')
      }

      const messageData = messageDoc.data()
      if (messageData?.senderId !== user.uid) {
        throw new Error('このメッセージを削除する権限がありません')
      }

      // メッセージを削除
      await adminDb.collection('admin_chat_messages').doc(messageId).delete()

      // 監査ログ記録
      await adminDb.collection('audit_logs').add({
        action: 'admin_chat_message_deleted',
        performedBy: user.uid,
        timestamp: new Date(),
        details: {
          messageId,
          content: messageData?.content,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'admin_chat_message',
        resourceId: messageId,
        severity: 'low',
        source: 'admin'
      })

      return {
        success: true,
        message: 'メッセージを削除しました'
      }
    } catch (error) {
      console.error('Error deleting chat message:', error)
      throw new Error('メッセージの削除に失敗しました')
    }
  })
}
