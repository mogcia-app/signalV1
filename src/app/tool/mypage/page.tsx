'use client'

import React, { useState, useEffect } from 'react'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import ToolLayout from '../components/ToolLayout'

function MyPageContent() {
  const { user, userInfo, refreshUserInfo } = useToolAuth()
  const [activeTab, setActiveTab] = useState<'profile' | 'settings' | 'usage'>('profile')
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await refreshUserInfo()
    } catch (error) {
      console.error('ユーザー情報更新エラー:', error)
    } finally {
      setIsRefreshing(false)
    }
  }

  // ページ表示時に最新の情報を取得
  useEffect(() => {
    if (user && userInfo) {
      console.log('マイページ表示 - ユーザー情報を確認:', userInfo)
      // 必要に応じて自動更新
      // handleRefresh()
    }
  }, [user, userInfo])

  if (!user) {
    return (
      <ToolLayout title="マイページ">
        <div className="text-center py-12">
          <p className="text-slate-600 dark:text-slate-400">ログインが必要です</p>
        </div>
      </ToolLayout>
    )
  }

  return (
    <ToolLayout title="マイページ">
      <div className="max-w-4xl mx-auto">
        {/* ページヘッダー */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                マイページ
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                アカウント情報と設定を管理できます
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="flex items-center space-x-2 px-4 py-2 bg-[#ff8a15] hover:bg-orange-600 disabled:bg-orange-300 text-white rounded-lg transition-colors"
            >
              <svg 
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{isRefreshing ? '更新中...' : '情報を更新'}</span>
            </button>
          </div>
        </div>

        {/* タブナビゲーション */}
        <div className="border-b border-slate-200 dark:border-slate-700 mb-8">
          <nav className="flex space-x-8">
            {[
              { id: 'profile', label: 'プロフィール', icon: '👤' },
              { id: 'settings', label: '設定', icon: '⚙️' },
              { id: 'usage', label: '利用状況', icon: '📊' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-[#ff8a15] text-[#ff8a15]'
                    : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* タブコンテンツ */}
        <div className="space-y-6">
          {activeTab === 'profile' && (
            <div className="space-y-6">
              {/* プロフィール情報 */}
              <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  基本情報
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      表示名
                    </label>
                    <div className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100">
                      {userInfo?.displayName || '未設定'}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      メールアドレス
                    </label>
                    <div className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700 text-slate-900 dark:text-slate-100">
                      {user.email}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      プラン期間
                    </label>
                    <div className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-slate-50 dark:bg-slate-700">
                      {userInfo?.planStartDate && userInfo?.planEndDate ? (
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              userInfo.plan === 'trial' 
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            }`}>
                              {userInfo.plan === 'trial' ? '14日間お試し' : '年間契約'}
                            </span>
                            {(() => {
                              const now = new Date()
                              const endDate = new Date(userInfo.planEndDate)
                              const diffTime = endDate.getTime() - now.getTime()
                              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
                              
                              if (diffDays > 0) {
                                return (
                                  <span className="text-xs text-slate-500 dark:text-slate-400">
                                    残り{diffDays}日
                                  </span>
                                )
                              } else if (diffDays === 0) {
                                return (
                                  <span className="text-xs text-orange-600 dark:text-orange-400">
                                    本日期限
                                  </span>
                                )
                              } else {
                                return (
                                  <span className="text-xs text-red-600 dark:text-red-400">
                                    期限切れ
                                  </span>
                                )
                              }
                            })()}
                          </div>
                          <div className="text-sm text-slate-700 dark:text-slate-300">
                            {new Date(userInfo.planStartDate).toLocaleDateString('ja-JP', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })} 〜 {new Date(userInfo.planEndDate).toLocaleDateString('ja-JP', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </div>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200">
                          {userInfo?.plan || 'Basic'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* SNS権限 */}
              <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  利用可能なSNSツール
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { key: 'instagram', name: 'Instagram', icon: '📷', color: 'from-pink-500 to-purple-600' },
                    { key: 'x', name: 'X', icon: '🐦', color: 'from-blue-400 to-blue-600' },
                    { key: 'youtube', name: 'YouTube', icon: '📺', color: 'from-red-500 to-red-600' },
                    { key: 'tiktok', name: 'TikTok', icon: '🎵', color: 'from-black to-gray-800' }
                  ].map((sns) => {
                    const hasAccess = userInfo?.sns?.includes(sns.key)
                    return (
                      <div
                        key={sns.key}
                        className={`relative p-4 rounded-lg border ${
                          hasAccess
                            ? 'border-green-200 bg-green-50 dark:border-green-700 dark:bg-green-900/20'
                            : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                      >
                        <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${sns.color} flex items-center justify-center mb-3 ${
                          !hasAccess ? 'grayscale opacity-50' : ''
                        }`}>
                          <span className="text-white text-xl">{sns.icon}</span>
                        </div>
                        <h3 className={`font-medium ${
                          hasAccess ? 'text-slate-900 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'
                        }`}>
                          {sns.name}
                        </h3>
                        <div className="flex items-center mt-2">
                          {hasAccess ? (
                            <span className="inline-flex items-center text-xs text-green-600 dark:text-green-400">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                              </svg>
                              利用可能
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-xs text-slate-400">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                              </svg>
                              制限中
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* AI情報 */}
              {userInfo?.aiProfiles && Object.keys(userInfo.aiProfiles).length > 0 && (
                <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                    AI設定情報
                  </h2>
                  <div className="space-y-6">
                    {Object.entries(userInfo.aiProfiles).map(([snsKey, aiProfile]) => {
                      const snsInfo = {
                        instagram: { name: 'Instagram', icon: '📷', color: 'from-pink-500 to-purple-600' },
                        x: { name: 'X', icon: '🐦', color: 'from-blue-400 to-blue-600' },
                        youtube: { name: 'YouTube', icon: '📺', color: 'from-red-500 to-red-600' },
                        tiktok: { name: 'TikTok', icon: '🎵', color: 'from-black to-gray-800' }
                      }[snsKey as keyof typeof userInfo.aiProfiles]

                      if (!aiProfile || !snsInfo) return null

                      return (
                        <div key={snsKey} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
                          {/* SNSヘッダー */}
                          <div className="flex items-center space-x-3 mb-4">
                            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${snsInfo.color} flex items-center justify-center`}>
                              <span className="text-white text-lg">{snsInfo.icon}</span>
                            </div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                              {snsInfo.name} AI設定
                            </h3>
                          </div>

                          {/* AI情報グリッド */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                事業種別
                              </label>
                              <p className="text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-md">
                                {aiProfile.businessType || '未設定'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                ターゲット層
                              </label>
                              <p className="text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-md">
                                {aiProfile.targetAudience || '未設定'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                コンテンツ戦略
                              </label>
                              <p className="text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-md">
                                {aiProfile.contentStrategy || '未設定'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                課題・悩み
                              </label>
                              <p className="text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-md">
                                {aiProfile.painPoints || '未設定'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                チーム体制
                              </label>
                              <p className="text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-md">
                                {aiProfile.teamStructure || '未設定'}
                              </p>
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                目標・KPI
                              </label>
                              <p className="text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-700 px-3 py-2 rounded-md">
                                {aiProfile.goals || '未設定'}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  アカウント設定
                </h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-slate-200 dark:border-slate-700">
                    <div>
                      <h3 className="font-medium text-slate-900 dark:text-slate-100">通知設定</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">メールでの通知を受け取る</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" defaultChecked />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#ff8a15]/25 dark:peer-focus:ring-[#ff8a15]/25 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-[#ff8a15]"></div>
                    </label>
                  </div>
                  <div className="flex items-center justify-between py-3 border-b border-slate-200 dark:border-slate-700">
                    <div>
                      <h3 className="font-medium text-slate-900 dark:text-slate-100">ダークモード</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">テーマの切り替え</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#ff8a15]/25 dark:peer-focus:ring-[#ff8a15]/25 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-slate-600 peer-checked:bg-[#ff8a15]"></div>
                    </label>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <div>
                      <h3 className="font-medium text-slate-900 dark:text-slate-100">言語設定</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">表示言語を変更</p>
                    </div>
                    <select className="px-3 py-1 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100">
                      <option value="ja">日本語</option>
                      <option value="en">English</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'usage' && (
            <div className="space-y-6">
              {/* 利用統計 */}
              <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  今月の利用状況
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {(userInfo as any)?.usageStats?.posts || 0}
                    </div>
                    <div className="text-sm text-blue-600 dark:text-blue-400">投稿分析</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {(userInfo as any)?.usageStats?.reports || 0}
                    </div>
                    <div className="text-sm text-green-600 dark:text-green-400">レポート作成</div>
                  </div>
                  <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {(userInfo as any)?.usageStats?.aiAnalysis || 0}
                    </div>
                    <div className="text-sm text-purple-600 dark:text-purple-400">AI分析</div>
                  </div>
                </div>
              </div>

              {/* アクティビティログ */}
              <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-4">
                  最近のアクティビティ
                </h2>
                <div className="space-y-3">
                  {[
                    { action: 'Instagram投稿を分析', time: '2時間前', icon: '📷' },
                    { action: 'YouTubeレポートを作成', time: '5時間前', icon: '📺' },
                    { action: 'AI分析を実行', time: '1日前', icon: '🤖' },
                    { action: 'X投稿をスケジュール', time: '2日前', icon: '🐦' }
                  ].map((activity, index) => (
                    <div key={index} className="flex items-center space-x-3 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                      <span className="text-xl">{activity.icon}</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {activity.action}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {activity.time}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ToolLayout>
  )
}

export default function MyPage() {
  return (
    <ToolLayout
      title="マイページ"
      subtitle="アカウント情報と設定を管理できます"
    >
      <MyPageContent />
    </ToolLayout>
  )
}
