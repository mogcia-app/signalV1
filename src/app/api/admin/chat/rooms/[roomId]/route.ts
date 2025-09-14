import { NextRequest } from 'next/server'
import { handleAdminSimple } from '../../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// チャットルーム削除
export async function DELETE(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  return handleAdminSimple(request, async (user) => {
    try {
      const { roomId } = params

      if (!roomId) {
        throw new Error('ルームIDが指定されていません')
      }

      // ルームの存在確認と権限チェック
      const roomDoc = await adminDb.collection('admin_chat_rooms').doc(roomId).get()
      
      if (!roomDoc.exists) {
        throw new Error('チャットルームが見つかりません')
      }

      const roomData = roomDoc.data()
      
      // 作成者またはメンバーのみが削除可能
      if (roomData?.createdBy !== user.uid && !roomData?.members?.includes(user.uid)) {
        throw new Error('このチャットルームを削除する権限がありません')
      }

      // ルーム内のメッセージも削除
      const messagesSnapshot = await adminDb
        .collection('admin_chat_messages')
        .where('roomId', '==', roomId)
        .get()

      const batch = adminDb.batch()
      
      // メッセージを削除
      messagesSnapshot.docs.forEach((doc) => {
        batch.delete(doc.ref)
      })
      
      // ルームを削除
      batch.delete(roomDoc.ref)
      
      await batch.commit()

      // 監査ログ記録
      await adminDb.collection('audit_logs').add({
        action: 'admin_chat_room_deleted',
        performedBy: user.uid,
        timestamp: new Date(),
        details: {
          roomId: roomId,
          roomName: roomData?.name || '',
          roomType: roomData?.type || '',
          memberIds: roomData?.members || [],
          deletedMessageCount: messagesSnapshot.docs.length,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'admin_chat_room',
        resourceId: roomId,
        severity: 'medium',
        source: 'admin'
      })

      return {
        success: true,
        message: 'チャットルームを削除しました'
      }
    } catch (error) {
      console.error('Error deleting chat room:', error)
      throw new Error('チャットルームの削除に失敗しました')
    }
  })
}
