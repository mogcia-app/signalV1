import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    console.log('🔍 チームメンバー取得開始')
    
    // 認証確認
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ 認証ヘッダーが不足')
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.slice(7)
    console.log('🔑 トークン検証中...')
    
    let decodedToken
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken)
      console.log('✅ トークン検証成功')
    } catch (tokenError: any) {
      console.error('❌ トークン検証失敗:', tokenError.message)
      return NextResponse.json({ 
        error: '認証に失敗しました',
        details: tokenError.message
      }, { status: 401 })
    }
    
    console.log('👤 ユーザー情報:', { 
      uid: decodedToken.uid, 
      role: decodedToken.role, 
      usage: decodedToken.usage, 
      teamId: decodedToken.teamId 
    })

    // チーム利用でない場合は空配列を返す
    if (decodedToken.usage !== 'team' || !decodedToken.teamId) {
      console.log('ℹ️ チーム利用ではないため空配列を返します')
      return NextResponse.json({ 
        success: true,
        members: [],
        message: 'チーム利用ではありません'
      })
    }

    // チームメンバーを取得
    console.log('🔍 チームメンバー検索中...', { teamId: decodedToken.teamId })
    
    const teamMembersQuery = await adminDb
      .collection('users')
      .where('usage', '==', 'team')
      .where('teamInfo.teamId', '==', decodedToken.teamId)
      .where('status', '==', 'active')
      .get()

    console.log('📊 検索結果:', teamMembersQuery.size, '件')

    const members = teamMembersQuery.docs.map(doc => {
      const data = doc.data()
      return {
        uid: doc.id,
        email: data.email,
        displayName: data.displayName,
        role: data.teamInfo?.role || 'member',
        joinedAt: data.teamInfo?.joinedAt?.toDate()?.toISOString() || data.addedAt?.toDate()?.toISOString(),
        lastLoginAt: data.lastLoginAt?.toDate()?.toISOString(),
        isCurrentUser: doc.id === decodedToken.uid
      }
    })

    // 参加日順でソート（新しい順）
    members.sort((a, b) => new Date(b.joinedAt || '').getTime() - new Date(a.joinedAt || '').getTime())

    console.log('✅ チームメンバー取得成功:', members.length, '人')
    return NextResponse.json({ 
      success: true,
      members,
      count: members.length
    })

  } catch (error: any) {
    console.error('❌ チームメンバー取得エラー:', error)
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ 
        success: false,
        error: 'トークンの有効期限が切れました' 
      }, { status: 401 })
    }
    
    if (error.code === 'auth/invalid-id-token') {
      return NextResponse.json({ 
        success: false,
        error: '無効なトークンです' 
      }, { status: 401 })
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: 'チームメンバーの取得に失敗しました', 
        details: error.message
      },
      { status: 500 }
    )
  }
}
