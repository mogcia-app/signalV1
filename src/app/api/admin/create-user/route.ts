import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'
import crypto from 'crypto'

// ランダムパスワード生成関数
function generateRandomPassword(length = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
}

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
      plan,
      usage,
      sns,
      teamInfo,
      aiProfiles
    } = userData

    if (!email || !displayName || !plan || !usage || !sns || sns.length === 0) {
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

    // 5. ランダムパスワード生成
    const randomPassword = generateRandomPassword(8)

    // 6. Firebase Authでユーザー作成
    const userRecord = await adminAuth.createUser({
      email,
      password: randomPassword,
      displayName,
      emailVerified: true // 開発用なのでメール確認をスキップ
    })

    // 7. プラン期間の計算
    const planStartDate = new Date()
    let planEndDate = new Date()
    
    if (plan === 'trial') {
      // 14日間のお試し
      planEndDate.setDate(planStartDate.getDate() + 14)
    } else if (plan === 'annual') {
      // 1年契約
      planEndDate.setFullYear(planStartDate.getFullYear() + 1)
    }

    // 8. Firestoreにユーザー情報を保存
    const userDoc = {
      email,
      displayName,
      plan,
      planStartDate: FieldValue.serverTimestamp(),
      planEndDate: planEndDate,
      usage,
      sns,
      teamInfo: usage === 'team' ? teamInfo : null,
      aiProfiles: aiProfiles || {},
      status: 'active',
      addedBy: yourToken.uid,
      addedAt: FieldValue.serverTimestamp(),
      lastLoginAt: null
    }

    await adminDb.collection('users').doc(userRecord.uid).set(userDoc)

    // 9. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'user_created',
      performedBy: yourToken.uid,
      targetUserId: userRecord.uid,
      targetEmail: email,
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

    // 10. 成功レスポンス（パスワードを含む）
    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      email,
      displayName,
      password: randomPassword, // 開発用なのでパスワードを返す
      message: 'ユーザーアカウントが作成されました',
      loginInfo: {
        email,
        password: randomPassword
      }
    })

  } catch (error: any) {
    console.error('ユーザー作成エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'ユーザー作成に失敗しました', details: error.message },
      { status: 500 }
    )
  }
}
