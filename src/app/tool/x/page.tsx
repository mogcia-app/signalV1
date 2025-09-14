'use client'

import React from 'react'
import ToolLayout from '../components/ToolLayout'
import SNSPermissionGuard from '../components/SNSPermissionGuard'

export default function XPage() {
  return (
    <ToolLayout title="X (Twitter) ツール">
      <SNSPermissionGuard snsKey="x" snsName="X (Twitter)" title="X (Twitter) ツール">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* X専用の統計カード */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl">🐦</span>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">89</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">ツイート</p>
            </div>
          </div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">総ツイート数</h3>
          <p className="text-xs text-slate-500 dark:text-slate-500">今月の累計</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl">👥</span>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">8.2K</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">フォロワー</p>
            </div>
          </div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">フォロワー数</h3>
          <p className="text-xs text-slate-500 dark:text-slate-500">今月の増加</p>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
              <span className="text-white text-xl">📈</span>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-200">92.1%</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">エンゲージメント</p>
            </div>
          </div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1">エンゲージメント率</h3>
          <p className="text-xs text-slate-500 dark:text-slate-500">平均</p>
        </div>
      </div>

      {/* X専用のクイックアクション */}
      <div className="mt-8 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 p-6">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">X (Twitter) クイックアクション</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl border border-blue-200 dark:border-blue-700 hover:border-blue-300 dark:hover:border-blue-600 transition-all duration-200 hover:scale-105">
            <div className="text-center">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl flex items-center justify-center mx-auto mb-2">
                <span className="text-white text-lg">📊</span>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">ツイート分析</h3>
            </div>
          </button>
          
          <button className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl border border-green-200 dark:border-green-700 hover:border-green-300 dark:hover:border-green-600 transition-all duration-200 hover:scale-105">
            <div className="text-center">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-2">
                <span className="text-white text-lg">🧪</span>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">ツイートラボ</h3>
            </div>
          </button>
          
          <button className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl border border-purple-200 dark:border-purple-700 hover:border-purple-300 dark:hover:border-purple-600 transition-all duration-200 hover:scale-105">
            <div className="text-center">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mx-auto mb-2">
                <span className="text-white text-lg">📅</span>
              </div>
              <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">スケジュール</h3>
            </div>
          </button>
        </div>
      </div>
      </SNSPermissionGuard>
    </ToolLayout>
  )
}
