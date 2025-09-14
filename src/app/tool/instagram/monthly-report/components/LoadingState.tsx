import React from 'react'

export default function LoadingState() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-center space-y-6">
        {/* メインローディングアニメーション */}
        <div className="relative mx-auto">
          {/* 外側のリング */}
          <div className="w-16 h-16 border-4 border-blue-200 dark:border-blue-800 rounded-full animate-spin">
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 dark:border-t-blue-400 animate-pulse"></div>
          </div>
          
          {/* 内側のドット */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-bounce"></div>
          </div>
          
          {/* 装飾的なパーティクル */}
          <div className="absolute -top-2 -right-2">
            <div className="w-2 h-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-ping"></div>
          </div>
          <div className="absolute -bottom-2 -left-2">
            <div className="w-2 h-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 animate-ping" style={{ animationDelay: '0.5s' }}></div>
          </div>
        </div>

        {/* メッセージ */}
        <div className="space-y-2">
          <p className="text-lg font-semibold text-slate-700 dark:text-slate-300">月次レポートを分析中...</p>
          <div className="flex justify-center space-x-1">
            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce"></div>
            <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
            <div className="w-1.5 h-1.5 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
          </div>
        </div>
      </div>
    </div>
  )
}





