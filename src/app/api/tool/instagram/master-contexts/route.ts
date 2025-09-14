import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { getUserMasterContexts } from '../../../../../../packages/firestore/masterContext'

export async function GET(request: NextRequest) {
  try {
    console.log('📚 マスターコンテキスト履歴取得リクエスト')

    // 認証確認
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Authorization required' }, { status: 401 })
    }

    const idToken = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    // クエリパラメータの取得
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') as 'active' | 'archived' | null
    const limit = parseInt(searchParams.get('limit') || '20')

    // マスターコンテキスト取得（Instagram固定）
    const contexts = await getUserMasterContexts(userId, 'instagram', status || undefined)
    
    // 制限数でカット
    const limitedContexts = contexts.slice(0, limit)

    // 統計情報の計算
    const stats = {
      totalStrategies: contexts.length,
      activeStrategies: contexts.filter(c => c.status === 'active').length,
      archivedStrategies: contexts.filter(c => c.status === 'archived').length,
      successPatterns: new Set(contexts.map(c => c.planData?.goalCategory).filter(Boolean)).size,
      averageFollowerGain: (() => {
        if (contexts.length === 0) return 0;
        const validContexts = contexts.filter(c => {
          const gain = c.planData?.followerGain || 0;
          return gain > 0 && gain <= 100000; // 0より大きく10万以下の現実的な値のみ
        });
        if (validContexts.length === 0) return 0;
        const totalGain = validContexts.reduce((sum, c) => sum + (c.planData?.followerGain || 0), 0);
        return Math.round(totalGain / validContexts.length);
      })(),
      // 実際の成果の平均（実績データがある場合）
      averageActualGain: (() => {
        const contextsWithActual = contexts.filter(c => 
          c.performance?.actualFollowerGain && c.performance.actualFollowerGain > 0
        );
        if (contextsWithActual.length === 0) return null;
        const totalActual = contextsWithActual.reduce((sum, c) => sum + (c.performance?.actualFollowerGain || 0), 0);
        return Math.round(totalActual / contextsWithActual.length);
      })(),
      // 新しい統計情報
      totalKeywords: contexts.reduce((sum, c) => sum + (c.searchMetadata?.searchKeywords?.length || 0), 0),
      averageSuccessRate: contexts.length > 0
        ? Math.round(contexts.reduce((sum, c) => sum + (c.performance?.successRate || 0), 0) / contexts.length)
        : 0,
      completedStrategies: contexts.filter(c => c.performance?.completionRate === 100).length,
      categoryCounts: contexts.reduce((acc, c) => {
        if (c.planData?.goalCategory) {
          acc[c.planData.goalCategory] = (acc[c.planData.goalCategory] || 0) + 1
        }
        return acc
      }, {} as Record<string, number>)
    }

    console.log('✅ マスターコンテキスト取得成功:', {
      userId,
      count: limitedContexts.length,
      stats
    })

    return NextResponse.json({
      success: true,
      contexts: limitedContexts,
      stats,
      count: limitedContexts.length
    })

  } catch (error) {
    console.error('❌ マスターコンテキスト取得エラー:', error)
    return NextResponse.json(
      { 
        error: 'Failed to get master contexts',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
