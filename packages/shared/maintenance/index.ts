// メンテナンスモード（共通）
import { adminDb } from '../../lib/firebase/admin'
import { MaintenanceMode } from '../types'

export async function getMaintenanceMode(): Promise<MaintenanceMode | null> {
  const doc = await adminDb.collection('system_settings').doc('maintenance').get()
  if (!doc.exists) return null

  const data = doc.data()!
  return {
    enabled: data.enabled || false,
    message: data.message,
    estimatedEndTime: data.estimatedEndTime?.toDate(),
    updatedAt: data.updatedAt.toDate(),
    updatedBy: data.updatedBy
  }
}

export async function setMaintenanceMode(
  enabled: boolean,
  message?: string,
  estimatedEndTime?: Date,
  updatedBy?: string
): Promise<void> {
  const data: any = {
    enabled,
    updatedAt: new Date(),
    updatedBy: updatedBy || 'system'
  }

  if (message) data.message = message
  if (estimatedEndTime) data.estimatedEndTime = estimatedEndTime

  await adminDb.collection('system_settings').doc('maintenance').set(data, { merge: true })
}
