import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function POST(req: NextRequest) {
  try {
    // 1. あなたの認証確認（IDトークン）
    const { idToken, userData } = await req.json()
    
    if (!idToken || !userData) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
    }

    // 2. あなたの管理者権限確認
    const yourToken = await adminAuth.verifyIdToken(idToken)
    if (yourToken.role !== 'admin') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }

    // 3. 入力データの検証
    const {
      email,
      displayName,
      temporaryPassword,
      plan,
      usage,
      sns,
      teamInfo,
      aiProfiles
    } = userData

    if (!email || !displayName || !temporaryPassword || !plan || !usage || !sns || sns.length === 0) {
      return NextResponse.json({ error: 'invalid_data', message: '必須項目が不足しています' }, { status: 400 })
    }

    // 4. メールアドレスの重複チェック
    try {
      const existingUser = await adminAuth.getUserByEmail(email)
      if (existingUser) {
        return NextResponse.json({ 
          error: 'email_already_exists', 
          message: 'このメールアドレスは既に使用されています' 
        }, { status: 400 })
      }
    } catch (e: any) {
      if (e?.errorInfo?.code !== 'auth/user-not-found') {
        throw e
      }
      // ユーザーが見つからない場合は新規作成可能
    }

    // 5. Firebase Authでユーザー作成
    const userRecord = await adminAuth.createUser({
      email,
      password: temporaryPassword,
      displayName,
      emailVerified: false,
      disabled: false,
    })

    // 6. 利用者権限付与（管理者ではない）
    await adminAuth.setCustomUserClaims(userRecord.uid, { 
      isAdmin: false,
      isUser: true,
      role: 'user',
      plan,
      usage,
      sns,
      addedBy: yourToken.uid,
      addedAt: Date.now()
    })

    // 7. Firestoreに利用者情報保存
    const userDoc = {
      email,
      displayName,
      role: 'user', // 利用者として明示的に設定
      plan,
      usage,
      sns,
      status: 'active',
      addedBy: yourToken.uid,
      addedAt: FieldValue.serverTimestamp(),
      lastLoginAt: null,
      isFirstLogin: true,
      lastPasswordChange: FieldValue.serverTimestamp(),
      // AI設定を直接メインドキュメントに保存
      aiProfiles: aiProfiles || {}
    }

    // チーム情報がある場合は追加
    if (usage === 'team' && teamInfo) {
      userDoc.teamInfo = {
        teamName: teamInfo.teamName,
        teamSize: teamInfo.teamSize,
        // 将来的な拡張用（コメントアウト）
        // members: teamInfo.members || []
      }
    }

    await adminDb.collection('users').doc(userRecord.uid).set(userDoc)

    // 9. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'user_registered',
      performedBy: yourToken.uid,
      targetUser: userRecord.uid,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        email,
        displayName,
        plan,
        usage,
        sns,
        teamInfo: usage === 'team' ? teamInfo : null,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    // 10. 成功レスポンス
    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
      message: '利用者登録が完了しました',
      loginInfo: {
        email,
        temporaryPassword,
        loginUrl: `/tool/login` // 後で実装予定
      }
    })

  } catch (error: any) {
    console.error('利用者登録エラー:', error)
    
    // Firebase Authのエラーハンドリング
    if (error.code === 'auth/invalid-password') {
      return NextResponse.json(
        { error: 'invalid_password', message: 'パスワードが要件を満たしていません' },
        { status: 400 }
      )
    }
    
    if (error.code === 'auth/email-already-exists') {
      return NextResponse.json(
        { error: 'email_already_exists', message: 'このメールアドレスは既に使用されています' },
        { status: 400 }
      )
    }

    if (error.code === 'auth/invalid-email') {
      return NextResponse.json(
        { error: 'invalid_email', message: 'メールアドレスの形式が正しくありません' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'internal_error', message: '利用者登録に失敗しました' },
      { status: 500 }
    )
  }
}
