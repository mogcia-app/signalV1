// リアルタイム通知システム
import { adminDb } from '@/lib/firebase/admin'
import { AdminUser } from '../auth/types'

export interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  category: 'system' | 'pdca' | 'sales' | 'schedule' | 'user' | 'general'
  recipientId?: string
  recipientType: 'user' | 'team' | 'all'
  teamId?: string
  data?: Record<string, any>
  read: boolean
  createdAt: Date
  expiresAt?: Date
  priority: 'low' | 'medium' | 'high' | 'urgent'
}

export interface NotificationTemplate {
  id: string
  name: string
  title: string
  message: string
  type: Notification['type']
  category: Notification['category']
  variables: string[]
  enabled: boolean
}

export interface NotificationPreferences {
  userId: string
  email: boolean
  push: boolean
  inApp: boolean
  categories: {
    [key in Notification['category']]: boolean
  }
  quietHours: {
    enabled: boolean
    start: string // HH:mm
    end: string // HH:mm
  }
}

/**
 * 通知管理クラス
 */
export class NotificationManager {
  private static instance: NotificationManager

  private constructor() {}

  static getInstance(): NotificationManager {
    if (!NotificationManager.instance) {
      NotificationManager.instance = new NotificationManager()
    }
    return NotificationManager.instance
  }

  /**
   * 通知を作成
   */
  async createNotification(notification: Omit<Notification, 'id' | 'createdAt' | 'read'>): Promise<string> {
    const notificationData = {
      ...notification,
      createdAt: new Date(),
      read: false,
    }

    const docRef = await adminDb.collection('notifications').add(notificationData)
    return docRef.id
  }

  /**
   * ユーザー通知を作成
   */
  async notifyUser(
    userId: string,
    title: string,
    message: string,
    options: {
      type?: Notification['type']
      category?: Notification['category']
      data?: Record<string, any>
      priority?: Notification['priority']
      expiresAt?: Date
    } = {}
  ): Promise<string> {
    const notification: Omit<Notification, 'id' | 'createdAt' | 'read'> = {
      title,
      message,
      type: options.type || 'info',
      category: options.category || 'general',
      recipientId: userId,
      recipientType: 'user',
      data: options.data,
      priority: options.priority || 'medium',
      expiresAt: options.expiresAt,
    }

    return this.createNotification(notification)
  }

  /**
   * チーム通知を作成
   */
  async notifyTeam(
    teamId: string,
    title: string,
    message: string,
    options: {
      type?: Notification['type']
      category?: Notification['category']
      data?: Record<string, any>
      priority?: Notification['priority']
      expiresAt?: Date
    } = {}
  ): Promise<string> {
    const notification: Omit<Notification, 'id' | 'createdAt' | 'read'> = {
      title,
      message,
      type: options.type || 'info',
      category: options.category || 'general',
      recipientType: 'team',
      teamId,
      data: options.data,
      priority: options.priority || 'medium',
      expiresAt: options.expiresAt,
    }

    return this.createNotification(notification)
  }

  /**
   * 全ユーザー通知を作成
   */
  async notifyAll(
    title: string,
    message: string,
    options: {
      type?: Notification['type']
      category?: Notification['category']
      data?: Record<string, any>
      priority?: Notification['priority']
      expiresAt?: Date
    } = {}
  ): Promise<string> {
    const notification: Omit<Notification, 'id' | 'createdAt' | 'read'> = {
      title,
      message,
      type: options.type || 'info',
      category: options.category || 'general',
      recipientType: 'all',
      data: options.data,
      priority: options.priority || 'medium',
      expiresAt: options.expiresAt,
    }

    return this.createNotification(notification)
  }

  /**
   * テンプレートベースの通知を作成
   */
  async notifyWithTemplate(
    templateId: string,
    recipients: string[] | string,
    variables: Record<string, string>,
    options: {
      category?: Notification['category']
      data?: Record<string, any>
      priority?: Notification['priority']
      expiresAt?: Date
    } = {}
  ): Promise<string[]> {
    // テンプレートを取得
    const templateDoc = await adminDb.collection('notification_templates').doc(templateId).get()
    if (!templateDoc.exists) {
      throw new Error(`通知テンプレート ${templateId} が見つかりません`)
    }

    const template = templateDoc.data() as NotificationTemplate
    if (!template.enabled) {
      throw new Error(`通知テンプレート ${templateId} は無効です`)
    }

    // 変数を置換
    let title = template.title
    let message = template.message

    Object.entries(variables).forEach(([key, value]) => {
      title = title.replace(`{{${key}}}`, value)
      message = message.replace(`{{${key}}}`, value)
    })

    // 受信者リストを正規化
    const recipientList = Array.isArray(recipients) ? recipients : [recipients]

    // 通知を作成
    const notificationIds: string[] = []
    for (const recipientId of recipientList) {
      const notificationId = await this.notifyUser(recipientId, title, message, {
        type: template.type,
        category: options.category || template.category,
        data: options.data,
        priority: options.priority,
        expiresAt: options.expiresAt,
      })
      notificationIds.push(notificationId)
    }

    return notificationIds
  }

