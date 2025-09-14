'use client'

import React from 'react'

interface PageLoadingProps {
  message?: string
  showSkeleton?: boolean
}

export default function PageLoading({ 
  message = '読み込み中...', 
  showSkeleton = false 
}: PageLoadingProps) {
  if (showSkeleton) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* ヘッダースケルトン */}
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-lg w-48"></div>
            <div className="h-4 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-64"></div>
          </div>
          <div className="h-10 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-lg w-24"></div>
        </div>

        {/* カードスケルトン */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 dark:border-gray-700/50 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="h-12 w-12 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-xl"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-20"></div>
                  <div className="h-8 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-16"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-full"></div>
                <div className="h-3 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-3/4"></div>
              </div>
            </div>
          ))}
        </div>

        {/* コンテンツスケルトン */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-xl rounded-2xl shadow-xl border border-white/20 dark:border-gray-700/50 p-6">
              <div className="flex items-center mb-6">
                <div className="h-8 w-8 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-lg mr-3"></div>
                <div className="h-6 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-32"></div>
              </div>
              <div className="space-y-4">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-700/50 dark:to-slate-700/50 rounded-xl">
                    <div className="flex items-center space-x-4">
                      <div className="h-3 w-3 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded-full"></div>
                      <div className="h-4 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-24"></div>
                    </div>
                    <div className="h-6 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-700 dark:to-gray-600 rounded w-16"></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center justify-center py-12 space-y-6">
      {/* メインローディングアニメーション */}
      <div className="relative">
        {/* 外側のリング */}
        <div className="h-16 w-16 rounded-full border-4 border-gray-200 dark:border-gray-700 animate-spin">
          <div className="absolute inset-0 rounded-full border-4 border-transparent bg-gradient-to-r from-blue-500 to-indigo-600 animate-pulse"></div>
        </div>
        
        {/* 内側のドット */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-4 w-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 animate-bounce"></div>
        </div>
        
        {/* 装飾的なパーティクル */}
        <div className="absolute -top-2 -right-2">
          <div className="h-2 w-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-ping"></div>
        </div>
        <div className="absolute -bottom-2 -left-2">
          <div className="h-2 w-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 animate-ping" style={{ animationDelay: '0.5s' }}></div>
        </div>
      </div>

      {/* メッセージ */}
      <div className="text-center">
        <p className="text-lg font-semibold text-gray-700 dark:text-gray-300 animate-pulse">
          {message}
        </p>
        
        {/* ドットアニメーション */}
        <div className="flex justify-center space-x-1 mt-2">
          <div className="h-1.5 w-1.5 bg-blue-500 rounded-full animate-bounce"></div>
          <div className="h-1.5 w-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="h-1.5 w-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      </div>
    </div>
  )
}
