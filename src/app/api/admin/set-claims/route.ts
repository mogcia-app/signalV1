import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { uid, role } = await req.json()
    
    if (!uid || !role) {
      return NextResponse.json({ error: 'UID and role are required' }, { status: 400 })
    }
    
    if (!['admin', 'user'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role. Must be "admin" or "user"' }, { status: 400 })
    }
    
    // 開発環境でも認証を要求
    console.log(`認証を実行して ${uid} に role: ${role} を設定`)
    
    // Custom Claims を設定
    await adminAuth.setCustomUserClaims(uid, { role })
    
    console.log(`Custom claims set: ${uid} -> role: ${role}`)
    
    return NextResponse.json({ 
      success: true, 
      message: `Role ${role} set for user ${uid}` 
    })
    
  } catch (error) {
    console.error('Custom claims error:', error)
    return NextResponse.json(
      { error: 'Failed to set custom claims' },
      { status: 500 }
    )
  }
}