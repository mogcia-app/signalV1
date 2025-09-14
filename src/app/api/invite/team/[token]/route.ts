import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 招待情報を取得
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params

    if (!token) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 400 })
    }

    // 招待情報を取得
    const inviteDoc = await adminDb.collection('team_invites').doc(token).get()
    
    if (!inviteDoc.exists) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 404 })
    }

    const inviteData = inviteDoc.data()
    
    // 有効期限チェック
    if (inviteData?.expiresAt?.toDate() < new Date()) {
      return NextResponse.json({ error: 'Invitation expired' }, { status: 400 })
    }

    // 既に使用済みかチェック
    if (inviteData?.status === 'used') {
      return NextResponse.json({ error: 'Invitation already used' }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      invite: {
        teamName: inviteData.teamName,
        email: inviteData.email,
        displayName: inviteData.displayName,
        role: inviteData.role,
        plan: inviteData.plan,
        sns: inviteData.sns,
        tempPassword: inviteData.tempPassword,
        expiresAt: inviteData.expiresAt?.toDate()?.toISOString()
      }
    })

  } catch (error: any) {
    console.error('Team invite fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch invitation', message: error.message },
      { status: 500 }
    )
  }
}

// 招待を受け入れてアカウント作成
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params
    const { password } = await req.json()

    if (!token || !password) {
      return NextResponse.json({ error: 'Missing token or password' }, { status: 400 })
    }

    if (password.length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 })
    }

    // 招待情報を取得
    const inviteDoc = await adminDb.collection('team_invites').doc(token).get()
    
    if (!inviteDoc.exists) {
      return NextResponse.json({ error: 'Invalid or expired invitation' }, { status: 404 })
    }

    const inviteData = inviteDoc.data()
    
    // 有効期限チェック
    if (inviteData?.expiresAt?.toDate() < new Date()) {
      return NextResponse.json({ error: 'Invitation expired' }, { status: 400 })
    }

    // 既に使用済みかチェック
    if (inviteData?.status === 'used') {
      return NextResponse.json({ error: 'Invitation already used' }, { status: 400 })
    }

    // Firebase Authでユーザー作成
    const userRecord = await adminAuth.createUser({
      email: inviteData.email,
      password: password,
      displayName: inviteData.displayName,
      emailVerified: false,
      disabled: false,
    })

    // ユーザー権限付与
    await adminAuth.setCustomUserClaims(userRecord.uid, { 
      role: 'user',
      plan: inviteData.plan,
      usage: 'team',
      sns: inviteData.sns,
      teamId: inviteData.teamId,
      teamRole: inviteData.role,
      addedBy: inviteData.invitedBy,
      addedAt: Date.now()
    })

    // Firestoreにユーザー情報保存
    const userDoc = {
      email: inviteData.email,
      displayName: inviteData.displayName,
      role: 'user',
      plan: inviteData.plan,
      usage: 'team',
      sns: inviteData.sns,
      status: 'active',
      addedBy: inviteData.invitedBy,
      addedAt: FieldValue.serverTimestamp(),
      lastLoginAt: null,
      isFirstLogin: true,
      lastPasswordChange: FieldValue.serverTimestamp(),
      aiProfiles: inviteData.aiProfiles || {},
      teamInfo: {
        teamName: inviteData.teamName,
        teamId: inviteData.teamId,
        role: inviteData.role,
        joinedAt: FieldValue.serverTimestamp()
      }
    }

    await adminDb.collection('users').doc(userRecord.uid).set(userDoc)

    // チームのメンバー数を更新
    const teamDoc = await adminDb.collection('users').doc(inviteData.teamId).get()
    if (teamDoc.exists) {
      const teamData = teamDoc.data()
      const currentSize = teamData?.teamInfo?.teamSize || 1
      await adminDb.collection('users').doc(inviteData.teamId).update({
        'teamInfo.teamSize': currentSize + 1,
        updatedAt: FieldValue.serverTimestamp()
      })
    }

    // 招待情報を更新（使用済みに）
    await adminDb.collection('team_invites').doc(token).update({
      status: 'used',
      usedAt: FieldValue.serverTimestamp(),
      userId: userRecord.uid
    })

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'team_member_registered',
      performedBy: userRecord.uid,
      targetUser: userRecord.uid,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        teamId: inviteData.teamId,
        teamName: inviteData.teamName,
        email: inviteData.email,
        displayName: inviteData.displayName,
        role: inviteData.role,
        inviteToken: token,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    return NextResponse.json({
      success: true,
      uid: userRecord.uid,
      email: userRecord.email,
      displayName: userRecord.displayName,
      teamName: inviteData.teamName,
      role: inviteData.role,
      message: 'チームメンバーとして登録が完了しました'
    })

  } catch (error: any) {
    console.error('Team invite acceptance error:', error)
    
    return NextResponse.json(
      { error: 'Failed to accept invitation', message: error.message },
      { status: 500 }
    )
  }
}
