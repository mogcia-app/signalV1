import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    // 管理者認証
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('Missing authorization header')
      return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    }

    const idToken = authHeader.slice(7)
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    
    console.log('Admin teams API - Decoded token:', { 
      uid: decodedToken.uid, 
      role: decodedToken.role, 
      email: decodedToken.email 
    })
    
    // 管理者権限チェック
    if (decodedToken.role !== 'admin') {
      console.log('Admin access required, role:', decodedToken.role)
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    // チーム利用のユーザーを取得
    const usersSnapshot = await adminDb
      .collection('users')
      .where('usage', '==', 'team')
      .where('status', '==', 'active')
      .orderBy('addedAt', 'desc')
      .get()

    const teams: any[] = []

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data()
      
      if (userData.teamInfo) {
        // チームメンバーを取得
        const membersSnapshot = await adminDb
          .collection('users')
          .where('teamInfo.teamName', '==', userData.teamInfo.teamName)
          .get()

        const members = membersSnapshot.docs.map(memberDoc => {
          const memberData = memberDoc.data()
          return {
            uid: memberDoc.id,
            email: memberData.email,
            displayName: memberData.displayName,
            role: memberData.role || 'member',
            status: memberData.status || 'active',
            joinedAt: memberData.addedAt?.toDate?.() || memberData.addedAt,
            lastLoginAt: memberData.lastLoginAt?.toDate?.() || memberData.lastLoginAt
          }
        })

        // チーム情報を構築
        const team = {
          teamId: userDoc.id, // オーナーのUIDをチームIDとして使用
          teamName: userData.teamInfo.teamName,
          owner: {
            uid: userDoc.id,
            email: userData.email,
            displayName: userData.displayName
          },
          members,
          plan: userData.plan || 'trial',
          sns: userData.sns || [],
          createdAt: userData.addedAt?.toDate?.() || userData.addedAt,
          status: userData.status || 'active'
        }

        teams.push(team)
      }
    }

    // 重複を除去（同じチーム名の場合は最初のもののみ）
    const uniqueTeams = teams.filter((team, index, self) => 
      index === self.findIndex(t => t.teamName === team.teamName)
    )

    console.log('Found teams:', uniqueTeams.length)
    return NextResponse.json({
      success: true,
      teams: uniqueTeams,
      total: uniqueTeams.length
    })

  } catch (error: any) {
    console.error('Teams fetch error:', error)
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Token expired' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to fetch teams', message: error.message },
      { status: 500 }
    )
  }
}