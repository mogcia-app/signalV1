import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function DELETE(request: NextRequest) {
  try {
    console.log('🔍 ユーザー削除API開始')
    
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('[delete-user] 開発環境: 認証をスキップします')
    } else {
      // 認証チェック
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }

      const idToken = authHeader.split('Bearer ')[1]
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        // 開発環境では管理者権限チェックを緩和
        if (process.env.NODE_ENV === 'production' && (!decodedToken.role || decodedToken.role !== 'admin')) {
          return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
        }
      } catch (error) {
        console.error('Token verification failed:', error)
        return NextResponse.json({ error: '認証に失敗しました' }, { status: 401 })
      }
    }

    const { userId, teamId } = await request.json()
    
    if (!userId) {
      return NextResponse.json({ error: 'ユーザーIDが必要です' }, { status: 400 })
    }

    console.log('🔍 削除対象ユーザー:', { userId, teamId })

    // ユーザーをFirebase Authから削除
    try {
      await adminAuth.deleteUser(userId)
      console.log('✅ Firebase Authからユーザーを削除しました')
    } catch (authError: any) {
      console.error('❌ Firebase Auth削除エラー:', authError)
      if (authError.code === 'auth/user-not-found') {
        console.log('⚠️ ユーザーが既に存在しません')
      } else {
        throw authError
      }
    }

    // Firestoreからユーザーデータを削除
    try {
      await adminDb.collection('users').doc(userId).delete()
      console.log('✅ Firestoreからユーザーデータを削除しました')
    } catch (firestoreError: any) {
      console.error('❌ Firestore削除エラー:', firestoreError)
      // Firestoreの削除エラーは警告として扱う
    }

    // チームからメンバーを削除（チームIDが指定されている場合）
    if (teamId) {
      try {
        const teamRef = adminDb.collection('teams').doc(teamId)
        const teamDoc = await teamRef.get()
        
        if (teamDoc.exists) {
          const teamData = teamDoc.data()
          if (teamData?.members) {
            const updatedMembers = teamData.members.filter((member: any) => member.uid !== userId)
            await teamRef.update({
              members: updatedMembers,
              teamSize: updatedMembers.length
            })
            console.log('✅ チームからメンバーを削除しました')
          }
        }
      } catch (teamError) {
        console.error('❌ チーム更新エラー:', teamError)
        // チーム更新エラーは警告として扱う
      }
    }

    // 監査ログに記録
    try {
      await adminDb.collection('audit_logs').add({
        action: 'delete_user',
        performedBy: 'admin',
        targetUserId: userId,
        targetTeamId: teamId,
        timestamp: new Date(),
        source: 'admin',
        details: {
          userDeleted: true,
          teamUpdated: !!teamId
        }
      })
      console.log('✅ 監査ログに記録しました')
    } catch (auditError) {
      console.error('❌ 監査ログ記録エラー:', auditError)
      // 監査ログエラーは警告として扱う
    }

    return NextResponse.json({ 
      success: true,
      message: 'ユーザーを正常に削除しました'
    })

  } catch (error: any) {
    console.error('❌ ユーザー削除エラー:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'ユーザー削除に失敗しました',
        details: error.message 
      },
      { status: 500 }
    )
  }
}
