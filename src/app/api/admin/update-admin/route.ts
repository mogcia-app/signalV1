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

export async function PUT(req: NextRequest) {
  try {
    // 1. 認証確認（IDトークン）
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }
    const idToken = authHeader.slice(7)
    const yourToken = await requireAdmin(idToken)

    // 2. リクエストボディの取得
    const { adminUid, updates } = await req.json()
    
    if (!adminUid || !updates) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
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

    // 4. 更新データの準備
    const updateData: any = {}
    
    if (updates.displayName !== undefined) {
      updateData.displayName = updates.displayName
    }
    
    if (updates.email !== undefined) {
      updateData.email = updates.email
    }
    
    if (updates.status !== undefined) {
      updateData.status = updates.status
    }

    updateData.updatedAt = new Date()
    updateData.updatedBy = yourToken.uid

    // 5. Firestoreの更新
    await adminDb.collection('users').doc(adminUid).update(updateData)

    // 6. メールアドレスが変更された場合、Firebase Authも更新
    if (updates.email && updates.email !== adminData.email) {
      try {
        await adminAuth.updateUser(adminUid, {
          email: updates.email
        })
      } catch (error) {
        console.error('Firebase Auth更新エラー:', error)
        // Firestoreの更新は成功しているので、警告のみ
      }
    }

    // 7. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'admin_updated',
      targetUser: adminUid,
      performedBy: yourToken.uid,
      details: {
        previousData: {
          displayName: adminData.displayName,
          email: adminData.email,
          status: adminData.status
        },
        newData: updateData,
        ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      },
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: '管理者情報が正常に更新されました'
    })

  } catch (error: any) {
    console.error('管理者更新エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: '管理者情報の更新に失敗しました' },
      { status: 500 }
    )
  }
}

