import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'
import crypto from 'crypto'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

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

    // 5. 招待トークンを生成
    const inviteToken = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7日間有効
    
    // 6. 一時パスワードを生成
    const tempPassword = generateRandomPassword(8)

    // 7. 招待情報を保存
    const inviteDoc = {
      type: usage === 'team' ? 'team_invite' : 'solo_invite',
      email,
      displayName,
      plan,
      usage,
      sns,
      teamInfo: usage === 'team' ? teamInfo : null,
      aiProfiles: aiProfiles || {},
      inviteToken,
      expiresAt,
      tempPassword,
      status: 'pending',
      invitedBy: yourToken.uid,
      invitedAt: FieldValue.serverTimestamp(),
      usedAt: null
    }

    await adminDb.collection('invites').doc(inviteToken).set(inviteDoc)

    // 8. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'user_invited',
      performedBy: yourToken.uid,
      targetEmail: email,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        email,
        displayName,
        plan,
        usage,
        sns,
        teamInfo: usage === 'team' ? teamInfo : null,
        inviteToken,
        expiresAt,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    // 9. 招待リンクを生成
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const inviteUrl = `${baseUrl}/invite/${inviteToken}`

    // 10. 成功レスポンス
    return NextResponse.json({
      success: true,
      email,
      displayName,
      plan,
      usage,
      teamName: usage === 'team' ? teamInfo?.teamName : null,
      message: `${usage === 'team' ? 'チーム' : 'ソロ'}利用の招待が完了しました`,
      inviteUrl,
      tempPassword,
      expiresAt: expiresAt.toISOString()
    })

  } catch (error: any) {
    console.error('ユーザー招待エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'ユーザー招待に失敗しました', details: error.message },
      { status: 500 }
    )
  }
}