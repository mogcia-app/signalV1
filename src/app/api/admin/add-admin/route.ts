import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

// Admin SDK を使うので Node ランタイムを明示
export const runtime = 'nodejs'
// キャッシュさせない
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    // 1. あなたの認証確認（IDトークン）
    const { idToken, newAdminData } = await req.json()
    
    if (!idToken || !newAdminData) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
    }

    // 2. あなたの管理者権限確認
    const yourToken = await adminAuth.verifyIdToken(idToken)
    if (yourToken.role !== 'admin') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }

    // 3. 新しい管理者アカウント作成
    const { email, displayName, temporaryPassword } = newAdminData

    // 4. Firebase Authでユーザー作成
    const userRecord = await adminAuth.createUser({
      email,
      password: temporaryPassword,
      displayName,
      emailVerified: false,
      disabled: false,
    })

    // 5. 管理者権限付与
    await adminAuth.setCustomUserClaims(userRecord.uid, { 
      role: 'admin',
      addedBy: yourToken.uid,
      addedAt: Date.now()
    })

    // 6. Firestoreに管理者情報保存
    await adminDb.collection('users').doc(userRecord.uid).set({
      email,
      displayName,
      role: 'admin',
      status: 'active',
      addedBy: yourToken.uid,
      addedAt: FieldValue.serverTimestamp(),
      isFirstLogin: true,
      lastPasswordChange: FieldValue.serverTimestamp(),
    })

    // 7. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'admin_added',
      performedBy: yourToken.uid,
      targetUser: userRecord.uid,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        email,
        displayName,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      email: userRecord.email,
      message: '管理者アカウントが正常に作成されました'
    })

  } catch (error: any) {
    console.error('管理者追加エラー:', error)
    
    // Firebase Authのエラーハンドリング
    if (error.code === 'auth/email-already-exists') {
      return NextResponse.json(
        { error: 'email_already_exists', message: 'このメールアドレスは既に使用されています' },
        { status: 400 }
      )
    }
    
    if (error.code === 'auth/invalid-password') {
      return NextResponse.json(
        { error: 'invalid_password', message: 'パスワードが要件を満たしていません' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'internal_error', message: '管理者アカウントの作成に失敗しました' },
      { status: 500 }
    )
  }
}
