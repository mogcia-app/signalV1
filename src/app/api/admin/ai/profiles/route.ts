import { NextRequest } from 'next/server'
import { handleAdminSimple } from '../../_kit/handle'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// AIプロファイル一覧取得
export async function GET(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      // ユーザーのAIプロファイルを取得
      const usersSnapshot = await adminDb.collection('users').get()
      
      const aiProfiles = []
      const snsTypes = ['instagram', 'x', 'tiktok', 'youtube']
      
      for (const doc of usersSnapshot.docs) {
        const userData = doc.data()
        const userId = doc.id
        
        // 各SNSのAIプロファイルをチェック
        for (const sns of snsTypes) {
          if (userData.aiProfiles && userData.aiProfiles[sns]) {
            const profile = userData.aiProfiles[sns]
            aiProfiles.push({
              id: `${userId}_${sns}`,
              userId,
              userEmail: userData.email,
              userDisplayName: userData.displayName,
              sns,
              businessType: profile.businessType || '',
              targetAudience: profile.targetAudience || '',
              contentStrategy: profile.contentStrategy || '',
              painPoints: profile.painPoints || '',
              teamStructure: profile.teamStructure || '',
              goals: profile.goals || '',
              lastUpdated: userData.updatedAt?.toDate()?.toISOString() || userData.addedAt?.toDate()?.toISOString(),
              status: 'active'
            })
          }
        }
      }
      
      // 更新日でソート
      aiProfiles.sort((a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime())
      
      return {
        profiles: aiProfiles,
        total: aiProfiles.length
      }
    } catch (error) {
      console.error('Error fetching AI profiles:', error)
      throw new Error('AIプロファイルの取得に失敗しました')
    }
  })
}

// AIプロファイル更新
export async function PUT(request: NextRequest) {
  return handleAdminSimple(request, async (user) => {
    try {
      const body = await request.json()
      const { userId, sns, profileData } = body
      
      if (!userId || !sns || !profileData) {
        throw new Error('必要なパラメータが不足しています')
      }
      
      // ユーザードキュメントを更新
      await adminDb.collection('users').doc(userId).update({
        [`aiProfiles.${sns}`]: profileData,
        updatedAt: new Date()
      })
      
      // 監査ログ記録
      await adminDb.collection('audit_logs').add({
        action: 'ai_profile_updated',
        performedBy: user.uid,
        timestamp: new Date(),
        details: {
          targetUserId: userId,
          sns,
          profileData,
          ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          userAgent: request.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'ai_profile',
        resourceId: `${userId}_${sns}`,
        severity: 'low',
        source: 'admin'
      })
      
      return {
        success: true,
        message: 'AIプロファイルを更新しました'
      }
    } catch (error) {
      console.error('Error updating AI profile:', error)
      throw new Error('AIプロファイルの更新に失敗しました')
    }
  })
}
