// 通知システム（共通）
import { adminDb } from '../../lib/firebase/admin'
import { Notification } from '../types'

export async function createNotification(
  userId: string,
  title: string,
  message: string,
  type: 'info' | 'warning' | 'error' | 'success' = 'info'
): Promise<void> {
  await adminDb.collection('notifications').add({
    userId,
    title,
    message,
    type,
    read: false,
    createdAt: new Date()
  })
}

export async function getUserNotifications(userId: string): Promise<Notification[]> {
  const snapshot = await adminDb
    .collection('notifications')
    .where('userId', '==', userId)
    .orderBy('createdAt', 'desc')
    .get()

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt.toDate()
  } as Notification))
}

export async function markNotificationAsRead(notificationId: string): Promise<void> {
  await adminDb.collection('notifications').doc(notificationId).update({
    read: true,
    readAt: new Date()
  })
}
