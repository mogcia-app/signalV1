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
    const yourToken = await requireAdmin(idToken)

    // 2. リクエストボディの取得
    const { email, displayName } = await req.json()
    
    if (!email || !displayName) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
    }

    // 3. 指定されたメールアドレスのユーザーが存在するかチェック
    let userRecord
    try {
      userRecord = await adminAuth.getUserByEmail(email)
    } catch (error: any) {
      if (error.code === 'auth/user-not-found') {
        return NextResponse.json({ error: 'user_not_found', message: '指定されたメールアドレスのユーザーが見つかりません' }, { status: 404 })
      }
      throw error
    }

    // 4. 既に管理者かチェック
    const existingUserDoc = await adminDb.collection('users').doc(userRecord.uid).get()
    if (existingUserDoc.exists) {
      const existingData = existingUserDoc.data()
      if (existingData?.role === 'admin') {
        // 既に管理者の場合は、情報を更新して成功レスポンスを返す
        await adminDb.collection('users').doc(userRecord.uid).update({
          displayName: displayName,
          updatedAt: new Date(),
          updatedBy: yourToken.uid
        })
        
        return NextResponse.json({
          success: true,
          message: 'このユーザーは既に管理者として登録されています。表示名を更新しました。',
          uid: userRecord.uid,
          email: userRecord.email
        })
      }
    }

    // 5. 管理者権限を付与
    await adminAuth.setCustomUserClaims(userRecord.uid, {
      isAdmin: true,
      role: 'admin',
      addedBy: yourToken.uid,
      addedAt: Date.now()
    })

    // 6. Firestoreに管理者情報を保存
    await adminDb.collection('users').doc(userRecord.uid).set({
      email: userRecord.email,
      displayName: displayName,
      role: 'admin',
      status: 'active',
      addedBy: yourToken.uid,
      addedAt: new Date(),
      isFirstLogin: false,
      lastPasswordChange: userRecord.metadata.lastSignInTime ? new Date(userRecord.metadata.lastSignInTime) : null,
      uid: userRecord.uid
    }, { merge: true })

    // 7. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'existing_user_promoted_to_admin',
      targetUser: userRecord.uid,
      performedBy: yourToken.uid,
      details: {
        email: userRecord.email,
        displayName: displayName,
        ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      },
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '既存ユーザーが管理者として登録されました',
      uid: userRecord.uid,
      email: userRecord.email
    })

  } catch (error: any) {
    console.error('既存ユーザー管理者登録エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: '管理者登録に失敗しました' },
      { status: 500 }
    )
  }
}
