'use client'

import React, { useEffect } from 'react'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import { useRouter } from 'next/navigation'
import ToolLayout from './ToolLayout'

// 開発中権限スキップ機能（無効化）
const SKIP_TOOL_AUTH = false

interface SNSPermissionGuardProps {
  snsKey: 'instagram' | 'x' | 'youtube' | 'tiktok'
  snsName: string
  title: string
  children: React.ReactNode
}

export default function SNSPermissionGuard({ snsKey, snsName, title, children }: SNSPermissionGuardProps) {
  const { userInfo, loading } = useToolAuth()
  const router = useRouter()

  // 開発中権限スキップの場合は常に権限ありとする
  const hasPermission = SKIP_TOOL_AUTH ? true : (userInfo ? userInfo.sns.includes(snsKey) : false)
  
  // 開発中スキップのログ出力
  if (SKIP_TOOL_AUTH && !loading) {
    console.log(`🔧 開発中: ${snsName}の権限チェックをスキップします`)
  }

  // ローディング中の表示
  if (loading) {
    return (
      <ToolLayout title={title}>
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
          <span className="ml-3 text-slate-600 dark:text-slate-400">読み込み中...</span>
        </div>
      </ToolLayout>
    )
  }

  // ユーザー情報が取得できない場合
  if (!userInfo) {
    return (
      <ToolLayout title={title}>
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
            ユーザー情報を取得できません
          </h3>
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            一度ログアウトして再度ログインしてください
          </p>
        </div>
      </ToolLayout>
    )
  }

  // SNS権限がない場合はオーバーレイ表示
  if (!hasPermission) {
    return (
      <div className="relative">
        {/* 背景のダッシュボード（グレーアウト） */}
        <div className="filter grayscale opacity-30 pointer-events-none">
          {children}
        </div>
        
        {/* オーバーレイ */}
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 p-8 max-w-md mx-4">
            <div className="text-center">
              {/* ロックアイコン */}
              <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <span className="text-white text-3xl">🔒</span>
              </div>
              
              {/* タイトル */}
              <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-3">
                {snsName} Pro
              </h3>
              
              {/* 説明 */}
              <p className="text-slate-600 dark:text-slate-400 mb-6">
                この機能を使うにはアップグレードが必要です。<br/>
                {snsName}の高度な分析とレポート機能をご利用いただけます。
              </p>
              
              {/* 利用可能なSNS表示 */}
              <div className="bg-slate-50 dark:bg-slate-700 rounded-lg p-3 mb-6">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  現在利用可能: {userInfo?.sns.length ? userInfo.sns.join(', ') : 'なし'}
                </p>
              </div>
              
              {/* アクションボタン */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => router.push('/tool')}
                  className="flex-1 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 font-medium py-3 px-6 rounded-lg transition-colors"
                >
                  ツール選択に戻る
                </button>
                <button
                  onClick={() => {
                    // お問い合わせ機能（将来実装）
                    alert('お問い合わせ機能は準備中です')
                  }}
                  className="flex-1 bg-gradient-to-r from-[#ff8a15] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-medium py-3 px-6 rounded-lg transition-all shadow-lg hover:shadow-xl"
                >
                  アップグレード相談
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 権限がある場合は子コンポーネントを表示
  return <>{children}</>
}
