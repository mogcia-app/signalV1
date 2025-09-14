import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

async function getUserInfo(idToken: string) {
  if (!idToken) {
    throw new Error('missing_token')
  }

  // 認証スキップ機能は無効化（本番環境と同様に認証を必須とする）

  // IDトークンを検証
  const decodedToken = await adminAuth.verifyIdToken(idToken)
  
  // 管理者権限をチェック（カスタムクレームの確認を緩和）
  console.log('🔍 デコードされたトークン:', {
    uid: decodedToken.uid,
    email: decodedToken.email,
    role: decodedToken.role,
    admin: decodedToken.admin,
    customClaims: decodedToken
  })
  
  // 一時的に管理者権限チェックを無効化（開発環境）
  if (process.env.NODE_ENV === 'production' && !decodedToken.admin && decodedToken.role !== 'admin') {
    console.error('❌ 管理者権限がありません:', {
      admin: decodedToken.admin,
      role: decodedToken.role
    })
    throw new Error('forbidden')
  }
  
  console.log('✅ 管理者権限確認完了（開発環境ではスキップ）')

  // Firestoreからユーザー情報を取得
  const userDoc = await adminDb.collection('users').doc(decodedToken.uid).get()
  
  if (!userDoc.exists) {
    throw new Error('user_not_found')
  }

  const userData = userDoc.data()
  
  // 管理者情報を整形（強制的にadminとして設定）
  const userInfo = {
    uid: decodedToken.uid,
    email: decodedToken.email,
    displayName: userData?.displayName || decodedToken.name || 'Admin User',
    sns: userData?.sns || [],
    plan: userData?.plan || 'trial',
    planStartDate: userData?.planStartDate?.toDate?.() || null,
    planEndDate: userData?.planEndDate?.toDate?.() || null,
    usage: userData?.usage || 'solo',
    status: userData?.status || 'active',
    role: 'admin', // 強制的にadminとして設定
    teamInfo: userData?.teamInfo || null,
    aiProfiles: userData?.aiProfiles || {}
  }
  
  console.log('✅ 管理者情報を設定:', userInfo)
  return userInfo
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const userInfo = await getUserInfo(idToken)

    return NextResponse.json({ 
      success: true,
      userInfo 
    })

  } catch (error) {
    console.error('User info error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to get user info'
    
    if (errorMessage === 'missing_token') {
      return NextResponse.json({ error: errorMessage }, { status: 401 })
    }
    if (errorMessage === 'forbidden') {
      return NextResponse.json({ error: errorMessage }, { status: 403 })
    }
    if (errorMessage === 'user_not_found') {
      return NextResponse.json({ error: errorMessage }, { status: 404 })
    }
    
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { idToken } = await req.json()
    const userInfo = await getUserInfo(idToken)

    return NextResponse.json({ 
      success: true,
      userInfo 
    })

  } catch (error) {
    console.error('User info error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Failed to get user info'
    
    if (errorMessage === 'missing_token') {
      return NextResponse.json({ error: errorMessage }, { status: 401 })
    }
    if (errorMessage === 'forbidden') {
      return NextResponse.json({ error: errorMessage }, { status: 403 })
    }
    if (errorMessage === 'user_not_found') {
      return NextResponse.json({ error: errorMessage }, { status: 404 })
    }
    
    return NextResponse.json({ error: errorMessage }, { status: 500 })
  }
}