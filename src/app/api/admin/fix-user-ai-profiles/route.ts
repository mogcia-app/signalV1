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

    // 2. aiProfilesフィールドが存在しない利用者を検索
    const snapshot = await adminDb.collection('users')
      .where('role', '==', 'user')
      .get()

    if (snapshot.empty) {
      return NextResponse.json({ 
        success: true, 
        message: '修正対象の利用者がいません',
        fixedCount: 0 
      })
    }

    let fixedCount = 0
    const batch = adminDb.batch()

    for (const doc of snapshot.docs) {
      const userData = doc.data()
      
      // aiProfilesフィールドが存在しない、または空の場合
      if (!userData.aiProfiles || Object.keys(userData.aiProfiles).length === 0) {
        // SNSに基づいてデフォルトのAI設定を作成
        const defaultAIProfiles: any = {}
        
        if (userData.sns && Array.isArray(userData.sns)) {
          userData.sns.forEach((sns: string) => {
            defaultAIProfiles[sns] = {
              businessType: '',
              targetAudience: '',
              contentStrategy: '',
              painPoints: '',
              teamStructure: '',
              goals: ''
            }
          })
        }

        batch.update(doc.ref, {
          aiProfiles: defaultAIProfiles,
          updatedAt: new Date(),
          updatedBy: yourToken.uid
        })
        fixedCount++
      }
    }

    if (fixedCount > 0) {
      await batch.commit()
    }

    return NextResponse.json({ 
      success: true, 
      message: `${fixedCount}件の利用者データのAI設定を修正しました`,
      fixedCount 
    })

  } catch (error: any) {
    console.error('AI設定修正エラー:', error)
    
    if (error.message === '管理者権限が必要です') {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 })
    }
    
    if (error.message === '認証に失敗しました') {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }

    return NextResponse.json(
      { error: 'internal_error', message: 'AI設定の修正に失敗しました' },
      { status: 500 }
    )
  }
}

