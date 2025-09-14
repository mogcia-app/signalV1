import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import jwt from 'jsonwebtoken'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface AccessTokenPayload {
  type: 'admin_access'
  teamId: string
  sns: string
  accessMode: 'view' | 'demo'
  adminUid: string
  adminEmail: string
  iat: number
  exp: number
}

export async function POST(req: NextRequest) {
  try {
    // 管理者認証
    const authHeader = req.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 })
    }

    const idToken = authHeader.slice(7)
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    
    // 管理者権限チェック
    if (decodedToken.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { teamId, sns, accessMode, expiresIn = 3600 } = await req.json()

    if (!teamId || !sns || !accessMode) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 })
    }

    // チームの存在確認
    const teamDoc = await adminDb.collection('teams').doc(teamId).get()
    if (!teamDoc.exists) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 })
    }

    const teamData = teamDoc.data()
    
    // チームのSNS契約確認
    if (!teamData?.sns || !teamData.sns.includes(sns)) {
      return NextResponse.json({ error: 'SNS not available for this team' }, { status: 400 })
    }

    // アクセストークンを生成
    const payload: AccessTokenPayload = {
      type: 'admin_access',
      teamId,
      sns,
      accessMode,
      adminUid: decodedToken.uid,
      adminEmail: decodedToken.email || '',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + expiresIn
    }

    const accessToken = jwt.sign(payload, process.env.JWT_SECRET || 'fallback-secret-for-development')

    // アクセスログを記録
    await adminDb.collection('admin_access_logs').add({
      adminUid: decodedToken.uid,
      adminEmail: decodedToken.email,
      teamId,
      teamName: teamData.teamName,
      sns,
      accessMode,
      accessToken,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + expiresIn * 1000),
      status: 'active'
    })

    return NextResponse.json({
      success: true,
      accessToken,
      expiresIn,
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
      teamInfo: {
        teamId,
        teamName: teamData.teamName,
        sns,
        accessMode
      }
    })

  } catch (error: any) {
    console.error('Access token generation error:', error)
    
    if (error.code === 'auth/id-token-expired') {
      return NextResponse.json({ error: 'Token expired' }, { status: 401 })
    }
    
    return NextResponse.json(
      { error: 'Failed to generate access token', message: error.message },
      { status: 500 }
    )
  }
}
