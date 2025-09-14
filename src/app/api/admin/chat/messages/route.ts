import { NextRequest } from 'next/server'
import { handleAdminSimple } from '../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// チャットメッセージ一覧取得
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      console.log('Fetching messages for user:', user.uid)
      
      const url = new URL(request.url)
      const roomId = url.searchParams.get('roomId')
      const limit = parseInt(url.searchParams.get('limit') || '50')
      const offset = parseInt(url.searchParams.get('offset') || '0')

      console.log('Request params:', { roomId, limit, offset })

      if (!roomId) {
        throw new Error('ルームIDが必要です')
      }

      // ルームの存在確認と権限チェック
      const roomDoc = await adminDb.collection('admin_chat_rooms').doc(roomId).get()
      if (!roomDoc.exists) {
        console.log('Room not found:', roomId)
        throw new Error('チャットルームが見つかりません')
      }

      const roomData = roomDoc.data()
      console.log('Room data:', { 
        roomId, 
        members: roomData?.members, 
        userUid: user.uid,
        hasAccess: roomData?.members.includes(user.uid)
      })
      
      if (!roomData?.members.includes(user.uid)) {
        console.log('Access denied for user:', user.uid, 'in room:', roomId)
        throw new Error('このチャットルームにアクセスする権限がありません')
      }

      // チャットメッセージを取得（最新順）
      // インデックスエラーを回避するため、一時的にクライアントサイドでフィルタリング
      const messagesSnapshot = await adminDb
        .collection('admin_chat_messages')
        .orderBy('timestamp', 'desc')
        .limit(1000) // より多くのメッセージを取得してクライアントサイドでフィルタリング
        .get()

      // クライアントサイドでroomIdでフィルタリング
      const filteredMessages = messagesSnapshot.docs
        .filter(doc => doc.data().roomId === roomId)
        .slice(offset, offset + limit)

      const messages = filteredMessages.map(doc => {
        const data = doc.data()
        return {
          id: doc.id,
          content: data.content,
          senderId: data.senderId,
          senderName: data.senderName,
          senderEmail: data.senderEmail,
          timestamp: data.timestamp?.toDate()?.toISOString() || new Date().toISOString(),
          type: data.type || 'text',
          isEdited: data.isEdited || false,
          editedAt: data.editedAt?.toDate()?.toISOString(),
          roomId: data.roomId
        }
      })

      return {
        messages: messages.reverse(), // 古い順に並び替え
        total: messages.length,
        room: {
          id: roomId,
          name: roomData.name,
          type: roomData.type,
          members: roomData.members
        }
      }
    } catch (error) {
      console.error('Error fetching chat messages:', error)
      throw new Error('チャットメッセージの取得に失敗しました')
    }
  })
}

// チャットメッセージ送信
export async function POST(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      const body = await request.json()
      const { content, type = 'text', roomId } = body

      if (!content || content.trim().length === 0) {
        throw new Error('メッセージ内容が必要です')
      }

      if (!roomId) {
        throw new Error('ルームIDが必要です')
      }

      // ルームの存在確認と権限チェック
      const roomDoc = await adminDb.collection('admin_chat_rooms').doc(roomId).get()
      if (!roomDoc.exists) {
        throw new Error('チャットルームが見つかりません')
      }

      const roomData = roomDoc.data()
      if (!roomData?.members.includes(user.uid)) {
        throw new Error('このチャットルームにアクセスする権限がありません')
      }

      // メッセージを保存
      const messageData = {
        content: content.trim(),
        senderId: type === 'ai_response' ? 'ai-assistant' : user.uid,
        senderName: type === 'ai_response' ? 'AIアシスタント' : (user.displayName || '管理者'),
        senderEmail: type === 'ai_response' ? 'ai@signalapp.jp' : user.email,
        timestamp: new Date(),
        type,
        isEdited: false,
        roomId
      }

      const docRef = await adminDb.collection('admin_chat_messages').add(messageData)

      // ルームの最終メッセージ時刻を更新
      await adminDb.collection('admin_chat_rooms').doc(roomId).update({
        lastMessageAt: new Date()
      })

      // 監査ログ記録
      await adminDb.collection('audit_logs').add({
        action: 'admin_chat_message_sent',
        performedBy: user.uid,
        timestamp: new Date(),
        details: {
          messageId: docRef.id,
          roomId,
          content: content.trim(),
          type,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'admin_chat_message',
        resourceId: docRef.id,
        severity: 'low',
        source: 'admin'
      })

      return {
        success: true,
        messageId: docRef.id,
        message: {
          id: docRef.id,
          ...messageData,
          timestamp: messageData.timestamp.toISOString()
        }
      }
    } catch (error) {
      console.error('Error sending chat message:', error)
      throw new Error('メッセージの送信に失敗しました')
    }
  })
}
