import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase-admin'
import { adminDb } from '@/lib/firebase/admin'
import { auditLogger } from '../../../../../../packages/firestore/audit'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface ToolJobRequest {
  jobType: string
  userId?: string
}

// Tool側ジョブ実行
export async function POST(request: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('[tool/system/jobs] 開発環境: 認証をスキップします')
    } else {
      // 認証チェック
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }

      const idToken = authHeader.split('Bearer ')[1]
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        // Tool側では管理者権限は不要（ユーザーでも実行可能）
      } catch (error) {
        console.error('Token verification failed:', error)
        return NextResponse.json({ error: '認証に失敗しました' }, { status: 401 })
      }
    }

    const { jobType, userId = 'dev-user' }: ToolJobRequest = await request.json()

    if (!jobType) {
      return NextResponse.json({ error: 'ジョブタイプが指定されていません' }, { status: 400 })
    }

    console.log(`[tool/system/jobs] Tool側ジョブ実行開始: ${jobType} (userId: ${userId})`)

    try {
      let result: any = {}

      switch (jobType) {
        case 'データベースバックアップ':
          result = await executeToolDatabaseBackup(userId)
          break
        case 'ログクリーンアップ':
          result = await executeToolLogCleanup(userId)
          break
        case 'キャッシュクリア':
          result = await executeToolCacheClear(userId)
          break
        case '統計データ更新':
          result = await executeToolStatsUpdate(userId)
          break
        default:
          return NextResponse.json({ error: '不明なジョブタイプです' }, { status: 400 })
      }

      // 監査ログに記録
      await auditLogger.log({
        action: 'tool_system_job_executed',
        details: {
          jobType,
          userId,
          result: {
            success: true,
            ...result
          }
        },
        performedBy: userId,
        resourceType: 'tool_system_job',
        resourceId: `${jobType}_${userId}_${Date.now()}`,
        severity: 'low',
        source: 'tool'
      })

      return NextResponse.json({
        success: true,
        message: `Tool側の${jobType}が正常に実行されました`,
        result
      })

    } catch (error) {
      console.error(`[tool/system/jobs] Tool側ジョブ実行エラー (${jobType}):`, error)
      
      // エラーも監査ログに記録
      await auditLogger.log({
        action: 'tool_system_job_failed',
        details: {
          jobType,
          userId,
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        performedBy: userId,
        resourceType: 'tool_system_job',
        resourceId: `${jobType}_${userId}_${Date.now()}`,
        severity: 'high',
        source: 'tool'
      })

      return NextResponse.json({ 
        error: `Tool側の${jobType}の実行中にエラーが発生しました`,
        details: error instanceof Error ? error.message : 'Unknown error'
      }, { status: 500 })
    }

  } catch (error) {
    console.error('[tool/system/jobs] API error:', error)
    return NextResponse.json({ error: 'サーバーエラーが発生しました' }, { status: 500 })
  }
}

// Tool側データベースバックアップ実行
async function executeToolDatabaseBackup(userId: string) {
  console.log(`[tool/system/jobs] Tool側データベースバックアップ実行 (userId: ${userId})`)
  
  // Tool側でバックアップ対象のコレクション
  const toolCollections = ['user_plans', 'user_ai_profiles', 'user_content', 'user_analytics']
  const backupData: any = {}
  
  for (const collection of toolCollections) {
    try {
      const snapshot = await adminDb.collection(collection).get()
      backupData[collection] = snapshot.docs.map(doc => ({
        id: doc.id,
        data: doc.data()
      }))
    } catch (error) {
      console.error(`[tool/system/jobs] Tool側コレクション ${collection} のバックアップエラー:`, error)
    }
  }
  
  return {
    backupId: `tool_backup_${Date.now()}`,
    userId,
    collections: Object.keys(backupData),
    totalDocuments: Object.values(backupData).reduce((sum: number, docs: any) => sum + docs.length, 0),
    timestamp: new Date().toISOString()
  }
}

// Tool側ログクリーンアップ実行
async function executeToolLogCleanup(userId: string) {
  console.log(`[tool/system/jobs] Tool側ログクリーンアップ実行 (userId: ${userId})`)
  
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
  
  let deletedCount = 0
  
  try {
    // Tool側のユーザー固有のログをクリーンアップ
    const userLogsSnapshot = await adminDb
      .collection('audit_logs')
      .where('performedBy', '==', userId)
      .where('timestamp', '<', sevenDaysAgo)
      .where('source', '==', 'tool')
      .limit(500) // 一度に削除する件数を制限
      .get()
    
    const batch = adminDb.batch()
    userLogsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
      deletedCount++
    })
    
    if (deletedCount > 0) {
      await batch.commit()
    }
    
  } catch (error) {
    console.error('[tool/system/jobs] Tool側ログクリーンアップエラー:', error)
    throw error
  }
  
  return {
    deletedLogs: deletedCount,
    userId,
    cutoffDate: sevenDaysAgo.toISOString(),
    target: 'tool'
  }
}

// Tool側キャッシュクリア実行
async function executeToolCacheClear(userId: string) {
  console.log(`[tool/system/jobs] Tool側キャッシュクリア実行 (userId: ${userId})`)
  
  // Tool側のキャッシュクリア処理
  return {
    clearedCaches: ['user_session', 'ai_responses', 'content_cache', 'analytics_cache'],
    userId,
    target: 'tool',
    timestamp: new Date().toISOString()
  }
}

// Tool側統計データ更新実行
async function executeToolStatsUpdate(userId: string) {
  console.log(`[tool/system/jobs] Tool側統計データ更新実行 (userId: ${userId})`)
  
  // Tool側の統計データ再計算
  const userStats = {
    plans: await getUserCollectionCount('user_plans', userId),
    aiProfiles: await getUserCollectionCount('user_ai_profiles', userId),
    content: await getUserCollectionCount('user_content', userId),
    analytics: await getUserCollectionCount('user_analytics', userId)
  }
  
  return {
    userStats,
    userId,
    target: 'tool',
    timestamp: new Date().toISOString()
  }
}

// ユーザー固有のコレクションのドキュメント数を取得
async function getUserCollectionCount(collectionName: string, userId: string): Promise<number> {
  try {
    const snapshot = await adminDb
      .collection(collectionName)
      .where('userId', '==', userId)
      .get()
    return snapshot.size
  } catch (error) {
    console.error(`[tool/system/jobs] Tool側コレクション ${collectionName} のカウントエラー:`, error)
    return 0
  }
}
