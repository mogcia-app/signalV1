/**
 * マスターコンテキストのEmbedding管理サービス
 */

import { adminDb } from '@/lib/firebase/admin'
import { getUserMasterContexts } from './masterContext'
import { generateEmbedding, generateSearchText } from '../ai/embeddings'
import { MasterPlanContext } from '../schemas/masterContext'

const COLLECTION_NAME = 'masterContexts'

/**
 * 単一のマスターコンテキストにEmbeddingを追加
 */
export async function addEmbeddingToContext(contextId: string): Promise<void> {
  try {
    // コンテキストを取得
    const doc = await adminDb.collection(COLLECTION_NAME).doc(contextId).get()
    if (!doc.exists) {
      throw new Error('Context not found')
    }

    const context = { id: doc.id, ...doc.data() } as MasterPlanContext

    // 検索用テキストを生成
    const searchText = generateSearchText(context)
    
    if (!searchText.trim()) {
      console.warn('⚠️ 検索用テキストが空です:', contextId)
      return
    }

    console.log('🔄 Embedding生成中...', contextId, searchText.slice(0, 100))

    // Embeddingを生成
    const embeddingResult = await generateEmbedding(searchText)

    // Firestoreを更新
    await adminDb.collection(COLLECTION_NAME).doc(contextId).update({
      'searchMetadata.embedding': embeddingResult.embedding,
      'searchMetadata.embeddingModel': embeddingResult.model,
      'searchMetadata.searchText': searchText,
      'searchMetadata.embeddingGeneratedAt': new Date(),
      updatedAt: new Date()
    })

    console.log('✅ Embedding追加完了:', contextId, embeddingResult.embedding.length, '次元')

  } catch (error) {
    console.error('❌ Embedding追加エラー:', contextId, error)
    throw error
  }
}

/**
 * ユーザーの全マスターコンテキストにEmbeddingを一括追加
 */
export async function addEmbeddingsToUserContexts(userId: string, sns: string = 'instagram'): Promise<void> {
  try {
    console.log('🚀 ユーザーコンテキストのEmbedding一括処理開始:', userId)

    // ユーザーの全コンテキストを取得
    const contexts = await getUserMasterContexts(userId, sns as any)
    
    if (contexts.length === 0) {
      console.log('📝 処理対象のコンテキストがありません')
      return
    }

    console.log('📊 処理対象:', contexts.length, '件')

    let processed = 0
    let skipped = 0
    let errors = 0

    for (const context of contexts) {
      try {
        // 既にEmbeddingがある場合はスキップ
        if (context.searchMetadata?.embedding && context.searchMetadata.embedding.length > 0) {
          console.log('⏭️ Embedding既存:', context.id)
          skipped++
          continue
        }

        await addEmbeddingToContext(context.id)
        processed++

        // API制限を考慮して待機
        await new Promise(resolve => setTimeout(resolve, 200))

      } catch (error) {
        console.error('❌ 個別処理エラー:', context.id, error)
        errors++
      }
    }

    console.log('✅ Embedding一括処理完了:', {
      total: contexts.length,
      processed,
      skipped,
      errors
    })

  } catch (error) {
    console.error('❌ Embedding一括処理エラー:', error)
    throw error
  }
}

/**
 * 全ユーザーのマスターコンテキストにEmbeddingを追加（管理者用）
 */
export async function addEmbeddingsToAllContexts(limit: number = 100): Promise<void> {
  try {
    console.log('🚀 全コンテキストのEmbedding一括処理開始 (limit:', limit, ')')

    // Embeddingがないコンテキストを取得
    const snapshot = await adminDb.collection(COLLECTION_NAME)
      .where('searchMetadata.embedding', '==', null)
      .limit(limit)
      .get()

    if (snapshot.empty) {
      console.log('📝 処理対象のコンテキストがありません')
      return
    }

    console.log('📊 処理対象:', snapshot.size, '件')

    let processed = 0
    let errors = 0

    for (const doc of snapshot.docs) {
      try {
        await addEmbeddingToContext(doc.id)
        processed++

        // API制限を考慮して待機
        await new Promise(resolve => setTimeout(resolve, 300))

      } catch (error) {
        console.error('❌ 個別処理エラー:', doc.id, error)
        errors++
      }
    }

    console.log('✅ 全コンテキストEmbedding処理完了:', {
      processed,
      errors,
      total: snapshot.size
    })

  } catch (error) {
    console.error('❌ 全コンテキストEmbedding処理エラー:', error)
    throw error
  }
}

/**
 * Embeddingの統計情報を取得
 */
export async function getEmbeddingStats(): Promise<{
  totalContexts: number
  withEmbedding: number
  withoutEmbedding: number
  embeddingCoverage: number
}> {
  try {
    const [totalSnapshot, withEmbeddingSnapshot] = await Promise.all([
      adminDb.collection(COLLECTION_NAME).count().get(),
      adminDb.collection(COLLECTION_NAME)
        .where('searchMetadata.embedding', '!=', null)
        .count()
        .get()
    ])

    const totalContexts = totalSnapshot.data().count
    const withEmbedding = withEmbeddingSnapshot.data().count
    const withoutEmbedding = totalContexts - withEmbedding
    const embeddingCoverage = totalContexts > 0 ? (withEmbedding / totalContexts) * 100 : 0

    return {
      totalContexts,
      withEmbedding,
      withoutEmbedding,
      embeddingCoverage: Math.round(embeddingCoverage * 100) / 100
    }

  } catch (error) {
    console.error('❌ Embedding統計取得エラー:', error)
    throw error
  }
}
