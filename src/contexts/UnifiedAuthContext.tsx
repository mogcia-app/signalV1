'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { usePathname, useRouter } from 'next/navigation'

interface UserInfo {
  uid: string
  email: string
  displayName: string
  role: 'admin' | 'user'
  permissions: string[]
  sns?: string[]
  plan?: string
  status?: string
  aiProfiles?: any
}

interface AuthContextType {
  user: User | null
  userInfo: UserInfo | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  signOut: () => Promise<void>
  refreshUserInfo: () => Promise<void>
  hasPermission: (permission: string) => boolean
  isAdmin: boolean
}

const UnifiedAuthContext = createContext<AuthContextType | undefined>(undefined)

export function UnifiedAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const pathname = usePathname()
  const router = useRouter()

  // クライアントタイプを決定
  const clientType = pathname?.startsWith('/admin') ? 'admin' : 'tool'

  // 認証状態を監視
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)
      
      if (firebaseUser) {
        await authenticateUser(firebaseUser)
      } else {
        setUserInfo(null)
      }
      
      setLoading(false)
    })

    return () => unsubscribe()
  }, [clientType])

  // 統一認証APIを呼び出し
  const authenticateUser = async (firebaseUser: User) => {
    try {
      const idToken = await firebaseUser.getIdToken(true)
      
      const response = await fetch('/api/auth/unified', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          idToken, 
          clientType 
        }),
        credentials: 'include'
      })

      if (response.ok) {
        const data = await response.json()
        setUserInfo(data.user)
        
        // 権限に基づくリダイレクト
        handleRoleBasedRedirect(data.user.role)
      } else {
        const errorData = await response.json()
        console.error('認証失敗:', errorData)
        setUserInfo(null)
      }
    } catch (error) {
      console.error('認証エラー:', error)
      setUserInfo(null)
    }
  }

  // 役割に基づくリダイレクト
  const handleRoleBasedRedirect = (role: string) => {
    if (role === 'admin' && pathname?.startsWith('/tool')) {
      router.push('/admin/dashboard')
    } else if (role === 'user' && pathname?.startsWith('/admin')) {
      router.push('/tool')
    }
  }

  // サインイン
  const signIn = async (email: string, password: string) => {
    try {
      const { signInWithEmailAndPassword } = await import('firebase/auth')
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      
      // 認証は onAuthStateChanged で自動的に処理される
      return { success: true }
    } catch (error: any) {
      console.error('サインインエラー:', error)
      
      // エラーメッセージの日本語化
      let errorMessage = 'ログインに失敗しました'
      switch (error.code) {
        case 'auth/user-not-found':
          errorMessage = 'このメールアドレスのユーザーが見つかりません'
          break
        case 'auth/wrong-password':
          errorMessage = 'パスワードが正しくありません'
          break
        case 'auth/invalid-email':
          errorMessage = 'メールアドレスの形式が正しくありません'
          break
        case 'auth/user-disabled':
          errorMessage = 'このアカウントは無効化されています'
          break
        case 'auth/too-many-requests':
          errorMessage = 'ログイン試行回数が多すぎます。しばらく待ってから再試行してください'
          break
      }
      
      return { success: false, error: errorMessage }
    }
  }

  // サインアウト
  const signOut = async () => {
    try {
      // セッションCookieを削除
      await fetch('/api/auth/logout', { 
        method: 'POST',
        credentials: 'include'
      })
      
      // Firebase Authからログアウト
      await firebaseSignOut(auth)
      
      // 状態をリセット
      setUser(null)
      setUserInfo(null)
      
      // ログインページにリダイレクト
      router.push(clientType === 'admin' ? '/admin/login' : '/tool/login')
    } catch (error) {
      console.error('サインアウトエラー:', error)
    }
  }

  // ユーザー情報を更新
  const refreshUserInfo = async () => {
    if (user) {
      await authenticateUser(user)
    }
  }

  // 権限チェック
  const hasPermission = (permission: string): boolean => {
    if (!userInfo) return false
    return userInfo.permissions.includes(permission)
  }

  // 管理者チェック
  const isAdmin = userInfo?.role === 'admin'

  const value = {
    user,
    userInfo,
    loading,
    signIn,
    signOut,
    refreshUserInfo,
    hasPermission,
    isAdmin
  }

  return (
    <UnifiedAuthContext.Provider value={value}>
      {children}
    </UnifiedAuthContext.Provider>
  )
}

export function useUnifiedAuth() {
  const context = useContext(UnifiedAuthContext)
  if (context === undefined) {
    throw new Error('useUnifiedAuth must be used within a UnifiedAuthProvider')
  }
  return context
}
