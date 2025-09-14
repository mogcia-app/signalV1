'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, onAuthStateChanged, signOut as firebaseSignOut, signInWithEmailAndPassword } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { ADMIN_AUTH_KEY } from '@/lib/firebase-admin'
import { usePathname } from 'next/navigation'

interface UserInfo {
  uid: string
  email: string
  displayName: string
  sns: string[]
  plan: 'trial' | 'annual'
  planStartDate?: Date | null
  planEndDate?: Date | null
  usage: 'solo' | 'team'
  status: 'active' | 'inactive' | 'suspended'
  role?: 'admin' | 'user'
  teamInfo?: {
    teamName: string
    teamSize: number
  } | null
  aiProfiles?: {
    [key in 'instagram' | 'x' | 'tiktok' | 'youtube']?: {
      businessType: string
      targetAudience: string
      contentStrategy: string
      painPoints: string
      teamStructure: string
      goals: string
    }
  }
}

interface AuthContextType {
  user: User | null
  userInfo: UserInfo | null
  loading: boolean
  isReloading: boolean
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
  refreshUserInfo: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [isReloading, setIsReloading] = useState(false)
  const pathname = usePathname()
  
  // リロード検知
  useEffect(() => {
    // ページがリロードされたかどうかを検知
    const isPageReloaded = sessionStorage.getItem('isReloading') === 'true'
    
    if (isPageReloaded) {
      setIsReloading(true)
      // リロード状態をクリア
      sessionStorage.removeItem('isReloading')
      
      // リロード表示を少し長めに表示してから認証確認に移行
      const timer = setTimeout(() => {
        setIsReloading(false)
      }, 1000)
      
      return () => clearTimeout(timer)
    }
    
    // ページを離れる前にリロード状態をマーク
    const handleBeforeUnload = () => {
      sessionStorage.setItem('isReloading', 'true')
    }
    
    window.addEventListener('beforeunload', handleBeforeUnload)
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [])
  
  // 管理者用の独立した認証状態を監視
  useEffect(() => {
    // 開発環境でも認証を要求
    console.log('[AuthContext] 認証状態を監視します')

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (firebaseUser) {
        // 管理者権限をチェック
        try {
          const idToken = await firebaseUser.getIdToken()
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
            const userData = responseData.userInfo
            
            // 管理者権限をチェック
            if (userData && userData.role === 'admin') {
              setUser(firebaseUser)
              setUserInfo(userData)
              // 管理者認証状態をローカルストレージに保存
              localStorage.setItem(ADMIN_AUTH_KEY, 'true')
            } else {
              // 管理者権限がない場合はログアウト
              await firebaseSignOut(auth)
              localStorage.removeItem(ADMIN_AUTH_KEY)
            }
          } else {
            // ユーザー情報取得に失敗した場合はログアウト
            await firebaseSignOut(auth)
            localStorage.removeItem(ADMIN_AUTH_KEY)
          }
        } catch (error) {
          console.error('管理者認証エラー:', error)
          await firebaseSignOut(auth)
          localStorage.removeItem(ADMIN_AUTH_KEY)
        }
      } else {
        setUser(null)
        setUserInfo(null)
        localStorage.removeItem(ADMIN_AUTH_KEY)
      }
      setLoading(false)
      // 認証状態が確定したらリロード状態を解除（少し遅延）
      setTimeout(() => {
        setIsReloading(false)
      }, 200)
    })

    return () => unsubscribe()
  }, [])

  // 管理者ログイン関数
  const signIn = async (email: string, password: string): Promise<boolean> => {
    try {
      console.log('=== 管理者ログイン開始 ===')
      console.log('Email:', email)
      
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      console.log('Firebase認証成功:', userCredential.user.uid)
      
      const idToken = await userCredential.user.getIdToken()
      console.log('ID Token取得成功')
      
      // 管理者権限をチェック
      const response = await fetch('/api/auth/user-info', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify({ idToken }),
      })

      console.log('API応答ステータス:', response.status)

      if (response.ok) {
        const responseData = await response.json()
        console.log('API応答データ:', responseData)
        const userData = responseData.userInfo
        console.log('ユーザーデータ:', userData)
        console.log('ユーザーのrole:', userData?.role)
        
        if (userData && userData.role === 'admin') {
          console.log('管理者権限確認成功')
          localStorage.setItem(ADMIN_AUTH_KEY, 'true')
          return true
        } else {
          console.log('管理者権限なし、ログアウト実行')
          await firebaseSignOut(auth)
          return false
        }
      } else {
        const errorData = await response.text()
        console.error('API応答エラー:', response.status, errorData)
        await firebaseSignOut(auth)
        return false
      }
    } catch (error) {
      console.error('管理者ログインエラー:', error)
      return false
    }
  }

  // 管理者ログアウト関数
  const signOut = async (): Promise<void> => {
    try {
      await firebaseSignOut(auth)
      localStorage.removeItem(ADMIN_AUTH_KEY)
      setUser(null)
      setUserInfo(null)
    } catch (error) {
      console.error('管理者ログアウトエラー:', error)
    }
  }


  const refreshUserInfo = async () => {
    if (user) {
      try {
        const idToken = await user.getIdToken()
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
          const userData = responseData.userInfo
          
          if (userData && userData.role === 'admin') {
            setUserInfo(userData)
          } else {
            await firebaseSignOut(auth)
            localStorage.removeItem(ADMIN_AUTH_KEY)
          }
        }
      } catch (error) {
        console.error('ユーザー情報更新エラー:', error)
      }
    }
  }

  const value = {
    user,
    userInfo,
    loading,
    isReloading,
    signIn,
    signOut,
    refreshUserInfo,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
