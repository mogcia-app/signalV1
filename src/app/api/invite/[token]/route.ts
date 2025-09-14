import { NextRequest, NextResponse } from 'next/server'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
import { adminDb } from '@/lib/firebase/admin'

const toDate = (v: any): Date | null => {
  if (!v) return null
  if (typeof v?.toDate === 'function') return v.toDate()
  if (v instanceof Date) return v
  const d = new Date(v)
  return isNaN(d.getTime()) ? null : d
}

export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await ctx.params
    if (!token) {
      return NextResponse.json({ error: 'missing_token' }, { status: 400 })
    }
    // 32byte hex 想定（必要なければ削除）
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return NextResponse.json({ error: 'invalid_token' }, { status: 400 })
    }

    // 1. 招待情報
    const snap = await adminDb.collection('invites').doc(token).get()
    if (!snap.exists) {
      return NextResponse.json({ error: 'invalid_token' }, { status: 404 })
    }
    const inv = snap.data()!

    // 2. 期限
    const expiresAt = toDate(inv.expiresAt)
    if (!expiresAt) {
      return NextResponse.json({ error: 'invalid_invite' }, { status: 400 })
    }
    if (expiresAt < new Date()) {
      return NextResponse.json({ error: 'token_expired' }, { status: 410 })
    }

    // 3. ステータス
    if (inv.status !== 'pending') {
      return NextResponse.json({ error: 'token_already_used' }, { status: 410 })
    }

    // 4. 最小限の情報だけ返す
    const responseData = {
      email: inv.email,
      displayName: inv.displayName ?? '',
      plan: inv.plan ?? 'basic',
      usage: inv.usage ?? 'individual',
      sns: inv.sns ?? [],
      // teamInfo: inv.teamInfo, // 必要なら残す
      expiresAt: expiresAt.toISOString(),
    }

    const res = NextResponse.json(responseData)
    res.headers.set('Cache-Control', 'no-store')
    res.headers.set('X-Robots-Tag', 'noindex')
    return res
  } catch (e) {
    console.error('招待情報取得エラー:', e)
    return NextResponse.json(
      { error: 'internal_error', message: '招待情報の取得に失敗しました' },
      { status: 500 }
    )
  }
}