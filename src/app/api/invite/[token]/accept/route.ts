import { NextRequest, NextResponse } from 'next/server'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { adminDb, adminAuth } from '@/lib/firebase/admin'

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await ctx.params
    
    if (!token) {
      return NextResponse.json({ error: 'missing_token' }, { status: 400 })
    }

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json({ error: 'invalid_token' }, { status: 400 })
    }

    const body = await req.json()
    const { password } = body

    if (!password || password.length < 8) {
      return NextResponse.json({ error: 'invalid_password' }, { status: 400 })
    }

    // 招待情報を取得
    const inviteSnap = await adminDb.collection('invites').doc(token).get()
    if (!inviteSnap.exists) {
      return NextResponse.json({ error: 'invalid_token' }, { status: 404 })
    }

    const invite = inviteSnap.data()!
    
    // 期限チェック
    const toDate = (v: any): Date | null => {
      if (!v) return null
      if (typeof v?.toDate === 'function') return v.toDate()
      if (v instanceof Date) return v
      const d = new Date(v)
      return isNaN(d.getTime()) ? null : d
    }

    const expiresAt = toDate(invite.expiresAt)
    if (!expiresAt || expiresAt < new Date()) {
      return NextResponse.json({ error: 'token_expired' }, { status: 410 })
    }

    if (invite.status !== 'pending') {
      return NextResponse.json({ error: 'token_already_used' }, { status: 410 })
    }

    // ユーザーアカウントを作成
    const userRecord = await adminAuth.createUser({
      email: invite.email,
      password: password,
      displayName: invite.displayName || '',
      emailVerified: true,
    })

    // カスタムクレームを設定
    await adminAuth.setCustomUserClaims(userRecord.uid, {
      plan: invite.plan || 'basic',
      usage: invite.usage || 'individual',
      sns: invite.sns || [],
      role: 'user',
    })

    // 招待レコードを更新
    await adminDb.collection('invites').doc(token).update({
      status: 'accepted',
      acceptedAt: new Date(),
      acceptedBy: userRecord.uid,
    })

    // ユーザープロフィールを作成
    await adminDb.collection('users').doc(userRecord.uid).set({
      email: invite.email,
      displayName: invite.displayName || '',
      plan: invite.plan || 'basic',
      usage: invite.usage || 'individual',
      sns: invite.sns || [],
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    return NextResponse.json({ 
      success: true, 
      message: 'アカウントが正常に作成されました',
      userId: userRecord.uid 
    })

  } catch (error: any) {
    console.error('招待受理エラー:', error)
    
    if (error.code === 'auth/email-already-exists') {
      return NextResponse.json({ 
        error: 'email_already_exists', 
        message: 'このメールアドレスは既に使用されています' 
      }, { status: 409 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'アカウント作成に失敗しました' },
      { status: 500 }
    )
  }
}
