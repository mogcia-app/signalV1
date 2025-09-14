import { NextRequest } from 'next/server'
import { handleAdminSimple } from '../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 管理者一覧取得（チャット用）
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      // 管理者ユーザーを取得
      const adminsSnapshot = await adminDb
        .collection('users')
        .where('role', '==', 'admin')
        .get()

      const admins = adminsSnapshot.docs
        .map(doc => {
          const data = doc.data()
          return {
            uid: doc.id,
            displayName: data.displayName || '管理者',
            email: data.email || '',
            status: data.status || 'active'
          }
        })
        // 自分以外をフィルタリングしない（adminMapには全員を含める）

      return {
        admins
      }
    } catch (error) {
      console.error('Error fetching admins:', error)
      throw new Error('管理者一覧の取得に失敗しました')
    }
  })
}
