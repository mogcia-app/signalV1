import { NextRequest, NextResponse } from 'next/server'
import { handleAdminSimple } from '../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      // 30日以上ログインしていないユーザーを取得
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

      const dormantUsersSnapshot = await adminDb
        .collection('users')
        .where('lastLoginAt', '<', thirtyDaysAgo)
        .orderBy('lastLoginAt', 'asc')
        .limit(50)
        .get()

      const dormantUsers = dormantUsersSnapshot.docs.map(doc => {
        const data = doc.data()
        const lastLogin = data.lastLoginAt?.toDate()
        const daysSinceLogin = lastLogin 
          ? Math.floor((Date.now() - lastLogin.getTime()) / (1000 * 60 * 60 * 24))
          : 999

        return {
          id: doc.id,
          name: data.displayName || data.name || '不明',
          email: data.email || 'メール未設定',
          lastLogin: lastLogin?.toISOString() || '',
          daysSinceLogin
        }
      })

      return NextResponse.json({ users: dormantUsers })
    } catch (error) {
      console.error('Error fetching dormant users:', error)
      throw new Error('休眠ユーザーの取得に失敗しました')
    }
  })
}
