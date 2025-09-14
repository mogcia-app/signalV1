import { initializeApp, getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'

// 管理者用の独立したFirebase設定
const adminFirebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
}

// 管理者用の独立したFirebaseアプリを初期化
let adminApp
try {
  const existingApps = getApps()
  const existingAdminApp = existingApps.find(app => app.name === 'admin')
  
  if (existingAdminApp) {
    adminApp = existingAdminApp
    console.log('既存の管理者用Firebaseアプリを使用')
  } else {
    adminApp = initializeApp(adminFirebaseConfig, 'admin')
    console.log('新しい管理者用Firebaseアプリを初期化')
  }
} catch (error) {
  console.error('管理者用Firebase初期化エラー:', error)
  adminApp = initializeApp(adminFirebaseConfig, 'admin')
}

export const adminAuth = getAuth(adminApp)

// 管理者用の認証状態を管理するためのキー
export const ADMIN_AUTH_KEY = 'admin_auth_state'
