import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('開発環境: 認証をスキップします')
    } else {
      // 認証確認
      const authHeader = req.headers.get('Authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
      }

      const idToken = authHeader.slice(7)
      const decodedToken = await adminAuth.verifyIdToken(idToken)
      
      // ユーザーまたは管理者権限をチェック
      if (decodedToken.role && decodedToken.role !== 'user' && decodedToken.role !== 'admin') {
        return NextResponse.json({ 
          error: 'User access required', 
          details: {
            currentRole: decodedToken.role,
            availableClaims: Object.keys(decodedToken)
          }
        }, { status: 403 })
      }
    }
    // ガイド一覧を取得（公開されたガイドのみ）
    const guidesQuery = await adminDb
      .collection('guides')
      .where('published', '==', true)
      .orderBy('createdAt', 'desc')
      .limit(50)
      .get()

    const guides = guidesQuery.docs.map(doc => {
      const data = doc.data()
      return {
        id: doc.id,
        title: data.title || '無題のガイド',
        thumbnail: data.thumbnail || null,
        createdAt: data.createdAt?.toDate()?.toISOString() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate()?.toISOString() || new Date().toISOString(),
        status: data.published ? 'published' : 'draft',
        author: {
          uid: data.createdBy || 'unknown',
          displayName: '管理者',
          email: 'admin@example.com'
        }
      }
    })

    console.log('Found guides:', guides.length)
    return NextResponse.json({ guides })

  } catch (error: any) {
    console.error('Guides list fetch error:', error)
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Token expired' }, { status: 401 })
    }
    
    if (error.code === 'auth/invalid-id-token') {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch guides', 
        message: error.message,
        code: error.code,
        details: error.toString()
      },
      { status: 500 }
    )
  }
}
