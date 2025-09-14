'use client'

import React, { useState } from 'react'
import Header from './Header'      // ← Header/Sidebar が default export の場合はこちら
import Sidebar from './Sidebar'    //    （named なら { Header } / { Sidebar } に戻す）
import AIChatFloatingButton from '@/components/AIChatFloatingButton'

type AdminLayoutProps = {
  children: React.ReactNode
  title?: string
  showBackButton?: boolean
  hideAIFloatingButton?: boolean
}

export default function AdminLayout({
  children,
  title,
  showBackButton = false,
  hideAIFloatingButton = false,
}: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const toggleSidebar = () => setSidebarOpen(!sidebarOpen)

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-red-50 to-rose-100 dark:from-gray-900 dark:via-red-900/20 dark:to-rose-900/20">
        {/* 背景装飾 */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-red-400/20 to-rose-600/20 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-pink-400/20 to-red-600/20 rounded-full blur-3xl"></div>
        </div>
        
        <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />
        <div className="lg:ml-64">
          <Header title={title} showBackButton={showBackButton} />
          <div className="lg:hidden fixed top-4 left-4 z-50">
            <button
              onClick={toggleSidebar}
              className="p-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md rounded-xl shadow-xl border border-white/20 dark:border-gray-700/50 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-white dark:hover:bg-gray-800 transition-all duration-300 hover:scale-105"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
          <main className="pt-20 px-4 sm:px-6 lg:px-8 relative">
            <div className="max-w-7xl mx-auto">{children}</div>
          </main>
        </div>
        {!hideAIFloatingButton && <AIChatFloatingButton />}
      </div>
  )
}