import { NextRequest } from 'next/server'
import { handleAdminSimple } from '../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// チャットルーム一覧取得
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      // ユーザーが参加しているルームを取得
      const roomsSnapshot = await adminDb
        .collection('admin_chat_rooms')
        .where('members', 'array-contains', user.uid)
        .orderBy('lastMessageAt', 'desc')
        .get()

      const rooms = await Promise.all(
        roomsSnapshot.docs.map(async (doc) => {
          const data = doc.data()
          
          // memberDetailsが存在する場合はそれを使用、なければ従来通り取得
          let members
          if (data.memberDetails && Array.isArray(data.memberDetails)) {
            members = data.memberDetails
          } else {
            // メンバー情報を取得
            const memberPromises = data.members.map(async (memberId: string) => {
              const memberDoc = await adminDb.collection('users').doc(memberId).get()
              if (memberDoc.exists) {
                const memberData = memberDoc.data()
                return {
                  uid: memberId,
                  displayName: memberData?.displayName || '管理者',
                  email: memberData?.email || ''
                }
              }
              return {
                uid: memberId,
                displayName: '管理者',
                email: ''
              }
            })
            
            members = await Promise.all(memberPromises)
          }
          
          return {
            id: doc.id,
            name: data.name,
            type: data.type, // 'direct' or 'group'
            members,
            customDisplayName: data.customDisplayName, // カスタム表示名
            lastMessageAt: data.lastMessageAt?.toDate()?.toISOString(),
            createdAt: data.createdAt?.toDate()?.toISOString(),
            createdBy: data.createdBy
          }
        })
      )

      return {
        rooms
      }
    } catch (error) {
      console.error('Error fetching chat rooms:', error)
      throw new Error('チャットルームの取得に失敗しました')
    }
  })
}

// チャットルーム作成
export async function POST(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      const body = await request.json()
      const { name, type, memberIds, customDisplayName } = body

      if (!type || !memberIds || !Array.isArray(memberIds)) {
        throw new Error('必要なパラメータが不足しています')
      }

      // 個別チャットの場合、既存のルームをチェック
      if (type === 'direct' && memberIds.length === 1) {
        const existingRoom = await adminDb
          .collection('admin_chat_rooms')
          .where('type', '==', 'direct')
          .where('members', 'array-contains', user.uid)
          .get()

        for (const doc of existingRoom.docs) {
          const data = doc.data()
          if (data.members.length === 2 && data.members.includes(memberIds[0])) {
            return {
              success: true,
              roomId: doc.id,
              message: '既存の個別チャットルームを返しました'
            }
          }
        }
      }

      // メンバー情報を取得
      const memberPromises = [user.uid, ...memberIds].map(async (memberId: string) => {
        const memberDoc = await adminDb.collection('users').doc(memberId).get()
        if (memberDoc.exists) {
          const memberData = memberDoc.data()
          return {
            uid: memberId,
            displayName: memberData?.displayName || '管理者',
            email: memberData?.email || ''
          }
        }
        return {
          uid: memberId,
          displayName: '管理者',
          email: ''
        }
      })
      
      const members = await Promise.all(memberPromises)

      // 新しいルームを作成
      const roomData: any = {
        name: type === 'ai' ? 'AIアシスタント' : (type === 'direct' ? '' : (name || '新しいグループチャット')),
        type,
        members: type === 'ai' ? [user.uid] : [user.uid, ...memberIds], // AIチャットの場合はユーザーのみ
        memberDetails: type === 'ai' ? [{
          uid: user.uid,
          displayName: user.displayName || '管理者',
          email: user.email || ''
        }] : members, // AIチャットの場合はユーザーのみ
        createdAt: new Date(),
        createdBy: user.uid,
        lastMessageAt: new Date()
      }

      // customDisplayNameが存在する場合のみ追加
      if (customDisplayName && customDisplayName.trim()) {
        roomData.customDisplayName = customDisplayName.trim()
      }

      const docRef = await adminDb.collection('admin_chat_rooms').add(roomData)

      // 監査ログ記録
      await adminDb.collection('audit_logs').add({
        action: 'admin_chat_room_created',
        performedBy: user.uid,
        timestamp: new Date(),
        details: {
          roomId: docRef.id,
          roomName: roomData.name,
          roomType: type,
          memberIds: roomData.members,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'admin_chat_room',
        resourceId: docRef.id,
        severity: 'low',
        source: 'admin'
      })

      return {
        success: true,
        roomId: docRef.id,
        message: 'チャットルームを作成しました'
      }
    } catch (error) {
      console.error('Error creating chat room:', error)
      throw new Error('チャットルームの作成に失敗しました')
    }
  })
}
