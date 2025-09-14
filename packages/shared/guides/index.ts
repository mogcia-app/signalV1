// ガイド管理（共通）
import { adminDb } from '../../lib/firebase/admin'
import { Guide } from '../types'

export async function getPublishedGuides(): Promise<Guide[]> {
  const snapshot = await adminDb
    .collection('guides')
    .where('published', '==', true)
    .orderBy('createdAt', 'desc')
    .get()

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt.toDate(),
    updatedAt: doc.data().updatedAt.toDate()
  } as Guide))
}

export async function getGuideById(guideId: string): Promise<Guide | null> {
  const doc = await adminDb.collection('guides').doc(guideId).get()
  if (!doc.exists) return null

  const data = doc.data()!
  return {
    id: doc.id,
    ...data,
    createdAt: data.createdAt.toDate(),
    updatedAt: data.updatedAt.toDate()
  } as Guide
}