  /**
   * ユーザーの通知を取得
   */
  async getUserNotifications(
    userId: string,
    options: {
      unreadOnly?: boolean
      category?: Notification['category']
      limit?: number
      offset?: number
    } = {}
  ): Promise<Notification[]> {
    let query = adminDb.collection('notifications')
      .where('recipientType', 'in', ['user', 'all'])
      .where('recipientId', '==', userId)

    if (options.unreadOnly) {
      query = query.where('read', '==', false)
    }

    if (options.category) {
      query = query.where('category', '==', options.category)
    }

    query = query.orderBy('createdAt', 'desc')

    if (options.limit) {
      query = query.limit(options.limit)
    }

    if (options.offset) {
      query = query.offset(options.offset)
    }

    const snapshot = await query.get()
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Notification[]
  }

  /**
   * チームの通知を取得
   */
  async getTeamNotifications(
    teamId: string,
    options: {
      unreadOnly?: boolean
      category?: Notification['category']
      limit?: number
      offset?: number
    } = {}
  ): Promise<Notification[]> {
    let query = adminDb.collection('notifications')
      .where('recipientType', 'in', ['team', 'all'])
      .where('teamId', '==', teamId)

    if (options.unreadOnly) {
      query = query.where('read', '==', false)
    }

    if (options.category) {
      query = query.where('category', '==', options.category)
    }

    query = query.orderBy('createdAt', 'desc')

    if (options.limit) {
      query = query.limit(options.limit)
    }

    if (options.offset) {
      query = query.offset(options.offset)
    }

    const snapshot = await query.get()
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Notification[]
  }

  /**
   * 通知を既読にする
   */
  async markAsRead(notificationId: string, userId: string): Promise<void> {
    await adminDb.collection('notifications').doc(notificationId).update({
      read: true,
      readAt: new Date(),
      readBy: userId,
    })
  }

  /**
   * 複数の通知を既読にする
   */
  async markMultipleAsRead(notificationIds: string[], userId: string): Promise<void> {
    const batch = adminDb.batch()

    notificationIds.forEach(notificationId => {
      const ref = adminDb.collection('notifications').doc(notificationId)
      batch.update(ref, {
        read: true,
        readAt: new Date(),
        readBy: userId,
      })
    })

    await batch.commit()
  }

  /**
   * 通知を削除
   */
  async deleteNotification(notificationId: string): Promise<void> {
    await adminDb.collection('notifications').doc(notificationId).delete()
  }

  /**
   * 期限切れの通知を削除
   */
  async cleanupExpiredNotifications(): Promise<number> {
    const now = new Date()
    const snapshot = await adminDb.collection('notifications')
      .where('expiresAt', '<', now)
      .get()

    const batch = adminDb.batch()
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref)
    })

    await batch.commit()
    return snapshot.docs.length
  }

  /**
   * 通知統計を取得
   */
  async getNotificationStats(userId: string): Promise<{
    total: number
    unread: number
    byCategory: Record<string, number>
    byPriority: Record<string, number>
  }> {
    const [totalSnapshot, unreadSnapshot] = await Promise.all([
      adminDb.collection('notifications')
        .where('recipientType', 'in', ['user', 'all'])
        .where('recipientId', '==', userId)
        .count()
        .get(),
      adminDb.collection('notifications')
        .where('recipientType', 'in', ['user', 'all'])
        .where('recipientId', '==', userId)
        .where('read', '==', false)
        .count()
        .get(),
    ])

    const total = totalSnapshot.data().count
    const unread = unreadSnapshot.data().count

    // カテゴリ別・優先度別の統計を取得
    const categorySnapshot = await adminDb.collection('notifications')
      .where('recipientType', 'in', ['user', 'all'])
      .where('recipientId', '==', userId)
      .get()

    const byCategory: Record<string, number> = {}
    const byPriority: Record<string, number> = {}

    categorySnapshot.docs.forEach(doc => {
      const data = doc.data()
      byCategory[data.category] = (byCategory[data.category] || 0) + 1
      byPriority[data.priority] = (byPriority[data.priority] || 0) + 1
    })

    return {
      total,
      unread,
      byCategory,
      byPriority,
    }
  }
}

// シングルトンインスタンスをエクスポート
export const notificationManager = NotificationManager.getInstance()

// 便利な関数をエクスポート
export const notifyUser = notificationManager.notifyUser.bind(notificationManager)
export const notifyTeam = notificationManager.notifyTeam.bind(notificationManager)
export const notifyAll = notificationManager.notifyAll.bind(notificationManager)
export const notifyWithTemplate = notificationManager.notifyWithTemplate.bind(notificationManager)
export const getUserNotifications = notificationManager.getUserNotifications.bind(notificationManager)
export const getTeamNotifications = notificationManager.getTeamNotifications.bind(notificationManager)
export const markAsRead = notificationManager.markAsRead.bind(notificationManager)
export const markMultipleAsRead = notificationManager.markMultipleAsRead.bind(notificationManager)
export const deleteNotification = notificationManager.deleteNotification.bind(notificationManager)
export const cleanupExpiredNotifications = notificationManager.cleanupExpiredNotifications.bind(notificationManager)
export const getNotificationStats = notificationManager.getNotificationStats.bind(notificationManager)

