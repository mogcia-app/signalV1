'use client'

import React from 'react'
import ToolHeader from './ToolHeader'
import ToolSidebar from './ToolSidebar'
import FloatingAIButton from './FloatingAIButton'
import { ToolAuthProvider } from '@/contexts/ToolAuthContext'
import MaintenanceModeGuard from '@/components/MaintenanceModeGuard'

interface ToolLayoutProps {
  children: React.ReactNode
  title: string
  subtitle?: string
}

export default function ToolLayout({ children, title, subtitle }: ToolLayoutProps) {
  return (
    <MaintenanceModeGuard>
      <ToolAuthProvider>
        <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
          <ToolHeader />
          <div className="flex pt-16">
            <ToolSidebar />
            <main className="flex-1 ml-50 p-0">
              <div className="bg-white mt-4 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-8 py-3">
                <div className="max-w-7xl mx-auto flex items-start">
                  <div className="w-1 h-4.5 mt-1.5 bg-[#ff8a15] rounded-full mr-4 flex-shrink-0"></div>
                  <div>
                    <h1 className="text-[18px] font-bold text-slate-800 dark:text-slate-200">
                      {title}
                    </h1>
                    {subtitle && (
                      <p className="text-[12px] text-slate-600 dark:text-slate-400 mt-1">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div className="p-8">
                <div className="max-w-7xl mx-auto">
                  {children}
                </div>
              </div>
            </main>
          </div>
          
          {/* フローティングAIボタン */}
          <FloatingAIButton />
        </div>
      </ToolAuthProvider>
    </MaintenanceModeGuard>
  )
}
