import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// AI設定取得
export async function GET(request: NextRequest) {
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
    // AI設定ドキュメントを取得（存在しない場合はデフォルト値を返す）
    const settingsDoc = await adminDb.collection('ai_settings').doc('global').get()
    
    if (settingsDoc.exists) {
      return NextResponse.json(settingsDoc.data())
    } else {
      // デフォルト設定を返す
      return NextResponse.json({
        model: 'gpt-4',
        temperature: 0.7,
        maxTokens: 2000,
        targetUsers: 'all',
        dailyLimit: 100,
        enabledFeatures: {
          analysis: true,
          contentGeneration: true,
          optimization: true
        },
        lastUpdated: new Date().toISOString()
      })
    }
  } catch (error) {
    console.error('Error fetching AI settings:', error)
    return NextResponse.json(
      { error: 'AI設定の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// AI設定更新
export async function PUT(request: NextRequest) {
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
    const { model, temperature, maxTokens, targetUsers, dailyLimit, enabledFeatures } = body
    
    const settingsData = {
      model: model || 'gpt-4',
      temperature: temperature || 0.7,
      maxTokens: maxTokens || 2000,
      targetUsers: targetUsers || 'all',
      dailyLimit: dailyLimit || 100,
      enabledFeatures: enabledFeatures || {
        analysis: true,
        contentGeneration: true,
        optimization: true
      },
      lastUpdated: new Date(),
      updatedBy: decodedToken.uid
    }
    
    // AI設定を保存
    await adminDb.collection('ai_settings').doc('global').set(settingsData, { merge: true })
    
    // 監査ログ記録
    await adminDb.collection('audit_logs').add({
      action: 'ai_settings_updated',
      performedBy: decodedToken.uid,
      timestamp: new Date(),
      details: {
        settings: settingsData,
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown'
      },
      resourceType: 'ai_settings',
      resourceId: 'global',
      severity: 'medium',
      source: 'admin'
    })
    
    return NextResponse.json({
      success: true,
      message: 'AI設定を更新しました',
      settings: settingsData
    })
  } catch (error) {
    console.error('Error updating AI settings:', error)
    return NextResponse.json(
      { error: 'AI設定の更新に失敗しました' },
      { status: 500 }
    )
  }
}
