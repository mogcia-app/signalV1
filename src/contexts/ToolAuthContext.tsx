'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut as firebaseSignOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'

// 開発中認証スキップ機能（無効化）
const SKIP_TOOL_AUTH = false

interface ToolUser {
  id: string
  email: string
  name: string
  sns: string[]
  plan: 'free' | 'premium' | 'enterprise'
  status: 'active' | 'inactive'
}

interface ToolAuthContextType {
  user: ToolUser | null
  firebaseUser: User | null
  userInfo: any | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<boolean>
  refreshUserInfo: () => Promise<void>
  getIdToken: () => Promise<string | null>
}

const ToolAuthContext = createContext<ToolAuthContextType | undefined>(undefined)

export function ToolAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ToolUser | null>(null)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [userInfo, setUserInfo] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)

  // 開発中認証スキップの場合のダミーデータ設定
  useEffect(() => {
    if (SKIP_TOOL_AUTH) {
      console.log('🔧 開発中: Tool認証をスキップします')
      const dummyUser: ToolUser = {
        id: 'dev-user-tool',
        email: 'dev@example.com',
        name: '開発者（Tool）',
        sns: ['instagram', 'x', 'youtube', 'tiktok'], // 全SNS権限付与
        plan: 'enterprise',
        status: 'active'
      }
      const dummyUserInfo = {
        displayName: '開発者（Tool）',
        email: 'dev@example.com',
        sns: ['instagram', 'x', 'youtube', 'tiktok'],
        plan: 'enterprise',
        status: 'active',
        // AI設定も追加
        aiProfiles: {
          instagram: {
            businessType: 'テスト用ビジネス',
            targetAudience: 'テスト用ターゲット',
            contentStrategy: 'テスト用戦略',
            painPoints: 'テスト用課題',
            teamStructure: 'テスト用チーム',
            goals: 'テスト用目標'
          }
        }
      }
      setUser(dummyUser)
      setUserInfo(dummyUserInfo)
      setLoading(false)
      return
    }

    // 独立したFirebase認証の状態を監視
    const unsubscribe = auth.onAuthStateChanged(async (firebaseUserState: User | null) => {
      setFirebaseUser(firebaseUserState)
      
      if (firebaseUserState) {
        // ユーザー情報を取得
        try {
          const idToken = await firebaseUserState.getIdToken()
          const response = await fetch('/api/auth/user-info', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify({ idToken }),
          })

          if (response.ok) {
            const responseData = await response.json()
            const userData = responseData.userInfo // APIレスポンスは { userInfo: ... } の形式
            
            console.log('取得したユーザーデータ:', userData)
            
            setUser({
              id: firebaseUserState.uid,
              email: firebaseUserState.email || '',
              name: userData.displayName || firebaseUserState.displayName || '',
              sns: userData.sns || [],
              plan: userData.plan || 'free',
              status: userData.status || 'active'
            })
            setUserInfo({
              ...userData,
              sns: userData.sns || []
            })
          } else {
            // ユーザー情報取得に失敗した場合、基本情報のみ設定
            setUser({
              id: firebaseUserState.uid,
              email: firebaseUserState.email || '',
              name: firebaseUserState.displayName || '',
              sns: [],
              plan: 'free',
              status: 'active'
            })
            setUserInfo(null)
          }
        } catch (error) {
          console.error('ユーザー情報取得エラー:', error)
          setUser({
            id: firebaseUserState.uid,
            email: firebaseUserState.email || '',
            name: firebaseUserState.displayName || '',
            sns: [],
            plan: 'free',
            status: 'active'
          })
          setUserInfo(null)
        }
      } else {
        setUser(null)
        setUserInfo(null)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  // IDトークンを取得
  const getIdToken = async (): Promise<string | null> => {
    // 開発中認証スキップの場合はダミートークンを返す
    if (SKIP_TOOL_AUTH) {
      return 'dummy-token-tool'
    }
    
    if (!firebaseUser) return null
    try {
      return await firebaseUser.getIdToken()
    } catch (error) {
      console.error('IDトークン取得エラー:', error)
      return null
    }
  }

  // ユーザー情報を更新
  const refreshUserInfo = async () => {
    if (!user) return
    
    // 開発中認証スキップの場合は何もしない
    if (SKIP_TOOL_AUTH) {
      console.log('🔧 開発中: ユーザー情報更新をスキップします')
      return
    }
    
    try {
      const idToken = await getIdToken()
      if (!idToken) return
      
      const response = await fetch('/api/auth/user-info', {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const responseData = await response.json()
        const userData = responseData.userInfo
        
        console.log('更新されたユーザーデータ:', userData)
        
        setUserInfo(userData)
        
        // userステートも更新
        if (userData) {
          setUser({
            id: user.id,
            email: user.email,
            name: userData.displayName || user.name,
            sns: userData.sns || [],
            plan: userData.plan || 'free',
            status: userData.status || 'active'
          })
        }
      }
    } catch (error) {
      console.error('ユーザー情報更新エラー:', error)
    }
  }

  // サインイン（Firebase認証を使用）
  const signIn = async (email: string, password: string): Promise<boolean> => {
    // 開発中認証スキップの場合は常に成功
    if (SKIP_TOOL_AUTH) {
      console.log('🔧 開発中: サインインをスキップします')
      return true
    }
    
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const idToken = await userCredential.user.getIdToken()
      
      const response = await fetch('/api/auth/session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ idToken }),
      })

      if (response.ok) {
        return true
      }
      return false
    } catch (error) {
      console.error('サインインエラー:', error)
      return false
    }
  }

  // サインアップ（Firebase認証を使用）
  const signUp = async (email: string, password: string, name: string): Promise<boolean> => {
    // 開発中認証スキップの場合は常に成功
    if (SKIP_TOOL_AUTH) {
      console.log('🔧 開発中: サインアップをスキップします')
      return true
    }
    
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password)
      const idToken = await userCredential.user.getIdToken()
      
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ idToken, name }),
      })

      if (response.ok) {
        return true
      }
      return false
    } catch (error) {
      console.error('サインアップエラー:', error)
      return false
    }
  }

  // サインアウト（Firebase認証を使用）
  const signOut = async (): Promise<void> => {
    try {
      console.log('🔍 ログアウト開始')
      
      // Firebase Authからサインアウト
      await firebaseSignOut(auth)
      console.log('✅ Firebase Auth からサインアウト完了')
      
      // ローカル状態をクリア
      setUser(null)
      setFirebaseUser(null)
      setUserInfo(null)
      console.log('✅ ローカル状態をクリア完了')
      
      // セッションクリア用のAPIを呼び出し（オプション）
      try {
        await fetch('/api/auth/logout', { method: 'POST' })
        console.log('✅ セッションクリアAPI呼び出し完了')
      } catch (apiError) {
        console.warn('⚠️ セッションクリアAPI呼び出し失敗（無視）:', apiError)
      }
      
      console.log('✅ ログアウト完了')
    } catch (error) {
      console.error('❌ ログアウトエラー:', error)
      // エラーが発生してもローカル状態はクリア
      setUser(null)
      setFirebaseUser(null)
      setUserInfo(null)
    }
  }

  const value = {
    user,
    firebaseUser,
    userInfo,
    loading,
    signIn,
    signOut,
    signUp,
    refreshUserInfo,
    getIdToken,
  }

  return <ToolAuthContext.Provider value={value}>{children}</ToolAuthContext.Provider>
}

export function useToolAuth() {
  const context = useContext(ToolAuthContext)
  if (context === undefined) {
    throw new Error('useToolAuth must be used within a ToolAuthProvider')
  }
  return context
}
