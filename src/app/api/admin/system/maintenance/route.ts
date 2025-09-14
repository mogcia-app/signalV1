import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export async function POST(request: NextRequest) {
  try {
    // 認証確認
    const authHeader = request.headers.get('Authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const idToken = authHeader.slice(7)
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    
    if (decodedToken.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { enabled, message, estimatedEndTime } = body

    if (typeof enabled !== 'boolean') {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }
    // メンテナンスモードの設定を保存
    const maintenanceData: any = {
      enabled,
      updatedAt: new Date(),
      updatedBy: decodedToken.uid
    }

    if (message) {
      maintenanceData.message = message
    }

    if (estimatedEndTime) {
      maintenanceData.estimatedEndTime = new Date(estimatedEndTime)
    }

    await adminDb.collection('system_settings').doc('maintenance').set(maintenanceData, { merge: true })

    // 監査ログに記録
    await adminDb.collection('audit_logs').add({
      action: 'maintenance_mode_toggle',
      userId: decodedToken.uid,
      userEmail: decodedToken.email,
      details: {
        enabled,
        message: message || null,
        estimatedEndTime: estimatedEndTime || null,
        timestamp: new Date()
      },
      timestamp: new Date()
    })

    return NextResponse.json({ 
      success: true, 
      message: `メンテナンスモードを${enabled ? '有効' : '無効'}にしました` 
    })
  } catch (error) {
    console.error('Error toggling maintenance mode:', error)
    return NextResponse.json(
      { error: 'メンテナンスモードの切り替えに失敗しました' },
      { status: 500 }
    )
  }
}
