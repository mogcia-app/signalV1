import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase-admin'
import { adminDb } from '@/lib/firebase/admin'

// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('[admins] 開発環境: 認証をスキップします')
    } else {
      // 認証チェック
      const authHeader = req.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }

      const idToken = authHeader.split('Bearer ')[1]
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (!decodedToken.role || decodedToken.role !== 'admin') {
          return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
        }
      } catch (error) {
        console.error('Token verification failed:', error)
        return NextResponse.json({ error: '認証に失敗しました' }, { status: 401 })
      }
    }

    try {
      // Firestoreから管理者一覧を取得
      const snapshot = await adminDb.collection('users')
        .where('role', '==', 'admin')
        .orderBy('addedAt', 'desc')
        .get()

      // データの整形
      const admins = []
      for (const doc of snapshot.docs) {
        const adminData = doc.data()
        admins.push({
          uid: doc.id,
          email: adminData.email,
          displayName: adminData.displayName,
          role: adminData.role,
          status: adminData.status,
          addedAt: adminData.addedAt?.toDate?.() || adminData.addedAt,
          lastLoginAt: adminData.lastLoginAt?.toDate?.() || adminData.lastLoginAt,
          addedBy: adminData.addedBy
        })
      }

      return NextResponse.json({
        success: true,
        admins,
        total: admins.length
      })
    } catch (error) {
      console.error('Error fetching admins:', error)
      return NextResponse.json({ error: '管理者一覧の取得に失敗しました' }, { status: 500 })
    }
  } catch (error) {
    console.error('Admins API error:', error)
    return NextResponse.json({ error: 'サーバーエラーが発生しました' }, { status: 500 })
  }
}

