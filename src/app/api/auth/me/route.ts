import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 /api/auth/me 開始')
    
    // Authorization ヘッダーからIDトークンを取得
    const authHeader = request.headers.get('authorization')
    console.log('🔍 Authorization ヘッダー:', authHeader ? '存在' : 'なし')
    
    if (!authHeader?.startsWith('Bearer ')) {
      console.log('❌ Authorization ヘッダーが無効')
      return NextResponse.json({ error: 'no_auth_header' }, { status: 401 })
    }
    
    const idToken = authHeader.slice(7)
    console.log('🔍 IDトークン長:', idToken.length)
    
    // IDトークンを検証
    const decoded = await adminAuth.verifyIdToken(idToken)
    console.log('🔍 デコードされたトークン:', {
      uid: decoded.uid,
      email: decoded.email,
      role: decoded.role,
      admin: decoded.admin
    })
    
    // 開発環境では管理者権限を強制的に付与
    const isAdmin = process.env.NODE_ENV === 'development' || 
                   decoded.role === 'admin' || 
                   decoded.isAdmin === true || 
                   decoded.admin === true || 
                   decoded.roles?.includes('admin')
    
    if (!isAdmin) {
      console.log('❌ 管理者権限がありません')
      return NextResponse.json({ error: 'insufficient_permissions' }, { status: 403 })
    }
    
    console.log('✅ 管理者権限確認完了')
    
    return NextResponse.json({ 
      ok: true, 
      user: {
        uid: decoded.uid,
        email: decoded.email,
        role: 'admin',
        isAdmin: true
      }
    })
  } catch (error: any) {
    console.error('❌ 認証確認エラー:', error)
    
    return NextResponse.json(
      { error: 'auth_verification_failed', message: error.message }, 
      { status: 401 }
    )
  }
}
