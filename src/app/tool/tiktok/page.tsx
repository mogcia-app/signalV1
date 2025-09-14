'use client'

import React from 'react'
import ToolLayout from '../components/ToolLayout'
import SNSPermissionGuard from '../components/SNSPermissionGuard'

export default function TikTokPage() {
  return (
    <ToolLayout title="TikTok ツール">
      <SNSPermissionGuard snsKey="tiktok" snsName="TikTok" title="TikTok ツール">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* TikTok専用の統計カード */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl">🎵</span>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">67</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">動画</p>
            </div>
          </div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">総動画数</h3>
          <p className="text-xs text-slate-500 dark:text-slate-500">今月の累計</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-rose-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl">👥</span>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">23.4K</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">フォロワー</p>
            </div>
          </div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">フォロワー数</h3>
          <p className="text-xs text-slate-500 dark:text-slate-500">今月の増加</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl">🔥</span>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">2.1M</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">いいね</p>
            </div>
          </div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">総いいね数</h3>
          <p className="text-xs text-slate-500 dark:text-slate-500">今月の累計</p>
        </div>
      </div>

      {/* TikTok専用のクイックアクション */}
      <div className="mt-8 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">TikTok クイックアクション</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl border border-purple-200 dark:border-purple-700 hover:border-purple-300 dark:hover:border-purple-600 transition-all duration-200 hover:scale-105">
            <div className="text-center">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-2">
                <span className="text-white text-lg">📊</span>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">動画分析</h3>
            </div>
          </button>
          
          <button className="p-4 bg-gradient-to-r from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 rounded-xl border border-pink-200 dark:border-pink-700 hover:border-pink-300 dark:hover:border-pink-600 transition-all duration-200 hover:scale-105">
            <div className="text-center">
              <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-rose-600 rounded-xl flex items-center justify-center mx-auto mb-2">
                <span className="text-white text-lg">🎬</span>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">動画作成</h3>
            </div>
          </button>
          
          <button className="p-4 bg-gradient-to-r from-cyan-50 to-blue-50 dark:from-cyan-900/20 dark:to-blue-900/20 rounded-xl border border-cyan-200 dark:border-cyan-700 hover:border-cyan-300 dark:hover:border-cyan-600 transition-all duration-200 hover:scale-105">
            <div className="text-center">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center mx-auto mb-2">
                <span className="text-white text-lg">📅</span>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">投稿計画</h3>
            </div>
          </button>
        </div>
      </div>
      </SNSPermissionGuard>
    </ToolLayout>
  )
}
