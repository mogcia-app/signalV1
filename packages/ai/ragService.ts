/**
 * RAG (Retrieval-Augmented Generation) サービス
 * 過去の戦略データを活用してAIアドバイスを強化
 */

import { getUserMasterContexts } from '../firestore/masterContext'
import { generateEmbedding, cosineSimilarity } from './embeddings'
import { MasterPlanContext } from '../schemas/masterContext'

export interface RAGContext {
  context: MasterPlanContext
  similarity: number
  relevanceScore: number
}

export interface RAGResult {
  relevantContexts: RAGContext[]
  contextPrompt: string
  stats: {
    totalSearched: number
    foundRelevant: number
    averageSimilarity: number
    topSimilarity: number
  }
}

/**
 * ユーザーの過去戦略から関連するコンテキストを検索
 */
export async function findRelevantContexts(
  userId: string,
  query: string,
  options: {
    topK?: number
    minSimilarity?: number
    sns?: string
    excludeContextIds?: string[]
    includePerformanceData?: boolean
  } = {}
): Promise<RAGResult> {
  const {
    topK = 3,
    minSimilarity = 0.7,
    sns = 'instagram',
    excludeContextIds = [],
    includePerformanceData = true
  } = options

  try {
    console.log('🔍 RAG検索開始:', { userId, query: query.slice(0, 50), topK, minSimilarity })

    // 1. クエリをベクトル化
    const queryEmbedding = await generateEmbedding(query)

    // 2. ユーザーの全コンテキストを取得
    const allContexts = await getUserMasterContexts(userId, sns as any)
    
    // 3. 除外対象をフィルタ & Embeddingがあるもののみ
    const searchableContexts = allContexts.filter(context => 
      !excludeContextIds.includes(context.id) &&
      context.searchMetadata?.embedding &&
      context.searchMetadata.embedding.length > 0
    )

    console.log('📊 検索対象:', searchableContexts.length, '/', allContexts.length, '件')

    if (searchableContexts.length === 0) {
      return {
        relevantContexts: [],
        contextPrompt: '',
        stats: {
          totalSearched: 0,
          foundRelevant: 0,
          averageSimilarity: 0,
          topSimilarity: 0
        }
      }
    }

    // 4. 類似度計算 & 関連性スコア計算
    const ragContexts: RAGContext[] = []

    for (const context of searchableContexts) {
      try {
        const contextEmbedding = context.searchMetadata!.embedding!
        const similarity = cosineSimilarity(queryEmbedding.embedding, contextEmbedding)
        
        if (similarity >= minSimilarity) {
          // 関連性スコアを計算（類似度 + パフォーマンス + 新しさ）
          const relevanceScore = calculateRelevanceScore(context, similarity, includePerformanceData)
          
          ragContexts.push({
            context,
            similarity,
            relevanceScore
          })
        }
      } catch (error) {
        console.error('⚠️ 類似度計算エラー:', context.id, error)
      }
    }

    // 5. 関連性スコア順にソート
    ragContexts.sort((a, b) => b.relevanceScore - a.relevanceScore)

    // 6. 上位K件を取得
    const topContexts = ragContexts.slice(0, topK)

    // 7. プロンプト用のコンテキスト文字列を生成
    const contextPrompt = generateContextPrompt(topContexts)

    // 8. 統計情報を計算
    const stats = {
      totalSearched: searchableContexts.length,
      foundRelevant: ragContexts.length,
      averageSimilarity: ragContexts.length > 0 
        ? Math.round((ragContexts.reduce((sum, r) => sum + r.similarity, 0) / ragContexts.length) * 1000) / 1000
        : 0,
      topSimilarity: topContexts.length > 0 ? Math.round(topContexts[0].similarity * 1000) / 1000 : 0
    }

    console.log('✅ RAG検索完了:', {
      found: topContexts.length,
      stats
    })

    return {
      relevantContexts: topContexts,
      contextPrompt,
      stats
    }

  } catch (error) {
    console.error('❌ RAG検索エラー:', error)
    throw error
  }
}

/**
 * 関連性スコアを計算
 * 類似度 + パフォーマンス実績 + 新しさ + カテゴリマッチ
 */
function calculateRelevanceScore(
  context: MasterPlanContext, 
  similarity: number,
  includePerformanceData: boolean
): number {
  let score = similarity * 100 // ベースは類似度（0-100）

  // パフォーマンス実績ボーナス
  if (includePerformanceData && context.performance) {
    const { successRate, completionRate, userRating } = context.performance
    
    if (successRate && successRate >= 80) {
      score += 10 // 高成功率ボーナス
    }
    
    if (completionRate && completionRate >= 90) {
      score += 5 // 高完了率ボーナス
    }
    
    if (userRating && userRating >= 4) {
      score += 5 // 高評価ボーナス
    }
  }

  // 新しさボーナス（最近3ヶ月以内）
  const threeMonthsAgo = new Date()
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
  
  if (context.createdAt && context.createdAt > threeMonthsAgo) {
    score += 3 // 新しさボーナス
  }

  // アクティブ戦略ボーナス
  if (context.status === 'active') {
    score += 2
  }

  return Math.round(score * 100) / 100
}

