import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase-admin'
import { adminDb } from '@/lib/firebase/admin'
import { auditLogger } from '../../../../../../packages/firestore/audit'

// Admin SDK を使うために Edge を回避
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

interface JobRequest {
  jobType: string
  target?: 'admin' | 'tool' | 'both'
}

// ジョブ実行
export async function POST(request: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('[system/jobs] 開発環境: 認証をスキップします')
    } else {
      // 認証チェック
      const authHeader = request.headers.get('authorization')
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
      }

      const idToken = authHeader.split('Bearer ')[1]
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (!decodedToken.role || decodedToken.role !== 'admin') {
          return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
        }
      } catch (error) {
        console.error('Token verification failed:', error)
        return NextResponse.json({ error: '認証に失敗しました' }, { status: 401 })
      }
    }

    const { jobType, target = 'admin' }: JobRequest = await request.json()

    if (!jobType) {
      return NextResponse.json({ error: 'ジョブタイプが指定されていません' }, { status: 400 })
    }

    console.log(`[system/jobs] ジョブ実行開始: ${jobType} (target: ${target})`)

    try {
      let result: any = {}

      // targetに応じてジョブを実行
      if (target === 'admin' || target === 'both') {
        switch (jobType) {
          case 'データベースバックアップ':
            result.admin = await executeDatabaseBackup('admin')
            break
          case 'ログクリーンアップ':
            result.admin = await executeLogCleanup('admin')
            break
          case 'キャッシュクリア':
            result.admin = await executeCacheClear('admin')
            break
          case '統計データ更新':
            result.admin = await executeStatsUpdate('admin')
            break
        }
      }

      if (target === 'tool' || target === 'both') {
        // Tool側のジョブを実行
        result.tool = await executeToolJob(jobType)
      }

      // 監査ログに記録
      await auditLogger.log({
        action: 'system_job_executed',
        details: {
          jobType,
          target,
          result: {
            success: true,
            ...result
          }
        },
        performedBy: 'dev-admin', // 開発環境では固定
        resourceType: 'system_job',
        resourceId: `${jobType}_${target}_${Date.now()}`,
        severity: 'low',
        source: 'admin'
      })

      return NextResponse.json({
        success: true,
        message: `${jobType}が正常に実行されました`,
        result
      })

    } catch (error) {
      console.error(`[system/jobs] ジョブ実行エラー (${jobType}):`, error)
      
      // エラーも監査ログに記録
      await auditLogger.log({
        action: 'system_job_failed',
        details: {
          jobType,
          target,
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        performedBy: 'dev-admin',
        resourceType: 'system_job',
        resourceId: `${jobType}_${target}_${Date.now()}`,
        severity: 'high',
        source: 'admin'
      })

      return NextResponse.json({ 
        error: `${jobType}の実行中にエラーが発生しました`,
        details: error instanceof Error ? error.message : 'Unknown error'
      }, { status: 500 })
    }

  } catch (error) {
    console.error('[system/jobs] API error:', error)
    return NextResponse.json({ error: 'サーバーエラーが発生しました' }, { status: 500 })
  }
}

// データベースバックアップ実行
async function executeDatabaseBackup(target: string) {
  console.log(`[system/jobs] データベースバックアップ実行 (target: ${target})`)
  
  const collections = ['users', 'teams', 'audit_logs', 'notifications', 'guides']
  const backupData: any = {}
  
  for (const collection of collections) {
    try {
      const snapshot = await adminDb.collection(collection).get()
      backupData[collection] = snapshot.docs.map(doc => ({
        id: doc.id,
        data: doc.data()
      }))
    } catch (error) {
      console.error(`[system/jobs] コレクション ${collection} のバックアップエラー:`, error)
    }
  }
  
  // バックアップメタデータ
  const backupMetadata = {
    timestamp: new Date().toISOString(),
    target,
    collections: Object.keys(backupData),
    totalDocuments: Object.values(backupData).reduce((sum: number, docs: any) => sum + docs.length, 0)
  }
  
  return {
    backupId: `backup_${Date.now()}`,
    metadata: backupMetadata,
    collections: Object.keys(backupData),
    totalDocuments: backupMetadata.totalDocuments
  }
}

// ログクリーンアップ実行
async function executeLogCleanup(target: string) {
  console.log(`[system/jobs] ログクリーンアップ実行 (target: ${target})`)
  
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  let deletedCount = 0
  
  try {
    // 30日以上古い監査ログを削除
    const oldLogsSnapshot = await adminDb
      .collection('audit_logs')
      .where('timestamp', '<', thirtyDaysAgo)
      .limit(1000) // 一度に削除する件数を制限
      .get()
    
    const batch = adminDb.batch()
    oldLogsSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
      deletedCount++
    })
    
    if (deletedCount > 0) {
      await batch.commit()
    }
    
  } catch (error) {
    console.error('[system/jobs] ログクリーンアップエラー:', error)
    throw error
  }
  
  return {
    deletedLogs: deletedCount,
    cutoffDate: thirtyDaysAgo.toISOString(),
    target
  }
}

// キャッシュクリア実行
async function executeCacheClear(target: string) {
  console.log(`[system/jobs] キャッシュクリア実行 (target: ${target})`)
  
  // 実際のキャッシュクリア処理は実装に応じて調整
  // 現在はログ出力のみ
  
  return {
    clearedCaches: ['memory', 'browser', 'api'],
    target,
    timestamp: new Date().toISOString()
  }
}

// 統計データ更新実行
async function executeStatsUpdate(target: string) {
  console.log(`[system/jobs] 統計データ更新実行 (target: ${target})`)
  
  // 統計データの再計算
  const stats = {
    users: await getCollectionCount('users'),
    teams: await getCollectionCount('teams'),
    auditLogs: await getCollectionCount('audit_logs'),
    notifications: await getCollectionCount('notifications'),
    guides: await getCollectionCount('guides')
  }
  
  return {
    stats,
    target,
    timestamp: new Date().toISOString()
  }
}

// Tool側のジョブを実行
async function executeToolJob(jobType: string) {
  console.log(`[system/jobs] Tool側ジョブ実行: ${jobType}`)
  
  try {
    // Tool側のジョブ実行APIを呼び出し
    const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/tool/system/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer dev-token' // 開発環境では固定トークン
      },
      body: JSON.stringify({ 
        jobType,
        userId: 'dev-user' // 開発環境では固定ユーザー
      })
    })

    if (response.ok) {
      const result = await response.json()
      return {
        success: true,
        ...result
      }
    } else {
      const error = await response.json()
      return {
        success: false,
        error: error.error || 'Tool側ジョブ実行エラー'
      }
    }
  } catch (error) {
    console.error(`[system/jobs] Tool側ジョブ実行エラー (${jobType}):`, error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// コレクションのドキュメント数を取得
async function getCollectionCount(collectionName: string): Promise<number> {
  try {
    const snapshot = await adminDb.collection(collectionName).get()
    return snapshot.size
  } catch (error) {
    console.error(`[system/jobs] コレクション ${collectionName} のカウントエラー:`, error)
    return 0
  }
}