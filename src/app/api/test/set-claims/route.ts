import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  // 開発環境のみ許可
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ error: 'Not allowed in production' }, { status: 403 })
  }

  try {
    const { email, role } = await req.json()
    
    if (!email || !role) {
      return NextResponse.json({ error: 'Email and role are required' }, { status: 400 })
    }
    
    if (!['admin', 'user'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role. Must be "admin" or "user"' }, { status: 400 })
    }
    
    // ユーザーを取得
    const userRecord = await adminAuth.getUserByEmail(email)
    
    // Custom Claims を設定
    await adminAuth.setCustomUserClaims(userRecord.uid, { 
      role,
      isAdmin: role === 'admin',
      isUser: role === 'user'
    })
    
    console.log(`Test: Custom claims set for ${email} -> role: ${role}`)
    
    return NextResponse.json({ 
      success: true, 
      message: `Role ${role} set for ${email}`,
      uid: userRecord.uid
    })
    
  } catch (error) {
    console.error('Test custom claims error:', error)
    return NextResponse.json(
      { error: 'Failed to set custom claims' },
      { status: 500 }
    )
  }
}
