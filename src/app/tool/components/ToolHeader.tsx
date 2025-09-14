'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import { useRouter, usePathname } from 'next/navigation'
import NotificationIcon from './NotificationIcon'

interface ToolHeaderProps {
  showSNSSelector?: boolean
}

export default function ToolHeader({ showSNSSelector = true }: ToolHeaderProps) {
  const { user, userInfo, signOut } = useToolAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [selectedSNS, setSelectedSNS] = useState('instagram')
  const [showAccountMenu, setShowAccountMenu] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const accountMenuRef = useRef<HTMLDivElement>(null)

  // パスからSNSを判定
  useEffect(() => {
    if (pathname.includes('/instagram')) {
      setSelectedSNS('instagram')
    } else if (pathname.includes('/x')) {
      setSelectedSNS('x')
    } else if (pathname.includes('/youtube')) {
      setSelectedSNS('youtube')
    } else if (pathname.includes('/tiktok')) {
      setSelectedSNS('tiktok')
    }
  }, [pathname])

  // SNS選択時のルーティング
  const handleSNSChange = (sns: string) => {
    setSelectedSNS(sns)
    router.push(`/tool/${sns}`)
  }

  // アカウントメニューの外側クリックで閉じる
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setShowAccountMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  // ログアウト処理
  const handleLogout = async () => {
    if (isLoggingOut) return // 重複実行を防止
    
    try {
      setIsLoggingOut(true)
      console.log('🔍 ToolHeader: ログアウト開始')
      await signOut()
      console.log('✅ ToolHeader: ログアウト完了、ログインページにリダイレクト')
      
      // ログインページにリダイレクト
      router.push('/tool/login')
      
      // 念のため、少し遅延してからページをリロード（状態の確実なクリア）
      setTimeout(() => {
        window.location.href = '/tool/login'
      }, 100)
    } catch (error) {
      console.error('❌ ToolHeader: ログアウトエラー:', error)
      // エラーが発生してもログインページにリダイレクト
      router.push('/tool/login')
    } finally {
      setShowAccountMenu(false)
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="header bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 fixed top-0 left-0 right-0 z-40">
      <div className="flex items-center justify-between px-6 py-4">
        {/* ロゴ */}
        <div 
          className="logo cursor-pointer text-2xl font-bold text-slate-800 dark:text-slate-200"
          onClick={() => router.push('/tool')}
        >
          Signal<span className="logo-dot text-[#ff8a15]">.</span>
        </div>
        
        {/* ヘッダー右側 */}
        <div className="header-right flex items-center space-x-6">
          {/* 通知アイコン */}
          <NotificationIcon />
          
          {/* SNSセレクタ */}
          <select 
            id="snsSelector"
            value={selectedSNS}
            onChange={(e) => handleSNSChange(e.target.value)}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
          >
            <option value="instagram">Instagram</option>
            <option value="x">X</option>
            <option value="youtube">YouTube</option>
            <option value="tiktok">TikTok</option>
          </select>
          
          {/* アカウントメニュー */}
          {user && (
            <div className="relative" ref={accountMenuRef}>
              <button
                onClick={() => setShowAccountMenu(!showAccountMenu)}
                className="flex items-center space-x-2 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <div className="w-8 h-8 bg-gradient-to-br from-[#ff8a15] to-orange-600 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-semibold">
                    {(userInfo?.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-slate-700 dark:text-slate-300 font-medium">
                  {userInfo?.displayName || user.email?.split('@')[0] || 'ユーザー'}
                </span>
                <svg 
                  className={`w-4 h-4 text-slate-500 transition-transform ${showAccountMenu ? 'rotate-180' : ''}`}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* ドロップダウンメニュー */}
              {showAccountMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-2 z-50">
                  {/* ユーザー情報 */}
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {userInfo?.displayName || 'ユーザー'}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {user.email}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                      利用可能: {userInfo?.sns?.join(', ') || 'なし'}
                    </p>
                  </div>

                  {/* メニューアイテム */}
                  <button
                    onClick={() => {
                      router.push('/tool/mypage')
                      setShowAccountMenu(false)
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span>マイページ</span>
                  </button>

                  <button
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isLoggingOut ? (
                      <>
                        <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>ログアウト中...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>ログアウト</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
