import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    const body = await req.json()
    const { postId, analysisResult, userSatisfaction, timestamp } = body

    if (!postId || !analysisResult) {
      return NextResponse.json({ error: '必要なデータが不足しています' }, { status: 400 })
    }

    // 分析結果を保存
    const analysisData = {
      postId,
      userId,
      analysisResult,
      userSatisfaction: userSatisfaction || null,
      timestamp: timestamp || new Date().toISOString(),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const docRef = await adminDb.collection('instagram_analysis_results').add(analysisData)

    // 投稿データも更新（分析済みフラグを追加）
    const postRef = adminDb.collection('instagram_posts').doc(postId)
    await postRef.update({
      isAnalyzed: true,
      analysisResult: analysisResult,
      lastAnalyzedAt: new Date()
    })

    // 監査ログ記録
    try {
      await adminDb.collection('audit_logs').add({
        action: 'tool_analysis_result_saved',
        performedBy: userId,
        timestamp: new Date(),
        details: {
          postId,
          analysisResultId: docRef.id,
          userSatisfaction,
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'instagram_analysis',
        resourceId: docRef.id,
        severity: 'low',
        source: 'tool'
      })
    } catch (auditError) {
      console.warn('監査ログ記録に失敗:', auditError)
      // 監査ログの失敗はアプリケーションの動作を妨げない
    }

    return NextResponse.json({ 
      success: true, 
      message: '分析結果を保存しました',
      data: analysisData
    })

  } catch (error) {
    console.error('分析結果保存エラー:', error)
    return NextResponse.json({ 
      error: '分析結果の保存に失敗しました' 
    }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const token = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(token)
    const userId = decodedToken.uid

    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month') || new Date().toISOString().slice(0, 7) // YYYY-MM

    // 指定された月の分析結果を取得
    const startDate = new Date(`${month}-01`)
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0)

    const snapshot = await adminDb
      .collection('instagram_analysis_results')
      .where('userId', '==', userId)
      .where('createdAt', '>=', startDate)
      .where('createdAt', '<=', endDate)
      .orderBy('createdAt', 'desc')
      .get()

    const analysisResults = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))

    return NextResponse.json({ 
      success: true, 
      data: analysisResults 
    })

  } catch (error) {
    console.error('分析結果取得エラー:', error)
    return NextResponse.json({ 
      error: '分析結果の取得に失敗しました' 
    }, { status: 500 })
  }
}
