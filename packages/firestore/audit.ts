import { adminDb } from '@/lib/firebase/admin'
import { AdminUser } from '../auth/types'

export interface AuditLogEntry {
  action: string
  details: Record<string, any>
  timestamp: Date
  performedBy: string
  ipAddress?: string
  userAgent?: string
  resourceType?: string
  resourceId?: string
  severity?: 'low' | 'medium' | 'high' | 'critical'
  source?: string
}

export interface AuditLogQuery {
  action?: string
  performedBy?: string
  resourceType?: string
  resourceId?: string
  startDate?: Date
  endDate?: Date
  severity?: string
  source?: string
  limit?: number
  offset?: number
}

/**
 * 監査ログを記録する共通ユーティリティ
 */
export class AuditLogger {
  private static instance: AuditLogger

  private constructor() {}

  static getInstance(): AuditLogger {
    if (!AuditLogger.instance) {
      AuditLogger.instance = new AuditLogger()
    }
    return AuditLogger.instance
  }

  /**
   * 監査ログを記録
   */
  async log(entry: AuditLogEntry): Promise<void> {
    try {
      await adminDb.collection('audit_logs').add({
        ...entry,
        timestamp: entry.timestamp || new Date(),
        createdAt: new Date(),
      })
    } catch (error) {
      console.error('Audit log recording failed:', error)
      // 監査ログの失敗はアプリケーションの動作を妨げない
    }
  }

  /**
   * 管理者操作の監査ログを記録
   */
  async logAdminAction(
    user: AdminUser,
    action: string,
    details: Record<string, any>,
    req?: Request,
    severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
  ): Promise<void> {
    const entry: AuditLogEntry = {
      action,
      details,
      timestamp: new Date(),
      performedBy: user.uid,
      severity,
      ipAddress: req?.headers.get('x-forwarded-for') || req?.headers.get('x-real-ip') || 'unknown',
      userAgent: req?.headers.get('user-agent') || 'unknown',
    }

    await this.log(entry)
  }

  /**
   * リソース作成の監査ログを記録
   */
  async logResourceCreated(
    user: AdminUser,
    resourceType: string,
    resourceId: string,
    details: Record<string, any>,
    req?: Request
  ): Promise<void> {
    await this.logAdminAction(
      user,
      `${resourceType}_created`,
      {
        resourceType,
        resourceId,
        ...details,
      },
      req,
      'low'
    )
  }

  /**
   * リソース更新の監査ログを記録
   */
  async logResourceUpdated(
    user: AdminUser,
    resourceType: string,
    resourceId: string,
    details: Record<string, any>,
    req?: Request
  ): Promise<void> {
    await this.logAdminAction(
      user,
      `${resourceType}_updated`,
      {
        resourceType,
        resourceId,
        ...details,
      },
      req,
      'medium'
    )
  }

  /**
   * リソース削除の監査ログを記録
   */
  async logResourceDeleted(
    user: AdminUser,
    resourceType: string,
    resourceId: string,
    details: Record<string, any>,
    req?: Request
  ): Promise<void> {
    await this.logAdminAction(
      user,
      `${resourceType}_deleted`,
      {
        resourceType,
        resourceId,
        ...details,
      },
      req,
      'high'
    )
  }

  /**
   * 権限変更の監査ログを記録
   */
  async logPermissionChange(
    user: AdminUser,
    targetUserId: string,
    oldPermissions: string[],
    newPermissions: string[],
    req?: Request
  ): Promise<void> {
    await this.logAdminAction(
      user,
      'permissions_changed',
      {
        targetUserId,
        oldPermissions,
        newPermissions,
        changeType: 'permissions',
      },
      req,
      'critical'
    )
  }

  /**
   * 監査ログを検索
   */
  async query(query: AuditLogQuery): Promise<AuditLogEntry[]> {
    // インデックスエラーを避けるため、まず全ログを取得してからフィルタリング
    let ref: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> = adminDb.collection('audit_logs')

    // 基本的なフィルタリングのみ（インデックスが不要なもの）
    if (query.action) {
      ref = ref.where('action', '==', query.action)
    }
    if (query.performedBy) {
      ref = ref.where('performedBy', '==', query.performedBy)
    }
    if (query.severity) {
      ref = ref.where('severity', '==', query.severity)
    }

    // ソートとリミット
    ref = ref.orderBy('timestamp', 'desc')
    
    if (query.limit) {
      ref = ref.limit(query.limit + 50) // 余裕を持って取得
    }

    const snapshot = await ref.get()
    let logs = snapshot.docs.map(doc => {
      const data = doc.data()
      return {
        action: data.action,
        details: data.details,
        timestamp: data.timestamp?.toDate() || new Date(),
        performedBy: data.performedBy,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        resourceType: data.resourceType,
        resourceId: data.resourceId,
        severity: data.severity || 'low', // デフォルト値を設定
        source: data.source || 'admin', // デフォルト値を設定
        id: doc.id,
      } as AuditLogEntry
    })

    // アプリケーション側でフィルタリング
    if (query.source) {
      logs = logs.filter(log => log.source === query.source)
    }
    if (query.resourceType) {
      logs = logs.filter(log => log.resourceType === query.resourceType)
    }
    if (query.resourceId) {
      logs = logs.filter(log => log.resourceId === query.resourceId)
    }
    if (query.startDate) {
      logs = logs.filter(log => log.timestamp >= query.startDate!)
    }
    if (query.endDate) {
      logs = logs.filter(log => log.timestamp <= query.endDate!)
    }

    // オフセットとリミットを適用
    if (query.offset) {
      logs = logs.slice(query.offset)
    }
    if (query.limit) {
      logs = logs.slice(0, query.limit)
    }

    return logs
  }
}

// シングルトンインスタンスをエクスポート
export const auditLogger = AuditLogger.getInstance()

// 便利な関数をエクスポート
export const logAdminAction = auditLogger.logAdminAction.bind(auditLogger)
export const logResourceCreated = auditLogger.logResourceCreated.bind(auditLogger)
export const logResourceUpdated = auditLogger.logResourceUpdated.bind(auditLogger)
export const logResourceDeleted = auditLogger.logResourceDeleted.bind(auditLogger)
export const logPermissionChange = auditLogger.logPermissionChange.bind(auditLogger)
