import { adminDb } from '@/lib/firebase/admin'
import { MasterPlanContext, SNSType, ContextStatus } from '../schemas/masterContext'
import { generateSearchMetadata } from './searchMetadataGenerator'

const COLLECTION_NAME = 'masterContexts'

/**
 * アクティブなマスターコンテキストを取得
 */
export async function getActivePlanContext(
  userId: string, 
  sns: SNSType
): Promise<MasterPlanContext | null> {
  try {
    const snapshot = await adminDb
      .collection(COLLECTION_NAME)
      .where('userId', '==', userId)
      .where('sns', '==', sns)
      .where('status', '==', 'active')
      .limit(1)
      .get()

    if (snapshot.empty) {
      return null
    }

    const doc = snapshot.docs[0]
    const data = doc.data()
    
    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?.toDate(),
      updatedAt: data.updatedAt?.toDate(),
    } as MasterPlanContext
  } catch (error) {
    console.error('Error getting active plan context:', error)
    return null
  }
}

/**
 * マスターコンテキストを保存（既存のactiveを自動的にarchivedに）
 */
export async function saveMasterPlanContext(
  context: Omit<MasterPlanContext, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const batch = adminDb.batch()
  
  try {
    // 1. 既存のアクティブプランをアーカイブ
    const existingSnapshot = await adminDb
      .collection(COLLECTION_NAME)
      .where('userId', '==', context.userId)
      .where('sns', '==', context.sns)
      .where('status', '==', 'active')
      .get()

    existingSnapshot.docs.forEach(doc => {
      batch.update(doc.ref, {
        status: 'archived',
        updatedAt: new Date()
      })
    })

    // 2. 新しいプランを作成
    const newDocRef = adminDb.collection(COLLECTION_NAME).doc()
    const now = new Date()
    
    // 検索メタデータを自動生成
    const searchMetadata = generateSearchMetadata(context)
    
    // パフォーマンスデータの初期化
    const performance = {
      startDate: now,
      lastUpdated: now
    }
    
    batch.set(newDocRef, {
      ...context,
      status: 'active',
      version: (context.version || 0) + 1,
      createdAt: now,
      updatedAt: now,
      searchMetadata,
      performance
    })

    await batch.commit()
    
    console.log('✅ マスターコンテキスト保存完了:', newDocRef.id)
    
    // 非同期でEmbeddingを生成（エラーがあっても処理を止めない）
    setImmediate(async () => {
      try {
        const { addEmbeddingToContext } = await import('./embeddingService')
        await addEmbeddingToContext(newDocRef.id)
        console.log('✅ Embedding生成完了:', newDocRef.id)
      } catch (error) {
        console.error('⚠️ Embedding生成エラー（処理は継続）:', newDocRef.id, error)
      }
    })
    
    return newDocRef.id
  } catch (error) {
    console.error('❌ マスターコンテキスト保存エラー:', error)
    throw error
  }
}

/**
 * マスターコンテキストを更新
 */
export async function updateMasterPlanContext(
  contextId: string,
  updates: Partial<MasterPlanContext>
): Promise<void> {
  try {
    await adminDb.collection(COLLECTION_NAME).doc(contextId).update({
      ...updates,
      version: (updates.version || 0) + 1,
      updatedAt: new Date()
    })
    
    console.log('✅ マスターコンテキスト更新完了:', contextId)
  } catch (error) {
    console.error('❌ マスターコンテキスト更新エラー:', error)
    throw error
  }
}

/**
 * ユーザーの全マスターコンテキストを取得（管理用）
 */
export async function getUserMasterContexts(
  userId: string,
  sns?: SNSType,
  status?: ContextStatus
): Promise<MasterPlanContext[]> {
  try {
    let query = adminDb
      .collection(COLLECTION_NAME)
      .where('userId', '==', userId)

    if (sns) {
      query = query.where('sns', '==', sns)
    }
    
    if (status) {
      query = query.where('status', '==', status)
    }

    const snapshot = await query
      .orderBy('updatedAt', 'desc')
      .get()

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate(),
      updatedAt: doc.data().updatedAt?.toDate(),
    })) as MasterPlanContext[]
  } catch (error) {
    console.error('Error getting user master contexts:', error)
    return []
  }
}

/**
 * パフォーマンスデータを更新
 */
export async function updatePerformanceData(
  contextId: string,
  performanceData: Partial<import('../schemas/masterContext').PerformanceData>
): Promise<void> {
  try {
    const updateData = {
      ...Object.fromEntries(
        Object.entries(performanceData).map(([key, value]) => [`performance.${key}`, value])
      ),
      'performance.lastUpdated': new Date(),
      updatedAt: new Date()
    }
    
    await adminDb.collection(COLLECTION_NAME).doc(contextId).update(updateData)
    
    console.log('✅ パフォーマンスデータ更新完了:', contextId)
  } catch (error) {
    console.error('❌ パフォーマンスデータ更新エラー:', error)
    throw error
  }
}

/**
 * 検索メタデータを再生成・更新
 */
export async function regenerateSearchMetadata(contextId: string): Promise<void> {
  try {
    // 既存のコンテキストを取得
    const doc = await adminDb.collection(COLLECTION_NAME).doc(contextId).get()
    if (!doc.exists) {
      throw new Error('Context not found')
    }
    
    const context = doc.data() as MasterPlanContext
    
    // 検索メタデータを再生成
    const searchMetadata = generateSearchMetadata(context)
    
    await adminDb.collection(COLLECTION_NAME).doc(contextId).update({
      searchMetadata,
      updatedAt: new Date()
    })
    
    console.log('✅ 検索メタデータ再生成完了:', contextId)
  } catch (error) {
    console.error('❌ 検索メタデータ再生成エラー:', error)
    throw error
  }
}

/**
 * 監査ログの記録
 */
export async function logMasterContextAction(
  userId: string,
  action: string,
  contextId: string,
  details?: Record<string, any>
): Promise<void> {
  try {
    await adminDb.collection('audit_logs').add({
      action,
      performedBy: userId, // 正しいフィールド名
      timestamp: new Date(),
      details: details || {},
      resourceType: 'master_context',
      resourceId: contextId,
      severity: 'low',
      source: 'tool' // ツール側からの操作であることを明示
    })
  } catch (error) {
    console.error('Error logging master context action:', error)
    // ログエラーは処理を止めない
  }
}

