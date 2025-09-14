import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

// 管理者権限チェック
async function requireAdmin(idToken: string) {
  // 開発環境では認証をスキップ
  if (process.env.NODE_ENV === 'development') {
    return {
      uid: 'dev-admin',
      email: 'admin@example.com',
      isAdmin: true,
      admin: true,
      roles: ['admin'],
      teamId: 'dev-team'
    }
  }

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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    // 1. 認証確認（IDトークン）
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }
    const idToken = authHeader.slice(7)
    await requireAdmin(idToken)

    const { userId } = await params

    // 2. 利用者情報を取得
    const userDoc = await adminDb.collection('users').doc(userId).get()
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'user_not_found' }, { status: 404 })
    }

    const userData = userDoc.data()
    
    // 3. 管理者は除外
    if (userData?.role === 'admin') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }

    // 4. データを整形して返す
    const user = {
      uid: userId,
      ...userData,
      addedAt: userData.addedAt?.toDate?.() || userData.addedAt,
      lastLoginAt: userData.lastLoginAt?.toDate?.() || userData.lastLoginAt,
      lastPasswordChange: userData.lastPasswordChange?.toDate?.() || userData.lastPasswordChange,
      updatedAt: userData.updatedAt?.toDate?.() || userData.updatedAt
    }

    return NextResponse.json({
      success: true,
      user
    })

  } catch (error: any) {
    console.error('User fetch error:', error)
    return NextResponse.json(
      { error: 'internal', message: error.message },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    // 1. 認証確認（IDトークン）
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }
    const idToken = authHeader.slice(7)
    const adminToken = await requireAdmin(idToken)

    const { userId } = await params

    console.log('🔍 ユーザー削除開始:', { userId, adminId: adminToken.uid })

    // 2. 削除対象ユーザーの存在確認
    const userDoc = await adminDb.collection('users').doc(userId).get()
    
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'user_not_found' }, { status: 404 })
    }

    const userData = userDoc.data()
    
    // 3. 管理者は削除不可
    if (userData?.role === 'admin') {
      return NextResponse.json({ error: 'forbidden', message: '管理者は削除できません' }, { status: 403 })
    }

    // 4. Firebase Authからユーザーを削除
    try {
      await adminAuth.deleteUser(userId)
      console.log('✅ Firebase Auth ユーザー削除成功:', userId)
    } catch (authError: any) {
      // ユーザーが存在しない場合は続行
      if (authError.code !== 'auth/user-not-found') {
        console.error('❌ Firebase Auth ユーザー削除エラー:', authError)
        throw authError
      }
      console.log('⚠️ Firebase Auth ユーザーが存在しません（既に削除済み）:', userId)
    }

    // 5. Firestoreからユーザーデータを削除
    await adminDb.collection('users').doc(userId).delete()
    console.log('✅ Firestore ユーザーデータ削除成功:', userId)

    // 6. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'user_deleted',
      performedBy: adminToken.uid,
      targetUser: userId,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        email: userData?.email,
        displayName: userData?.displayName,
        plan: userData?.plan,
        usage: userData?.usage,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    console.log('✅ ユーザー削除完了:', userId)

    return NextResponse.json({
      success: true,
      message: 'ユーザーが正常に削除されました',
      deletedUserId: userId
    })

  } catch (error: any) {
    console.error('❌ ユーザー削除エラー:', error)
    return NextResponse.json(
      { error: 'internal', message: error.message },
      { status: 500 }
    )
  }
}