import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { getUserMasterContexts } from '../../../../../../packages/firestore/masterContext'
import { generateEmbedding, cosineSimilarity, generateSearchText } from '../../../../../../packages/ai/embeddings'
import { MasterPlanContext } from '../../../../../../packages/schemas/masterContext'

interface SimilarStrategyRequest {
  query: string
  topK?: number
  minSimilarity?: number
  excludeContextIds?: string[]
}

interface SimilarStrategyResult {
  context: MasterPlanContext
  similarity: number
  matchedKeywords: string[]
  relevanceReason: string
}

export async function POST(request: NextRequest) {
  try {
    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    const body: SimilarStrategyRequest = await request.json()
    const { 
      query, 
      topK = 5, 
      minSimilarity = 0.7,
      excludeContextIds = []
    } = body

    if (!query || query.trim().length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Query is required' 
      }, { status: 400 })
    }

    console.log('🔍 類似戦略検索開始:', { userId, query: query.slice(0, 50), topK, minSimilarity })

    // 1. クエリをベクトル化
    const queryEmbedding = await generateEmbedding(query)
    console.log('✅ クエリベクトル化完了:', queryEmbedding.embedding.length, '次元')

    // 2. ユーザーの全マスターコンテキストを取得
    const allContexts = await getUserMasterContexts(userId, 'instagram')
    console.log('📊 取得コンテキスト数:', allContexts.length)

    // 3. Embeddingがあるコンテキストのみフィルタ
    const contextsWithEmbedding = allContexts.filter(context => 
      context.searchMetadata?.embedding && 
      context.searchMetadata.embedding.length > 0 &&
      !excludeContextIds.includes(context.id)
    )
    console.log('🧠 Embedding対象:', contextsWithEmbedding.length, '件')

    if (contextsWithEmbedding.length === 0) {
      return NextResponse.json({
        success: true,
        results: [],
        message: 'No contexts with embeddings found',
        stats: {
          totalContexts: allContexts.length,
          withEmbedding: 0,
          searched: 0,
          found: 0
        }
      })
    }

    // 4. 類似度計算
    const similarities: Array<{
      context: MasterPlanContext
      similarity: number
    }> = []

    for (const context of contextsWithEmbedding) {
      try {
        const contextEmbedding = context.searchMetadata!.embedding!
        const similarity = cosineSimilarity(queryEmbedding.embedding, contextEmbedding)
        
        if (similarity >= minSimilarity) {
          similarities.push({ context, similarity })
        }
      } catch (error) {
        console.error('⚠️ 類似度計算エラー:', context.id, error)
      }
    }

    // 5. 類似度順にソート
    similarities.sort((a, b) => b.similarity - a.similarity)

    // 6. 上位K件を取得
    const topSimilarities = similarities.slice(0, topK)

    // 7. 結果を詳細化
    const results: SimilarStrategyResult[] = topSimilarities.map(({ context, similarity }) => {
      // キーワードマッチング分析
      const queryKeywords = extractKeywords(query.toLowerCase())
      const contextKeywords = context.searchMetadata?.searchKeywords?.map(k => k.toLowerCase()) || []
      const matchedKeywords = queryKeywords.filter(qk => 
        contextKeywords.some(ck => ck.includes(qk) || qk.includes(ck))
      )

      // 関連性の理由を生成
      const relevanceReason = generateRelevanceReason(context, similarity, matchedKeywords)

      return {
        context,
        similarity: Math.round(similarity * 10000) / 10000, // 小数点4桁まで
        matchedKeywords,
        relevanceReason
      }
    })

    console.log('✅ 類似戦略検索完了:', results.length, '件見つかりました')

    return NextResponse.json({
      success: true,
      results,
      query,
      stats: {
        totalContexts: allContexts.length,
        withEmbedding: contextsWithEmbedding.length,
        searched: contextsWithEmbedding.length,
        found: results.length,
        averageSimilarity: results.length > 0 
          ? Math.round((results.reduce((sum, r) => sum + r.similarity, 0) / results.length) * 10000) / 10000
          : 0
      }
    })

  } catch (error) {
    console.error('❌ 類似戦略検索エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Internal server error' 
    }, { status: 500 })
  }
}

/**
 * テキストからキーワードを抽出（簡易版）
 */
function extractKeywords(text: string): string[] {
  // 日本語と英語のキーワードを抽出
  const keywords: string[] = []
  
  // カタカナ・ひらがな・漢字
  const japaneseMatches = text.match(/[ァ-ヶー]+|[あ-ん]+|[一-龯]+/g)
  if (japaneseMatches) {
    keywords.push(...japaneseMatches.filter(m => m.length >= 2))
  }
  
  // 英数字
  const englishMatches = text.match(/[a-zA-Z0-9]+/g)
  if (englishMatches) {
    keywords.push(...englishMatches.filter(m => m.length >= 2))
  }
  
  return [...new Set(keywords)] // 重複除去
}

/**
 * 関連性の理由を生成
 */
function generateRelevanceReason(
  context: MasterPlanContext, 
  similarity: number, 
  matchedKeywords: string[]
): string {
  const reasons: string[] = []
  
  // 類似度による判定
  if (similarity >= 0.9) {
    reasons.push('非常に高い類似性')
  } else if (similarity >= 0.8) {
    reasons.push('高い類似性')
  } else if (similarity >= 0.7) {
    reasons.push('中程度の類似性')
  }
  
  // キーワードマッチ
  if (matchedKeywords.length > 0) {
    reasons.push(`共通キーワード: ${matchedKeywords.slice(0, 3).join('、')}`)
  }
  
  // 目標カテゴリ
  if (context.planData?.goalCategory) {
    reasons.push(`目標: ${context.planData.goalCategory}`)
  }
  
  // 戦略タイプ
  if (context.planData?.strategyValues && context.planData.strategyValues.length > 0) {
    reasons.push(`戦略: ${context.planData.strategyValues[0]}`)
  }
  
  // 成功実績
  if (context.performance?.successRate && context.performance.successRate >= 80) {
    reasons.push('高成功率の実績あり')
  }
  
  return reasons.join(' | ') || '類似パターンを検出'
}

export async function GET(request: NextRequest) {
  try {
    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    // ユーザーのEmbedding統計を取得
    const allContexts = await getUserMasterContexts(userId, 'instagram')
    const withEmbedding = allContexts.filter(c => c.searchMetadata?.embedding).length
    const withoutEmbedding = allContexts.length - withEmbedding
    
    return NextResponse.json({
      success: true,
      stats: {
        totalContexts: allContexts.length,
        withEmbedding,
        withoutEmbedding,
        embeddingCoverage: allContexts.length > 0 
          ? Math.round((withEmbedding / allContexts.length) * 100)
          : 0
      }
    })

  } catch (error) {
    console.error('❌ 類似戦略統計取得エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Internal server error' 
    }, { status: 500 })
  }
}
