'use client'

import React from 'react'
import ToolLayout from '../components/ToolLayout'
import TeamMembers from '../components/TeamMembers'
import { useToolAuth } from '@/contexts/ToolAuthContext'

function TeamPageContent() {
  const { userInfo } = useToolAuth()

  // チーム利用でない場合はアクセス拒否
  if (userInfo?.usage !== 'team') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">🚫</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            アクセスできません
          </h3>
          <p className="text-gray-600">
            このページはチーム利用のユーザーのみアクセスできます。
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ヘッダー */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            チーム管理
          </h1>
          <p className="mt-2 text-gray-600">
            {userInfo?.teamInfo?.teamName}のチームメンバーと情報を確認できます。
          </p>
        </div>

        {/* チーム情報カード */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">チーム情報</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm font-medium text-gray-500">チーム名</p>
              <p className="mt-1 text-lg text-gray-900">{userInfo?.teamInfo?.teamName}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">プラン</p>
              <p className="mt-1 text-lg text-gray-900">
                {userInfo?.plan === 'trial' ? 'トライアル' : '年間契約'}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500">契約SNS</p>
              <p className="mt-1 text-lg text-gray-900">
                {userInfo?.sns?.join(', ') || 'なし'}
              </p>
            </div>
          </div>
        </div>

        {/* チームメンバー */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">チームメンバー</h2>
          <TeamMembers />
        </div>

        {/* チーム機能（将来拡張用） */}
        <div className="mt-8 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">チーム機能</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">📊 チーム分析</h3>
              <p className="text-sm text-gray-600">
                チーム全体のSNS運用状況を分析・比較できます。
              </p>
              <p className="text-xs text-gray-400 mt-2">近日公開予定</p>
            </div>
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">💬 チームチャット</h3>
              <p className="text-sm text-gray-600">
                チームメンバー間でのコミュニケーション機能です。
              </p>
              <p className="text-xs text-gray-400 mt-2">近日公開予定</p>
            </div>
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">📋 タスク管理</h3>
              <p className="text-sm text-gray-600">
                チーム内でのタスク分担と進捗管理ができます。
              </p>
              <p className="text-xs text-gray-400 mt-2">近日公開予定</p>
            </div>
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-2">📈 レポート共有</h3>
              <p className="text-sm text-gray-600">
                チーム全体のレポートを共有・比較できます。
              </p>
              <p className="text-xs text-gray-400 mt-2">近日公開予定</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function TeamPage() {
  return (
    <ToolLayout title="チーム管理" subtitle="チームメンバーと情報を管理">
      <TeamPageContent />
    </ToolLayout>
  )
}
