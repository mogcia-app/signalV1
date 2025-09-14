'use client'

import React from 'react'
import DynamicTitle from './DynamicTitle'

interface AuthLoadingProps {
  message?: string
  showProgress?: boolean
  progress?: number
}

export default function AuthLoading({ 
  message = '認証中...', 
  showProgress = false,
  progress = 0 
}: AuthLoadingProps) {
  return (
    <>
      <DynamicTitle title="認証中" isLoading={true} />
      <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-red-50 to-rose-100 dark:from-gray-900 dark:via-red-900/20 dark:to-rose-900/20 flex items-center justify-center z-50">
      {/* 背景装飾 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-red-400/20 to-rose-600/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-pink-400/20 to-red-600/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-r from-rose-400/10 to-pink-400/10 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="relative z-10 flex flex-col items-center justify-center space-y-8">
        {/* メインローディングアニメーション */}
        <div className="relative">
          {/* 外側の大きなリング */}
          <div className="h-32 w-32 rounded-full border-4 border-gray-200 dark:border-gray-700 animate-spin">
            <div className="absolute inset-0 rounded-full border-4 border-transparent bg-gradient-to-r from-red-500 via-rose-500 to-pink-600 animate-pulse"></div>
          </div>
          
          {/* 中間のリング */}
          <div className="absolute inset-4 h-24 w-24 rounded-full border-2 border-gray-300 dark:border-gray-600 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}>
            <div className="absolute inset-0 rounded-full border-2 border-transparent bg-gradient-to-r from-rose-500 to-pink-500 animate-pulse"></div>
          </div>
          
          {/* 内側のドット */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-6 w-6 rounded-full bg-gradient-to-r from-red-500 to-pink-600 animate-bounce"></div>
          </div>
          
          {/* 装飾的なパーティクル */}
          <div className="absolute -top-4 -right-4">
            <div className="h-3 w-3 rounded-full bg-gradient-to-r from-red-500 to-rose-500 animate-ping"></div>
          </div>
          <div className="absolute -bottom-4 -left-4">
            <div className="h-3 w-3 rounded-full bg-gradient-to-r from-pink-500 to-red-500 animate-ping" style={{ animationDelay: '0.5s' }}></div>
          </div>
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2">
            <div className="h-2 w-2 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 animate-ping" style={{ animationDelay: '1s' }}></div>
          </div>
          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-2">
            <div className="h-2 w-2 rounded-full bg-gradient-to-r from-pink-500 to-rose-500 animate-ping" style={{ animationDelay: '1.5s' }}></div>
          </div>
        </div>

        {/* メッセージ */}
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 via-red-600 to-rose-600 dark:from-white dark:via-red-400 dark:to-rose-400 bg-clip-text text-transparent">
            {message}
          </h2>
          
          {/* プログレスバー */}
          {showProgress && (
            <div className="w-64 bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-red-500 to-rose-600 rounded-full transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              ></div>
            </div>
          )}
          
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
