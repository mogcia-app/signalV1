import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// テスト用: 既存のユーザーにadmin権限を付与
export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 })
    }
    
    // ユーザーを検索
    const userRecord = await adminAuth.getUserByEmail(email)
    
    // admin権限を付与（Firebaseカスタムクレーム）
    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: 'admin'
    })
    
    // Firestoreドキュメントにもroleフィールドを追加
    await adminDb.collection('users').doc(userRecord.uid).update({
      role: 'admin'
    })
    
    return NextResponse.json({
      success: true,
      message: 'Admin role assigned successfully',
      user: {
        uid: userRecord.uid,
        email: userRecord.email
      }
    })
  } catch (error: any) {
    console.error('Admin role assignment error:', error)
    return NextResponse.json(
      { error: 'Failed to assign admin role', details: error.message },
      { status: 500 }
    )
  }
}
