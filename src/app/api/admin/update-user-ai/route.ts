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
    const { userId, aiProfiles } = await req.json()
    
    if (!userId || !aiProfiles) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
    }

    // 3. 更新対象の利用者が存在するかチェック
    const userDoc = await adminDb.collection('users').doc(userId).get()
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'user_not_found' }, { status: 404 })
    }

    const userData = userDoc.data()
    if (userData?.role === 'admin') {
      return NextResponse.json({ error: 'cannot_edit_admin' }, { status: 400 })
    }

    // 4. AI設定の更新データを準備
    const updateData = {
      aiProfiles: aiProfiles,
      updatedAt: new Date(),
      updatedBy: yourToken.uid
    }

    // 5. Firestoreの更新
    await adminDb.collection('users').doc(userId).update(updateData)

    // 6. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'user_ai_updated',
      targetUser: userId,
      performedBy: yourToken.uid,
      details: {
        previousAIProfiles: userData.aiProfiles || {},
        newAIProfiles: aiProfiles,
        ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      },
      timestamp: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'AI設定が正常に更新されました'
    })

  } catch (error: any) {
    console.error('AI設定更新エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'AI設定の更新に失敗しました' },
      { status: 500 }
    )
  }
}

