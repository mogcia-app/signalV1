import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 認証確認
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('Missing authorization header')
      return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    }

    const idToken = authHeader.slice(7)
    console.log('Verifying token for guide fetch, length:', idToken.length)
    
    let decodedToken
    try {
      decodedToken = await adminAuth.verifyIdToken(idToken)
      console.log('Token verification successful for guide fetch')
    } catch (tokenError: any) {
      console.error('Token verification failed for guide fetch:', tokenError)
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }
    
    console.log('Decoded token for guide fetch:', { 
      uid: decodedToken.uid, 
      role: decodedToken.role
    })
    
    // カスタムクレームの詳細確認
    console.log('All custom claims for guide fetch:', decodedToken)
    console.log('Role check for guide fetch - decodedToken.role:', decodedToken.role, 'type:', typeof decodedToken.role)
    
    // 一時的に権限チェックを緩和（デバッグ用）
    if (decodedToken.role && decodedToken.role !== 'user' && decodedToken.role !== 'admin') {
      console.log('User access required for guide fetch, role:', decodedToken.role)
      return NextResponse.json({ 
        error: 'User access required', 
        details: {
          currentRole: decodedToken.role,
          availableClaims: Object.keys(decodedToken)
        }
      }, { status: 403 })
    }

    const guideId = params.id
    console.log('Fetching guide:', guideId)

    // ガイドを取得（公開されたガイドのみ）
    const guideDoc = await adminDb.collection('guides').doc(guideId).get()
    
    if (!guideDoc.exists) {
      console.log('Guide not found:', guideId)
      return NextResponse.json({ error: 'Guide not found' }, { status: 404 })
    }

    const guideData = guideDoc.data()
    console.log('Guide found:', { id: guideId, title: guideData?.title, published: guideData?.published })

    // 公開されていないガイドはアクセス不可
    if (!guideData?.published) {
      console.log('Guide not published:', guideId)
      return NextResponse.json({ error: 'Guide not published' }, { status: 403 })
    }

    // ガイドの詳細情報を構築
    const guide = {
      id: guideDoc.id,
      title: guideData?.title || '無題のガイド',
      content: guideData?.content || [],
      thumbnail: guideData?.thumbnail || null,
      createdAt: guideData?.createdAt?.toDate()?.toISOString() || new Date().toISOString(),
      updatedAt: guideData?.updatedAt?.toDate()?.toISOString() || new Date().toISOString(),
      status: guideData?.published ? 'published' : 'draft',
      author: {
        uid: guideData?.createdBy || 'unknown',
        displayName: '管理者',
        email: 'admin@example.com'
      }
    }

    console.log('Returning guide:', { id: guide.id, title: guide.title })
    return NextResponse.json({ guide })

  } catch (error: any) {
    console.error('Guide fetch error:', error)
    console.error('Error details:', {
      code: error.code,
      message: error.message,
      stack: error.stack
    })
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Token expired' }, { status: 401 })
    }
    
    if (error.code === 'auth/invalid-id-token') {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch guide', 
        message: error.message,
        code: error.code,
        details: error.toString()
      },
      { status: 500 }
    )
  }
}
