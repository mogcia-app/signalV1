'use client'

import React from 'react'
import ToolLayout from './components/ToolLayout'
import { useRouter } from 'next/navigation'
import { useToolAuth } from '@/contexts/ToolAuthContext'

function ToolPageContent() {
  const router = useRouter()
  const { userInfo, loading } = useToolAuth()
  const [hasRedirected, setHasRedirected] = React.useState(false)

  // デバッグ用：ユーザー情報の確認
  React.useEffect(() => {
    if (userInfo) {
      console.log('=== ツールページ - ユーザー情報 ===')
      console.log('userInfo:', userInfo)
      console.log('userInfo.sns:', userInfo.sns)
      console.log('userInfo.sns type:', typeof userInfo.sns)
      console.log('userInfo.sns isArray:', Array.isArray(userInfo.sns))
    }
  }, [userInfo])

  const allSnsOptions = [
    {
      name: 'Instagram',
      key: 'instagram',
      icon: '📸',
      color: 'from-pink-500 to-purple-600',
      bgColor: 'from-pink-50 to-purple-50',
      borderColor: 'border-pink-200 dark:border-pink-700',
      hoverColor: 'hover:border-pink-300 dark:hover:border-pink-600',
      description: '写真・動画投稿の分析と管理',
      href: '/tool/instagram'
    },
    {
      name: 'X (Twitter)',
      key: 'x',
      icon: '🐦',
      color: 'from-blue-500 to-cyan-600',
      bgColor: 'from-blue-50 to-cyan-50',
      borderColor: 'border-blue-200 dark:border-blue-700',
      hoverColor: 'hover:border-blue-300 dark:hover:border-blue-600',
      description: 'テキスト投稿とトレンド分析',
      href: '/tool/x'
    },
    {
      name: 'YouTube',
      key: 'youtube',
      icon: '📺',
      color: 'from-red-500 to-pink-600',
      bgColor: 'from-red-50 to-pink-50',
      borderColor: 'border-red-200 dark:border-red-700',
      hoverColor: 'hover:border-red-300 dark:hover:border-red-600',
      description: '動画コンテンツの分析と最適化',
      href: '/tool/youtube'
    },
    {
      name: 'TikTok',
      key: 'tiktok',
      icon: '🎵',
      color: 'from-purple-500 to-indigo-600',
      bgColor: 'from-purple-50 to-indigo-50',
      borderColor: 'border-purple-200 dark:border-purple-700',
      hoverColor: 'hover:border-purple-300 dark:hover:border-purple-600',
      description: 'ショート動画の分析とトレンド',
      href: '/tool/tiktok'
    }
  ]

  // 全てのSNSオプションを表示（契約状況に応じて表示を変更）
  const snsOptions = allSnsOptions.map(sns => ({
    ...sns,
    isAvailable: userInfo && userInfo.sns && Array.isArray(userInfo.sns) ? userInfo.sns.includes(sns.key) : false
  }))

  // 利用可能なSNSの数
  const availableCount = snsOptions.filter(sns => sns.isAvailable).length

  // useEffectを最初に配置（Hooksの順序を保つため）
  React.useEffect(() => {
    if (!loading && userInfo && availableCount === 1 && !hasRedirected) {
      const availableSNS = snsOptions.find(sns => sns.isAvailable)
      if (availableSNS) {
        setHasRedirected(true)
        router.push(availableSNS.href)
      }
    }
  }, [userInfo, availableCount, snsOptions, hasRedirected, loading, router])

  // ローディング中の表示
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        {/* 専用ヘッダー */}
        <header className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm border-b border-slate-200/50 dark:border-slate-700/50 fixed top-0 left-0 right-0 z-40">
          <div className="flex items-center justify-between px-6 py-4">
            <div className="text-2xl font-bold text-slate-800 dark:text-slate-200">
              Signal<span className="text-[#ff8a15]">.</span>
            </div>
          </div>
        </header>
        
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
            <p className="mt-4 text-slate-600 dark:text-slate-400">読み込み中...</p>
          </div>
        </div>
      </div>
    )
  }

  // ユーザー情報が取得できない場合
  if (!userInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
            ユーザー情報を取得できません
          </h3>
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            一度ログアウトして再度ログインしてください
          </p>
          {/* デバッグ情報 */}
          <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg text-left max-w-md mx-auto">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              <strong>デバッグ情報:</strong><br/>
              loading: {loading ? 'true' : 'false'}<br/>
              userInfo: {userInfo ? '存在' : 'null'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  // 利用可能なSNSがない場合
  if (availableCount === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-yellow-600 text-2xl">🔒</span>
          </div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
            利用可能なSNSがありません
          </h3>
          <p className="text-slate-600 dark:text-slate-400 mb-4">
            管理者にSNSアクセス権限の設定を依頼してください
          </p>
        </div>
      </div>
    )
  }

  // SNSが1つしかない場合は直接そのページにリダイレクト
  if (availableCount === 1) {
    const availableSNS = snsOptions.find(sns => sns.isAvailable)
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto"></div>
          <p className="mt-4 text-slate-600 dark:text-slate-400">
            {availableSNS?.name}ツールに移動中...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        {/* メインコンテンツ */}
        <div className="pt-20 pb-8 mt-8">
          <div className="text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-[#ff8a15] to-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <span className="text-white text-3xl">🚀</span>
            </div>
            <h1 className="text-4xl font-bold text-slate-800 dark:text-slate-200 mb-4">
              SNSツールを選択
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-400 mb-2">
              利用可能なSNSプラットフォームから選択してください
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {availableCount}個のSNSが利用可能です • {4 - availableCount}個のSNSでアップグレード可能
            </p>
            {/* デバッグ情報 */}
            <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg text-left max-w-md mx-auto">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                <strong>デバッグ情報:</strong><br/>
                userInfo.sns: {userInfo?.sns ? JSON.stringify(userInfo.sns) : 'null'}<br/>
                availableCount: {availableCount}<br/>
                snsOptions: {snsOptions.map(s => `${s.name}:${s.isAvailable}`).join(', ')}
              </p>
            </div>
          </div>
        </div>

      {/* SNS選択カード */}
      <div className="px-4 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {snsOptions.map((sns) => (
            <div
              key={sns.name}
              onClick={() => sns.isAvailable ? router.push(sns.href) : null}
              className={`group rounded-2xl border transition-all duration-300 p-8 ${
                sns.isAvailable
                  ? 'cursor-pointer bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-orange-300 dark:hover:border-orange-600 hover:scale-105 hover:shadow-xl'
                  : 'cursor-not-allowed bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-60'
              }`}
            >
              <div className="text-center">
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-4 relative ${
                  sns.isAvailable
                    ? `bg-gradient-to-br ${sns.color} group-hover:shadow-lg transition-shadow`
                    : 'bg-slate-300 dark:bg-slate-600'
                }`}>
                  <span className={`text-3xl ${sns.isAvailable ? 'text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                    {sns.icon}
                  </span>
                  {!sns.isAvailable && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-2xl">
                      <span className="text-white text-2xl">🔒</span>
                    </div>
                  )}
                </div>
                <h3 className={`text-xl font-bold mb-2 ${
                  sns.isAvailable 
                    ? 'text-slate-800 dark:text-slate-200' 
                    : 'text-slate-500 dark:text-slate-400'
                }`}>
                  {sns.name}
                </h3>
                <p className={`mb-4 ${
                  sns.isAvailable 
                    ? 'text-slate-600 dark:text-slate-400' 
                    : 'text-slate-500 dark:text-slate-500'
                }`}>
                  {sns.description}
                </p>
                {sns.isAvailable ? (
                  <div className="inline-flex items-center text-[#ff8a15] font-medium group-hover:text-orange-600 transition-colors">
                    ツールを開く
                    <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                ) : (
                  <div className="inline-flex items-center text-slate-500 dark:text-slate-400 font-medium">
                    アップグレードが必要
                    <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m0 0v2m0-2h2m-2 0H10m9-9a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* ヘルプセクション */}
        <div className="mt-12 bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-2xl border border-slate-200/50 dark:border-slate-700/50 p-6 max-w-4xl mx-auto">
          <div className="text-center">
            <div className="w-12 h-12 bg-gradient-to-br from-[#ff8a15] to-orange-600 rounded-xl flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-xl">💡</span>
            </div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
              使い方のヒント
            </h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              各プラットフォーム専用の分析ツールとレポート機能をご利用ください。ダッシュボードから他のSNSにも切り替えできます。
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ToolPage() {
  return (
    <ToolLayout title="SNSツール選択" subtitle="利用可能なSNSプラットフォームから選択してください">
      <ToolPageContent />
    </ToolLayout>
  )
}
