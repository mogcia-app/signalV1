import 'server-only'
import { getApps, initializeApp, cert, App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'

let app: App

if (!getApps().length) {
  console.log('=== Firebase Admin SDK 初期化開始 ===')
  console.log('FIREBASE_PROJECT_ID:', process.env.FIREBASE_PROJECT_ID)
  console.log('FIREBASE_CLIENT_EMAIL:', process.env.FIREBASE_CLIENT_EMAIL)
  console.log('FIREBASE_PRIVATE_KEY exists:', !!process.env.FIREBASE_PRIVATE_KEY)
  console.log('privateKey length:', process.env.FIREBASE_PRIVATE_KEY?.length)
  
  const privateKey = process.env.FIREBASE_PRIVATE_KEY
  if (!privateKey) {
    console.error('FIREBASE_PRIVATE_KEY environment variable is not set')
    throw new Error('FIREBASE_PRIVATE_KEY environment variable is not set')
  }

  try {
    app = initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID,
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // ここが超重要：\n を実際の改行に戻す
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
      storageBucket: `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`,
    })
    console.log('=== Firebase Admin SDK 初期化成功 ===')
    console.log('Project ID:', process.env.FIREBASE_PROJECT_ID)
    console.log('Storage Bucket:', `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`)
  } catch (error) {
    console.error('=== Firebase Admin SDK 初期化エラー ===', error)
    throw error
  }
} else {
  app = getApps()[0]
  console.log('=== Firebase Admin SDK 既存アプリ使用 ===')
  
  // 既存アプリにStorage設定がない場合は警告を表示
  if (!app.options.storageBucket) {
    console.warn('=== 既存アプリにStorage設定がありません ===')
    console.warn('Storage機能を使用する場合は、開発サーバーを再起動してください')
    console.warn('Storage Bucket:', `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`)
  } else {
    console.log('Storage Bucket:', app.options.storageBucket)
  }
}

export const adminAuth = getAuth(app)
export const adminDb = getFirestore(app)
export const adminFirestore = getFirestore(app)
export const adminStorage = getStorage(app)

// Storage設定のデバッグ情報
console.log('=== Firebase Storage設定確認 ===')
console.log('App options:', app.options)
console.log('Storage bucket:', app.options.storageBucket)
console.log('Project ID:', app.options.projectId)

// Admin Auth設定の確認
console.log('=== Firebase Admin Auth設定確認 ===')
console.log('Admin Auth app:', adminAuth.app.name)
console.log('Admin Auth project ID:', adminAuth.app.options.projectId)

