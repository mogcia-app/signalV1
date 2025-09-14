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

interface TeamInviteData {
  teamId: string
  email: string
  displayName: string
  role: 'admin' | 'member'
}

export async function POST(req: NextRequest) {
  try {
    // 1. あなたの認証確認（IDトークン）
    const { idToken, teamId, email, displayName, role = 'member' } = await req.json()
    
    if (!idToken || !teamId || !email || !displayName) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
    }

    // 2. あなたの管理者権限確認
    const yourToken = await adminAuth.verifyIdToken(idToken)
    if (yourToken.role !== 'admin') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }

    // チーム情報を取得
    const teamDoc = await adminDb.collection('users').doc(teamId).get()
    if (!teamDoc.exists) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    const teamData = teamDoc.data()
    if (teamData?.usage !== 'team') {
      return NextResponse.json({ error: 'Not a team account' }, { status: 400 })
    }

    // メールアドレスの重複チェック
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
    }

    // 招待トークンを生成
    const inviteToken = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7日間有効
    
    // 一時パスワードを生成
    const tempPassword = generateRandomPassword(8)

    // チーム招待情報を保存
    const inviteDoc = {
      type: 'team_invite',
      teamId,
      teamName: teamData.teamInfo?.teamName,
      email,
      displayName,
      role,
      plan: teamData.plan,
      sns: teamData.sns,
      aiProfiles: teamData.aiProfiles || {},
      inviteToken,
      expiresAt,
      tempPassword,
      status: 'pending',
      invitedBy: yourToken.uid,
      invitedAt: FieldValue.serverTimestamp(),
      usedAt: null
    }

    await adminDb.collection('team_invites').doc(inviteToken).set(inviteDoc)

    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'team_member_invited',
      performedBy: yourToken.uid,
      targetEmail: email,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        teamId,
        teamName: teamData.teamInfo?.teamName,
        email,
        displayName,
        role,
        inviteToken,
        expiresAt,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    // 招待リンクを生成
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'
    const inviteUrl = `${baseUrl}/invite/team/${inviteToken}`

    return NextResponse.json({
      success: true,
      email,
      displayName,
      role,
      teamName: teamData.teamInfo?.teamName,
      message: 'チームメンバーの招待が完了しました',
      inviteUrl,
      tempPassword,
      expiresAt: expiresAt.toISOString()
    })

  } catch (error: any) {
    console.error('Team member invite error:', error)
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Token expired' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to invite team member', message: error.message },
      { status: 500 }
    )
  }
}
