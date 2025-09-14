// src/lib/firebase.ts
import { initializeApp, getApps, getApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
}

// デバッグ用ログ
console.log('=== Firebase設定 ===')
console.log('apiKey:', process.env.NEXT_PUBLIC_FIREBASE_API_KEY ? '設定済み' : '未設定')
console.log('authDomain:', process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ? '設定済み' : '未設定')
console.log('projectId:', process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ? '設定済み' : '未設定')
console.log('storageBucket:', process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ? '設定済み' : '未設定')
console.log('messagingSenderId:', process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ? '設定済み' : '未設定')
console.log('appId:', process.env.NEXT_PUBLIC_FIREBASE_APP_ID ? '設定済み' : '未設定')

// Tool側用のデフォルトFirebaseアプリを初期化
let app
try {
  // 既存のアプリがあるかチェック
  const existingApps = getApps()
  const defaultApp = existingApps.find(app => app.name === '[DEFAULT]')
  
  if (defaultApp) {
    app = defaultApp
    console.log('既存のデフォルトFirebaseアプリを使用')
  } else {
    app = initializeApp(firebaseConfig)
    console.log('新しいデフォルトFirebaseアプリを初期化')
  }
} catch (error) {
  console.error('Firebase初期化エラー:', error)
  app = initializeApp(firebaseConfig)
}

export const auth = getAuth(app)
export const db = getFirestore(app)
export const storage = getStorage(app)