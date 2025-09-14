import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { email, uid } = await req.json()
    
    if (!email && !uid) {
      return NextResponse.json({ error: 'Email or UID is required' }, { status: 400 })
    }

    let targetUid = uid
    
    // UIDが提供されていない場合は、メールアドレスからUIDを取得
    if (!targetUid && email) {
      try {
        const userRecord = await adminAuth.getUserByEmail(email)
        targetUid = userRecord.uid
      } catch (error) {
        console.error('User not found by email:', error)
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
    }

    // 管理者権限を付与
    await adminAuth.setCustomUserClaims(targetUid, {
      role: 'admin',
      admin: true,
      addedAt: Date.now()
    })

    // Firestoreに管理者情報を保存/更新
    await adminDb.collection('users').doc(targetUid).set({
      role: 'admin',
      status: 'active',
      addedAt: new Date(),
      isAdmin: true
    }, { merge: true })

    console.log(`✅ Admin role set for user: ${targetUid}`)

    return NextResponse.json({
      success: true,
      message: 'Admin role set successfully',
      uid: targetUid
    })

  } catch (error) {
    console.error('Error setting admin role:', error)
    return NextResponse.json(
      { error: 'Failed to set admin role' },
      { status: 500 }
    )
  }
}
