import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function POST(req: NextRequest) {
  try {
    const { inviteToken, password } = await req.json()
    
    if (!inviteToken || !password) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'password_too_short' }, { status: 400 })
    }

    // 1. 招待情報を取得
    const inviteDoc = await adminDb.collection('invites').doc(inviteToken).get()
    
    if (!inviteDoc.exists) {
      return NextResponse.json({ error: 'invalid_token' }, { status: 400 })
    }

    const inviteData = inviteDoc.data()
    
    // 2. 有効期限チェック
    if (inviteData?.expiresAt?.toDate() < new Date()) {
      return NextResponse.json({ error: 'token_expired' }, { status: 400 })
    }

    // 3. 既に使用済みかチェック
    if (inviteData?.status === 'used') {
      return NextResponse.json({ error: 'token_already_used' }, { status: 400 })
    }

    // 4. Firebase Authでユーザー作成
    const userRecord = await adminAuth.createUser({
      email: inviteData.email,
      password: password,
      displayName: inviteData.displayName,
      emailVerified: false,
      disabled: false,
    })

    // 5. 利用者権限付与
    const customClaims: any = {
      role: 'user',
      plan: inviteData.plan,
      usage: inviteData.usage,
      sns: inviteData.sns,
      addedBy: inviteData.invitedBy,
      addedAt: Date.now()
    }

    // チーム利用の場合はチーム情報を追加
    if (inviteData.usage === 'team' && inviteData.teamInfo) {
      customClaims.teamId = inviteData.teamInfo.teamId
      customClaims.teamRole = inviteData.role || 'member'
    }

    await adminAuth.setCustomUserClaims(userRecord.uid, customClaims)

    // 6. Firestoreに利用者情報保存
    const userDoc = {
      email: inviteData.email,
      displayName: inviteData.displayName,
      role: 'user',
      plan: inviteData.plan,
      usage: inviteData.usage,
      sns: inviteData.sns,
      status: 'active',
      addedBy: inviteData.invitedBy,
      addedAt: FieldValue.serverTimestamp(),
      lastLoginAt: null,
      isFirstLogin: true,
      lastPasswordChange: FieldValue.serverTimestamp(),
      aiProfiles: inviteData.aiProfiles || {}
    }

    // チーム情報がある場合は追加
    if (inviteData.usage === 'team' && inviteData.teamInfo) {
      userDoc.teamInfo = {
        teamName: inviteData.teamInfo.teamName,
        teamSize: inviteData.teamInfo.teamSize,
        teamId: inviteData.teamInfo.teamId,
        role: inviteData.role || 'member',
        joinedAt: FieldValue.serverTimestamp()
      }
    }

    await adminDb.collection('users').doc(userRecord.uid).set(userDoc)

    // 7. 招待情報を更新（使用済みに）
    await adminDb.collection('invites').doc(inviteToken).update({
      status: 'used',
      usedAt: FieldValue.serverTimestamp(),
      userId: userRecord.uid
    })

    // 8. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'user_registered_via_invite',
      performedBy: userRecord.uid,
      targetUser: userRecord.uid,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        email: inviteData.email,
        displayName: inviteData.displayName,
        plan: inviteData.plan,
        usage: inviteData.usage,
        sns: inviteData.sns,
        teamInfo: inviteData.usage === 'team' ? inviteData.teamInfo : null,
        inviteToken,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    // 9. 成功レスポンス
    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
      message: 'アカウント登録が完了しました'
    })

  } catch (error: any) {
    console.error('招待受諾エラー:', error)
    
    return NextResponse.json(
      { error: 'internal_error', message: 'アカウント登録に失敗しました' },
      { status: 500 }
    )
  }
}
