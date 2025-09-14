'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import TeamMembers from './TeamMembers'

export default function ToolSidebar() {
  const pathname = usePathname()
  
  // パスからSNSを判定
  const getCurrentSNS = () => {
    if (pathname.includes('/instagram')) return 'instagram'
    if (pathname.includes('/x')) return 'x'
    if (pathname.includes('/youtube')) return 'youtube'
    if (pathname.includes('/tiktok')) return 'tiktok'
    return 'instagram' // デフォルト
  }
  
  const currentSNS = getCurrentSNS()

  return (
    <aside className="sidebar fixed left-0 top-16 h-full w-50 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 z-30 overflow-y-auto">
      <nav className="nav p-6">
        {/* ダッシュボード */}
        <div className="nav-section mt-4 mb-8">
          <p className="nav-section-title text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            ダッシュボード
          </p>
          <div className="nav-sublist space-y-2">
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname === `/tool/${currentSNS}` || pathname === `/tool/${currentSNS}/`
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                ダッシュボード
              </Link>
            </div>
          </div>
        </div>

        {/* 分析 */}
        <div className="nav-section mb-8">
          <p className="nav-section-title text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            分析
          </p>
          <div className="nav-sublist space-y-2">
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/analysis`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/analysis')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-300'
                }`}
              >
                パフォーマンス分析
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/monthly-report`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/monthly-report')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-300'
                }`}
              >
                月次レポート
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/comparison`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/comparison')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-300'
                }`}
              >
                比較分析
              </Link>
            </div>
          </div>
        </div>

        {/* 実行 */}
        <div className="nav-section mb-8">
          <p className="nav-section-title text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            実行
          </p>
          <div className="nav-sublist space-y-2">
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/lab`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/lab')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                投稿ラボ
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/all-posts`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/all-posts')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                過去の投稿
              </Link>
            </div>
          </div>
        </div>

        {/* 計画 */}
        <div className="nav-section mb-8">
          <p className="nav-section-title text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            計画
          </p>
          <div className="nav-sublist space-y-2">
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/plan`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/plan')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                KPI計画
              </Link>
            </div>
          </div>
        </div>

        {/* AI */}
        <div className="nav-section mb-8">
          <p className="nav-section-title text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            AI
          </p>
          <div className="nav-sublist space-y-2">
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/ai-chat`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/ai-chat')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                AIチャット
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/ai-history`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/ai-history')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                AI履歴
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/ai-learning`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/ai-learning')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                AI学習進捗
              </Link>
            </div>
          </div>
        </div>


        {/* その他 */}
        <div className="nav-section mb-8">
          <p className="nav-section-title text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
            その他
          </p>
          <div className="nav-sublist space-y-2">
            <div className="nav-item">
              <Link
                href="/tool/notifications"
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname === '/tool/notifications'
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                お知らせ
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href="/tool/team"
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname === '/tool/team'
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                チーム
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/guide`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/guide')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                マルチガイド
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/settings`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/settings')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                設定
              </Link>
            </div>
            <div className="nav-item">
              <Link
                href={`/tool/${currentSNS}/terms`}
                className={`block px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  pathname.includes('/terms')
                    ? 'bg-[#ffedd5] text-[#ea580c] dark:bg-orange-900/30 dark:text-orange-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-[#fff7ed] dark:hover:bg-slate-700'
                }`}
              >
                利用規約
              </Link>
            </div>
          </div>
        </div>

        {/* チームメンバー表示 */}
        <div className="mt-8">
          <TeamMembers />
        </div>
      </nav>
    </aside>
  )
}
