'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

interface HeaderProps {
  title?: string
  showBackButton?: boolean
}

export default function Header({ title, showBackButton = false }: HeaderProps) {
  const router = useRouter()
  const { user, signOut } = useAuth()

  const handleLogout = async () => {
    try {
      await signOut()
      router.push('/admin/login')
    } catch (error) {
      console.error('ログアウトエラー:', error)
    }
  }

  // ユーザーのイニシャルを取得
  const getUserInitial = (email: string) => {
    return email.charAt(0).toUpperCase()
  }

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-64 bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl shadow-lg border-b border-white/20 dark:border-gray-700/50 z-20">
      <div className="flex items-center h-16 px-4 sm:px-6 lg:px-8">
        

        {/* 右側: ユーザー情報とログアウト */}
        <div className="flex items-center space-x-4 ml-auto">
          {/* ユーザー情報 */}
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 bg-gradient-to-br from-red-500 via-rose-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-sm font-bold text-white">
                {user ? getUserInitial(user.email || '') : 'A'}
              </span>
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {user?.displayName || 'Admin User'}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {user?.email || 'admin@signal.com'}
              </p>
            </div>
          </div>

          {/* ログアウトボタン */}
          <button
            onClick={handleLogout}
            className="flex items-center space-x-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all duration-300 group"
          >
            <svg className="h-4 w-4 group-hover:scale-110 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="hidden sm:block">ログアウト</span>
          </button>
        </div>
      </div>
    </header>
  )
}
