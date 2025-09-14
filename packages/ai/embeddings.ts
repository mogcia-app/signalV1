/**
 * OpenAI Embeddings API を使用したベクトル化機能
 */

export interface EmbeddingResult {
  embedding: number[]
  model: string
  usage: {
    prompt_tokens: number
    total_tokens: number
  }
}

/**
 * テキストをOpenAI Embeddingsでベクトル化
 */
export async function generateEmbedding(text: string): Promise<EmbeddingResult> {
  const openaiApiKey = process.env.OPENAI_API_KEY
  if (!openaiApiKey) {
    throw new Error('OpenAI API Key not found')
  }

  try {
    console.log('🔄 Embedding生成中...', text.slice(0, 100))
    
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small', // コスパ重視
        input: text,
        encoding_format: 'float'
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('❌ OpenAI Embeddings APIエラー:', response.status, errorText)
      throw new Error(`OpenAI Embeddings API error: ${response.status}`)
    }

    const data = await response.json()
    
    if (!data.data || !data.data[0] || !data.data[0].embedding) {
      throw new Error('Invalid embedding response format')
    }

    const result: EmbeddingResult = {
      embedding: data.data[0].embedding,
      model: data.model,
      usage: data.usage
    }

    console.log('✅ Embedding生成完了:', result.embedding.length, '次元')
    return result

  } catch (error) {
    console.error('❌ Embedding生成エラー:', error)
    throw error
  }
}

/**
 * 複数のテキストを一括でベクトル化
 */
export async function generateEmbeddings(texts: string[]): Promise<EmbeddingResult[]> {
  const openaiApiKey = process.env.OPENAI_API_KEY
  if (!openaiApiKey) {
    throw new Error('OpenAI API Key not found')
  }

  if (texts.length === 0) {
    return []
  }

  // 一度に送信できる最大数を制限（APIの制限に合わせて）
  const batchSize = 100
  const results: EmbeddingResult[] = []

  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize)
    
    try {
      console.log(`🔄 Embedding生成中... ${i + 1}-${Math.min(i + batchSize, texts.length)}/${texts.length}`)
      
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiApiKey}`
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: batch,
          encoding_format: 'float'
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('❌ OpenAI Embeddings APIエラー:', response.status, errorText)
        throw new Error(`OpenAI Embeddings API error: ${response.status}`)
      }

      const data = await response.json()
      
      if (!data.data || !Array.isArray(data.data)) {
        throw new Error('Invalid embedding response format')
      }

      // バッチ結果を追加
      for (const item of data.data) {
        results.push({
          embedding: item.embedding,
          model: data.model,
          usage: data.usage // 注意: バッチ全体のusageが返される
        })
      }

      // API レート制限を考慮して少し待機
      if (i + batchSize < texts.length) {
        await new Promise(resolve => setTimeout(resolve, 100))
      }

    } catch (error) {
      console.error(`❌ Embedding生成エラー (batch ${i + 1}-${Math.min(i + batchSize, texts.length)}):`, error)
      throw error
    }
  }

  console.log('✅ 一括Embedding生成完了:', results.length, '件')
  return results
}

/**
 * コサイン類似度を計算
 */
export function cosineSimilarity(vectorA: number[], vectorB: number[]): number {
  if (vectorA.length !== vectorB.length) {
    throw new Error('Vector dimensions must match')
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i]
    normA += vectorA[i] * vectorA[i]
    normB += vectorB[i] * vectorB[i]
  }

  normA = Math.sqrt(normA)
  normB = Math.sqrt(normB)

  if (normA === 0 || normB === 0) {
    return 0
  }

  return dotProduct / (normA * normB)
}

/**
 * ベクトル配列から最も類似したものを検索
 */
export interface SimilaritySearchResult {
  index: number
  similarity: number
}

export function findMostSimilar(
  queryVector: number[], 
  vectors: number[][], 
  topK: number = 5
): SimilaritySearchResult[] {
  const similarities: SimilaritySearchResult[] = []

  for (let i = 0; i < vectors.length; i++) {
    const similarity = cosineSimilarity(queryVector, vectors[i])
    similarities.push({ index: i, similarity })
  }

  // 類似度の高い順にソート
  similarities.sort((a, b) => b.similarity - a.similarity)

  return similarities.slice(0, topK)
}

/**
 * マスターコンテキストから検索用テキストを生成
 */
export function generateSearchText(context: any): string {
  const parts: string[] = []

  // プランデータから
  if (context.planData) {
    if (context.planData.brandConcept) parts.push(context.planData.brandConcept)
    if (context.planData.targetAudience) parts.push(context.planData.targetAudience)
    if (context.planData.goalName) parts.push(context.planData.goalName)
    if (context.planData.goalCategory) parts.push(context.planData.goalCategory)
    if (context.planData.aiHelpRequest) parts.push(context.planData.aiHelpRequest)
    if (context.planData.pastLearnings) parts.push(context.planData.pastLearnings)
    if (context.planData.strategyValues) parts.push(context.planData.strategyValues.join(' '))
  }

  // AI戦略から
  if (context.aiStrategy) {
    if (context.aiStrategy.strategy?.title) parts.push(context.aiStrategy.strategy.title)
    if (context.aiStrategy.strategy?.content) parts.push(context.aiStrategy.strategy.content)
    if (context.aiStrategy.worldView?.tone) parts.push(context.aiStrategy.worldView.tone)
  }

  // シミュレーション結果から
  if (context.simulation) {
    if (context.simulation.feasibilityLevel) parts.push(context.simulation.feasibilityLevel)
    if (context.simulation.mainAdvice) parts.push(context.simulation.mainAdvice)
  }

  // 検索メタデータから
  if (context.searchMetadata) {
    if (context.searchMetadata.searchSummary) parts.push(context.searchMetadata.searchSummary)
    if (context.searchMetadata.searchKeywords) parts.push(context.searchMetadata.searchKeywords.join(' '))
  }

  return parts.filter(Boolean).join(' | ')
}
