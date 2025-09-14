'use client'

import React from 'react'
import DynamicTitle from './DynamicTitle'

interface ReloadLoadingProps {
  message?: string
}

export default function ReloadLoading({ 
  message = '認証を確認中...' 
}: ReloadLoadingProps) {
  return (
    <>
      <DynamicTitle title="認証を確認中" isLoading={true} />
      <style jsx>{`
        @keyframes progress {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
      <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-red-50 to-rose-100 dark:from-gray-900 dark:via-red-900/20 dark:to-rose-900/20 flex items-center justify-center z-50">
      {/* 背景装飾 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-red-400/20 to-rose-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-pink-400/20 to-red-600/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-rose-400/10 to-pink-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center space-y-8">
        {/* プログレスバー */}
        <div className="w-full max-w-md">
          <div className="relative">
            {/* 背景バー */}
            <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              {/* プログレスバー */}
              <div className="h-full bg-gradient-to-r from-red-500 via-rose-500 to-pink-600 rounded-full animate-pulse relative">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
              </div>
            </div>
            
            {/* プログレスアニメーション */}
            <div className="absolute top-0 left-0 h-2 w-full">
              <div className="h-full bg-gradient-to-r from-transparent via-red-400/50 to-transparent animate-pulse" style={{
                animation: 'progress 2s ease-in-out infinite'
              }}></div>
            </div>
          </div>
          
          {/* プログレスバーの下にアイコン */}
          <div className="flex justify-center mt-6">
            <div className="p-3 bg-white/20 dark:bg-gray-800/20 rounded-xl backdrop-blur-sm">
              <svg className="h-8 w-8 text-red-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          </div>
        </div>

        {/* メッセージ */}
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-red-600 to-rose-600 dark:from-white dark:via-red-400 dark:to-rose-400 bg-clip-text text-transparent">
            {message}
          </h2>
          
          {/* リロードアイコン */}
          <div className="flex justify-center">
            <div className="p-3 bg-white/20 dark:bg-gray-800/20 rounded-xl backdrop-blur-sm">
              <svg className="h-8 w-8 text-red-500 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
          </div>
          
          {/* ドットアニメーション */}
          <div className="flex justify-center space-x-1">
            <div className="h-2 w-2 bg-red-500 rounded-full animate-bounce"></div>
            <div className="h-2 w-2 bg-rose-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="h-2 w-2 bg-pink-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>

        {/* 装飾的なアイコン */}
        <div className="flex space-x-4 opacity-30">
          <div className="p-2 bg-white/20 dark:bg-gray-800/20 rounded-lg backdrop-blur-sm">
            <svg className="h-6 w-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div className="p-2 bg-white/20 dark:bg-gray-800/20 rounded-lg backdrop-blur-sm">
            <svg className="h-6 w-6 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div className="p-2 bg-white/20 dark:bg-gray-800/20 rounded-lg backdrop-blur-sm">
            <svg className="h-6 w-6 text-pink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </div>
      </div>
    </div>
    </>
  )
}
