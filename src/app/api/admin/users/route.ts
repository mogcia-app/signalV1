// app/api/admin/users/route.ts
// 管理者: 利用者登録（Auth作成 → /users に plan/mode(solo|team)/sns を保存）

import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

// Admin SDK を使うので Node ランタイムを明示
export const runtime = 'nodejs'
// キャッシュさせない（お好み）
export const dynamic = 'force-dynamic'

// 管理者チェック（IDトークンに isAdmin があるか）
async function requireAdmin(req: NextRequest) {
  // 開発環境では認証をスキップ
  // 開発環境でも認証を要求
  console.log('認証チェックを実行します')

  const authz = req.headers.get('authorization') || ''
  const token = authz.startsWith('Bearer ') ? authz.slice(7) : null
  if (!token) return { error: 'missing_token' as const }
  const decoded = await adminAuth.verifyIdToken(token)
  if (decoded.role !== 'admin') return { error: 'forbidden' as const }
  return { uid: decoded.uid }
}

const BodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  plan: z.enum(['trial', 'annual']),
  usage: z.enum(['solo', 'team']),
  sns: z.array(z.enum(['instagram', 'x', 'tiktok', 'youtube'])).min(1),
})

export async function POST(req: NextRequest) {
  try {
    const gate = await requireAdmin(req)
    if ('error' in gate) {
      const code = gate.error === 'forbidden' ? 403 : 401
      return NextResponse.json({ error: gate.error }, { status: code })
    }

    const body = await req.json()
    const parsed = BodySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'bad_request', details: parsed.error.format() },
        { status: 400 }
      )
    }
    const { email, password, plan, usage, sns } = parsed.data

    // Auth ユーザー作成
    const u = await adminAuth.createUser({
      email,
      password,
      emailVerified: false,
      disabled: false,
    })

    // Firestore プロファイル作成
    await adminDb.collection('users').doc(u.uid).set({
      email,
      plan,
      usage,
      sns,
      status: 'active',
      createdAt: FieldValue.serverTimestamp(), // ← ここがポイント
    })

    return NextResponse.json({ ok: true, uid: u.uid })
  } catch (e: any) {
    // firebase-admin の典型的なエラーもここでまとめて返す
    return NextResponse.json(
      { error: 'internal', message: e?.message ?? String(e) },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    // 1. あなたの認証確認（IDトークン）
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }

    const idToken = authHeader.slice(7)
    const yourToken = await adminAuth.verifyIdToken(idToken)
    if (yourToken.role !== 'admin') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }

    // 2. クエリパラメータの取得
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const status = searchParams.get('status') || 'all'
    const plan = searchParams.get('plan') || 'all'
    const usage = searchParams.get('usage') || 'all'

    // 3. Firestoreから利用者一覧を取得
    // 管理者を除外（roleフィールドがない場合は一般ユーザーとして扱う）
    let usersQuery = adminDb.collection('users')

    // フィルタリング
    if (status !== 'all') {
      usersQuery = usersQuery.where('status', '==', status)
    }
    if (plan !== 'all') {
      usersQuery = usersQuery.where('plan', '==', plan)
    }
    if (usage !== 'all') {
      usersQuery = usersQuery.where('usage', '==', usage)
    }

    // 全ユーザーを取得（ソートは後でJavaScript側で行う）
    const snapshot = await usersQuery.get()

    // 4. データの整形とフィルタリング
    const allUsers = []
    for (const doc of snapshot.docs) {
      const userData = doc.data()
      
      // 管理者を除外（roleがadminの場合はスキップ）
      if (userData.role === 'admin') {
        continue
      }
      
      allUsers.push({
        uid: doc.id,
        email: userData.email,
        displayName: userData.displayName,
        plan: userData.plan,
        usage: userData.usage,
        sns: userData.sns,
        status: userData.status,
        addedAt: userData.addedAt?.toDate?.() || userData.createdAt?.toDate?.() || userData.addedAt || userData.createdAt,
        lastLoginAt: userData.lastLoginAt?.toDate?.() || userData.lastLoginAt,
        teamInfo: userData.teamInfo || null,
        addedBy: userData.addedBy,
        aiProfiles: userData.aiProfiles || {}
      })
    }

    // 5. 日付でソート（新しい順）
    allUsers.sort((a, b) => {
      const dateA = a.addedAt ? new Date(a.addedAt).getTime() : 0
      const dateB = b.addedAt ? new Date(b.addedAt).getTime() : 0
      return dateB - dateA
    })

    // 6. ページネーション
    const total = allUsers.length
    const offset = (page - 1) * limit
    const users = allUsers.slice(offset, offset + limit)

    return NextResponse.json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })

  } catch (error: any) {
    console.error('利用者一覧取得エラー:', error)
    return NextResponse.json(
      { error: 'internal_error', message: '利用者一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}