/**
 * RAGコンテキストからプロンプト用文字列を生成
 */
function generateContextPrompt(ragContexts: RAGContext[]): string {
  if (ragContexts.length === 0) {
    return ''
  }

  const contextParts: string[] = [
    '【過去の成功戦略データ】',
    'あなたの過去の戦略実行データから、関連する成功事例を参考にしてください：\n'
  ]

  ragContexts.forEach((ragContext, index) => {
    const { context, similarity } = ragContext
    const { planData, aiStrategy, performance, searchMetadata } = context

    contextParts.push(`## 参考戦略 ${index + 1} (類似度: ${Math.round(similarity * 100)}%)`)
    
    // 基本情報
    if (planData) {
      contextParts.push(`**目標**: ${planData.goalName || 'Instagram戦略'}`)
      contextParts.push(`**期間**: ${planData.planPeriod} | **目標増加**: +${planData.followerGain}人`)
      
      if (planData.brandConcept) {
        contextParts.push(`**ブランド**: ${planData.brandConcept}`)
      }
      
      if (planData.targetAudience) {
        contextParts.push(`**ターゲット**: ${planData.targetAudience}`)
      }
      
      if (planData.strategyValues && planData.strategyValues.length > 0) {
        contextParts.push(`**選択戦略**: ${planData.strategyValues.join('、')}`)
      }
    }

    // AI戦略の要点
    if (aiStrategy?.strategy) {
      contextParts.push(`**AI提案**: ${aiStrategy.strategy.title}`)
      
      // 戦略内容の要約（長すぎる場合は省略）
      if (aiStrategy.strategy.content) {
        const content = aiStrategy.strategy.content.length > 200 
          ? aiStrategy.strategy.content.slice(0, 200) + '...'
          : aiStrategy.strategy.content
        contextParts.push(`**内容**: ${content}`)
      }
    }

    // パフォーマンス実績
    if (performance) {
      const performanceParts: string[] = []
      
      if (performance.successRate !== undefined) {
        performanceParts.push(`成功率${performance.successRate}%`)
      }
      
      if (performance.actualFollowerGain !== undefined) {
        performanceParts.push(`実際の増加+${performance.actualFollowerGain}人`)
      }
      
      if (performance.userRating !== undefined) {
        performanceParts.push(`満足度${'★'.repeat(performance.userRating)}`)
      }
      
      if (performanceParts.length > 0) {
        contextParts.push(`**実績**: ${performanceParts.join(' | ')}`)
      }
    }

    // 学習キーワード
    if (searchMetadata?.searchKeywords && searchMetadata.searchKeywords.length > 0) {
      contextParts.push(`**関連キーワード**: ${searchMetadata.searchKeywords.slice(0, 5).join('、')}`)
    }

    contextParts.push('') // 空行で区切り
  })

  contextParts.push(
    '上記の過去データを参考に、類似した成功パターンや注意点を活かした戦略を提案してください。',
    '特に実績の良い戦略の要素を取り入れ、過去の失敗パターンは避けるようにしてください。\n'
  )

  return contextParts.join('\n')
}

/**
 * 簡易版RAG: キーワードベースの関連戦略検索
 */
export async function findKeywordBasedContexts(
  userId: string,
  keywords: string[],
  options: {
    topK?: number
    sns?: string
  } = {}
): Promise<MasterPlanContext[]> {
  const { topK = 5, sns = 'instagram' } = options

  try {
    const allContexts = await getUserMasterContexts(userId, sns as any)
    
    // キーワードマッチングスコアを計算
    const scoredContexts = allContexts.map(context => {
      let score = 0
      const searchKeywords = context.searchMetadata?.searchKeywords || []
      
      keywords.forEach(keyword => {
        const keywordLower = keyword.toLowerCase()
        searchKeywords.forEach(searchKeyword => {
          if (searchKeyword.toLowerCase().includes(keywordLower) || 
              keywordLower.includes(searchKeyword.toLowerCase())) {
            score += 1
          }
        })
        
        // プランデータからもマッチング
        const planText = [
          context.planData?.brandConcept,
          context.planData?.targetAudience,
          context.planData?.goalName,
          context.planData?.goalCategory
        ].filter(Boolean).join(' ').toLowerCase()
        
        if (planText.includes(keywordLower)) {
          score += 0.5
        }
      })
      
      return { context, score }
    })

    // スコア順にソートして上位を返す
    return scoredContexts
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map(({ context }) => context)

  } catch (error) {
    console.error('❌ キーワードベースRAG検索エラー:', error)
    return []
  }
}
