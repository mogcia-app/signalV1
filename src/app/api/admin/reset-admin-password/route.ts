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

// セキュアなパスワード生成
function generateSecurePassword(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
  let password = ''
  for (let i = 0; i < 12; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return password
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
    const { adminUid } = await req.json()
    
    if (!adminUid) {
      return NextResponse.json({ error: 'missing_admin_uid' }, { status: 400 })
    }

    // 3. 更新対象の管理者が存在するかチェック
    const adminDoc = await adminDb.collection('users').doc(adminUid).get()
    if (!adminDoc.exists) {
      return NextResponse.json({ error: 'admin_not_found' }, { status: 404 })
    }

    const adminData = adminDoc.data()
    if (adminData?.role !== 'admin') {
      return NextResponse.json({ error: 'not_admin' }, { status: 400 })
    }

    // 4. 新しいパスワードを生成
    const newPassword = generateSecurePassword()

    // 5. Firebase Authでパスワードを更新
    try {
      await adminAuth.updateUser(adminUid, {
        password: newPassword
      })
    } catch (error) {
      console.error('Firebase Authパスワード更新エラー:', error)
      return NextResponse.json(
        { error: 'password_update_failed', message: 'パスワードの更新に失敗しました' },
        { status: 500 }
      )
    }

    // 6. Firestoreの更新
    await adminDb.collection('users').doc(adminUid).update({
      lastPasswordChange: new Date(),
      updatedAt: new Date(),
      updatedBy: yourToken.uid,
      isFirstLogin: true // パスワードリセット後は初回ログイン扱い
    })

    // 7. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'admin_password_reset',
      targetUser: adminUid,
      performedBy: yourToken.uid,
      details: {
        adminEmail: adminData.email,
        adminDisplayName: adminData.displayName,
        ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      },
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'パスワードが正常にリセットされました',
      newPassword: newPassword
    })

  } catch (error: any) {
    console.error('管理者パスワードリセットエラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'パスワードのリセットに失敗しました' },
      { status: 500 }
    )
  }
}

