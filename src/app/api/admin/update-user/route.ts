import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function PUT(req: NextRequest) {
  try {
    // 1. あなたの認証確認（IDトークン）
    const { idToken, userId, updateData } = await req.json()
    
    if (!idToken || !userId || !updateData) {
      return NextResponse.json({ error: 'missing_data' }, { status: 400 })
    }

    // 2. あなたの管理者権限確認
    const yourToken = await adminAuth.verifyIdToken(idToken)
    if (yourToken.role !== 'admin') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }

    // 3. 更新対象ユーザーの存在確認
    const userDoc = await adminDb.collection('users').doc(userId).get()
    if (!userDoc.exists) {
      return NextResponse.json({ error: 'user_not_found', message: 'ユーザーが見つかりません' }, { status: 404 })
    }

    const currentData = userDoc.data()

    // 4. 更新データの構築
    const {
      displayName,
      plan,
      usage,
      sns,
      teamInfo,
      aiProfiles
    } = updateData

    // プラン期間の再計算（プランが変更された場合）
    let planStartDate = currentData?.planStartDate
    let planEndDate = currentData?.planEndDate

    if (plan && plan !== currentData?.plan) {
      // プランが変更された場合は期間を再計算
      planStartDate = FieldValue.serverTimestamp()
      const newEndDate = new Date()
      
      if (plan === 'trial') {
        // 14日間のお試し
        newEndDate.setDate(newEndDate.getDate() + 14)
      } else if (plan === 'annual') {
        // 1年契約
        newEndDate.setFullYear(newEndDate.getFullYear() + 1)
      }
      
      planEndDate = newEndDate
    }

    // 5. Firestoreでユーザー情報を更新
    const updateDoc: any = {
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: yourToken.uid
    }

    if (displayName !== undefined) updateDoc.displayName = displayName
    if (plan !== undefined) {
      updateDoc.plan = plan
      updateDoc.planStartDate = planStartDate
      updateDoc.planEndDate = planEndDate
    }
    if (usage !== undefined) updateDoc.usage = usage
    if (sns !== undefined) updateDoc.sns = sns
    if (teamInfo !== undefined) updateDoc.teamInfo = usage === 'team' ? teamInfo : null
    if (aiProfiles !== undefined) updateDoc.aiProfiles = aiProfiles

    await adminDb.collection('users').doc(userId).update(updateDoc)

    // 6. Firebase Authの表示名も更新（必要に応じて）
    if (displayName && displayName !== currentData?.displayName) {
      try {
        await adminAuth.updateUser(userId, { displayName })
      } catch (authError) {
        console.warn('Firebase Auth表示名更新に失敗:', authError)
        // Firebase Authの更新が失敗してもFirestoreの更新は成功とする
      }
    }

    // 7. 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'user_updated',
      performedBy: yourToken.uid,
      targetUserId: userId,
      timestamp: FieldValue.serverTimestamp(),
      details: {
        changes: updateData,
        ipAddress: req.headers.get('x-forwarded-for') || 'unknown'
      }
    })

    // 8. 成功レスポンス
    return NextResponse.json({
      success: true,
      message: 'ユーザー情報が更新されました',
      userId
    })

  } catch (error: any) {
    console.error('ユーザー更新エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'ユーザー更新に失敗しました', details: error.message },
      { status: 500 }
    )
  }
}