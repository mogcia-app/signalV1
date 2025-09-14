import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function PUT(request: NextRequest) {
  try {
    console.log('🔍 利用形態変更API開始')
    
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('[change-usage] 開発環境: 認証をスキップします')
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

    const { userId, usage } = await request.json()
    
    if (!userId || !usage) {
      return NextResponse.json({ error: 'ユーザーIDと利用形態が必要です' }, { status: 400 })
    }

    if (!['solo', 'team'].includes(usage)) {
      return NextResponse.json({ error: '利用形態はsoloまたはteamである必要があります' }, { status: 400 })
    }

    console.log('🔍 利用形態変更:', { userId, usage })

    // ユーザーデータを取得
    const userDoc = await adminDb.collection('users').doc(userId).get()
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'ユーザーが見つかりません' }, { status: 404 })
    }

    const userData = userDoc.data()
    const currentUsage = userData?.usage

    if (currentUsage === usage) {
      return NextResponse.json({ error: '既に同じ利用形態です' }, { status: 400 })
    }

    // 利用形態を変更
    await adminDb.collection('users').doc(userId).update({
      usage: usage,
      updatedAt: new Date()
    })

    console.log('✅ 利用形態変更完了:', { userId, from: currentUsage, to: usage })

    // チーム利用に変更する場合、チーム情報を初期化
    if (usage === 'team') {
      await adminDb.collection('users').doc(userId).update({
        teamInfo: {
          teamName: '',
          teamSize: 1
        }
      })
      console.log('✅ チーム情報を初期化しました')
    }

    // 個人利用に変更する場合、チーム情報を削除
    if (usage === 'solo') {
      await adminDb.collection('users').doc(userId).update({
        teamInfo: null
      })
      console.log('✅ チーム情報を削除しました')
    }

    // 監査ログに記録
    try {
      await adminDb.collection('audit_logs').add({
        action: 'change_usage',
        performedBy: 'admin',
        targetUserId: userId,
        timestamp: new Date(),
        source: 'admin',
        details: {
          from: currentUsage,
          to: usage
        }
      })
      console.log('✅ 監査ログに記録しました')
    } catch (auditError) {
      console.error('❌ 監査ログ記録エラー:', auditError)
      // 監査ログエラーは警告として扱う
    }

    return NextResponse.json({ 
      success: true,
      message: '利用形態を正常に変更しました',
      data: {
        userId,
        from: currentUsage,
        to: usage
      }
    })

  } catch (error: any) {
    console.error('❌ 利用形態変更エラー:', error)
    return NextResponse.json(
      { 
        success: false,
        error: '利用形態変更に失敗しました',
        details: error.message 
      },
      { status: 500 }
    )
  }
}
