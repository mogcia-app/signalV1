import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminAuth, adminDb } from '@/lib/firebase/admin'

// 管理者権限チェック
async function requireAdmin(idToken: string) {
  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    if (decodedToken.role !== 'admin') {
      throw new Error('管理者権限が必要です')
    }
    return decodedToken
  } catch (error) {
    throw new Error('認証に失敗しました')
  }
}

export async function POST(req: NextRequest) {
  try {
    // 1. 認証確認（IDトークン）
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }
    const idToken = authHeader.slice(7)
    await requireAdmin(idToken)

    // 2. roleフィールドが設定されていないユーザーを検索
    const snapshot = await adminDb.collection('users')
      .where('role', '==', null)
      .get()

    if (snapshot.empty) {
      return NextResponse.json({
        success: true,
        message: '修正が必要なユーザーはいません',
        fixedCount: 0
      })
    }

    // 3. 各ユーザーのroleフィールドを設定
    let fixedCount = 0
    const batch = adminDb.batch()

    for (const doc of snapshot.docs) {
      const userData = doc.data()
      
      // 管理者かどうかを判定（roleカスタムクレームで判定）
      let role = 'user' // デフォルトは利用者
      
      try {
        const userRecord = await adminAuth.getUser(doc.id)
        if (userRecord.customClaims?.role === 'admin') {
          role = 'admin'
        }
      } catch (error) {
        console.error(`ユーザー ${doc.id} のカスタムクレーム取得エラー:`, error)
        // エラーの場合は利用者として扱う
      }

      // roleフィールドを更新
      batch.update(doc.ref, { role })
      fixedCount++
    }

    // 4. バッチ更新を実行
    await batch.commit()

    return NextResponse.json({
      success: true,
      message: `${fixedCount}件のユーザーデータを修正しました`,
      fixedCount
    })

  } catch (error: any) {
    console.error('ユーザーロール修正エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'ユーザーロールの修正に失敗しました' },
      { status: 500 }
    )
  }
}

