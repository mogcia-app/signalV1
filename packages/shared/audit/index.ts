// 監査ログ（共通）
import { adminDb } from '@/lib/firebase/admin'
import { AuditLog } from '../types'

export async function logAction(
  action: string,
  performedBy: string,
  details: any,
  resourceType?: string,
  resourceId?: string,
  severity: 'low' | 'medium' | 'high' | 'critical' = 'medium',
  source: 'admin' | 'tool' = 'admin'
): Promise<void> {
  await adminDb.collection('audit_logs').add({
    action,
    performedBy,
    timestamp: new Date(),
    details,
    resourceType,
    resourceId,
    severity,
    source
  })
}

// auditLogger オブジェクトを追加
export const auditLogger = {
  log: async (logData: {
    action: string
    details: any
    source: 'admin' | 'tool'
    timestamp: Date
    performedBy?: string
    resourceType?: string
    resourceId?: string
    severity?: 'low' | 'medium' | 'high' | 'critical'
  }) => {
    // undefinedの値を除外してFirestoreに保存
    const auditData: any = {
      action: logData.action,
      performedBy: logData.performedBy || 'system',
      timestamp: logData.timestamp,
      details: logData.details,
      severity: logData.severity || 'medium',
      source: logData.source
    }

    // undefinedでない値のみ追加
    if (logData.resourceType !== undefined) {
      auditData.resourceType = logData.resourceType
    }
    if (logData.resourceId !== undefined) {
      auditData.resourceId = logData.resourceId
    }

    await adminDb.collection('audit_logs').add(auditData)
  }
}

export async function getAuditLogs(
  limit: number = 50,
  startAfter?: string
): Promise<AuditLog[]> {
  let query = adminDb
    .collection('audit_logs')
    .orderBy('timestamp', 'desc')
    .limit(limit)

  if (startAfter) {
    const startAfterDoc = await adminDb.collection('audit_logs').doc(startAfter).get()
    query = query.startAfter(startAfterDoc)
  }

  const snapshot = await query.get()
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    timestamp: doc.data().timestamp.toDate()
  } as AuditLog))
}
