'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Team {
  teamId: string
  teamName: string
  owner: {
    uid: string
    email: string
    displayName: string
  }
  members: any[]
  plan: 'trial' | 'annual'
  sns: string[]
  createdAt: Date
  status: 'active' | 'suspended'
}

interface AdminToolAccessProps {
  team: Team
  onClose: () => void
}

export default function AdminToolAccess({ team, onClose }: AdminToolAccessProps) {
  const router = useRouter()
  const [selectedSNS, setSelectedSNS] = useState<string>('')
  const [accessMode, setAccessMode] = useState<'view' | 'demo'>('view')
  const [isAccessing, setIsAccessing] = useState(false)

  const snsOptions = [
    { key: 'instagram', name: 'Instagram', icon: '📸', color: 'from-pink-500 to-purple-600' },
    { key: 'x', name: 'X (Twitter)', icon: '🐦', color: 'from-blue-400 to-blue-600' },
    { key: 'tiktok', name: 'TikTok', icon: '🎵', color: 'from-black to-gray-800' },
    { key: 'youtube', name: 'YouTube', icon: '📺', color: 'from-red-500 to-red-600' }
  ]

  const availableSNS = snsOptions.filter(sns => team.sns.includes(sns.key))

  const handleAccessTool = async () => {
    if (!selectedSNS) {
      alert('SNSを選択してください')
      return
    }

    setIsAccessing(true)

    try {
      // 運営側アクセストークンを生成
      const response = await fetch('/api/admin/generate-access-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          teamId: team.teamId,
          sns: selectedSNS,
          accessMode,
          expiresIn: accessMode === 'demo' ? 3600 : 7200 // デモ: 1時間、閲覧: 2時間
        })
      })

      if (!response.ok) {
        throw new Error('アクセストークンの生成に失敗しました')
      }

      const result = await response.json()
      
      // ツールページにリダイレクト（アクセストークン付き）
      const toolUrl = `/tool/${selectedSNS}?admin_access=${result.accessToken}&team=${team.teamId}&mode=${accessMode}`
      router.push(toolUrl)
      
    } catch (error) {
      console.error('ツールアクセスエラー:', error)
      alert('ツールアクセスに失敗しました')
    } finally {
      setIsAccessing(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl mx-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            ツールアクセス - {team.teamName}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-6">
          {/* チーム情報 */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-2">チーム情報</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">オーナー:</span>
                <span className="ml-2 font-medium">{team.owner.displayName}</span>
              </div>
              <div>
                <span className="text-gray-600">プラン:</span>
                <span className="ml-2 font-medium">
                  {team.plan === 'trial' ? 'トライアル' : '年間契約'}
                </span>
              </div>
              <div>
                <span className="text-gray-600">メンバー数:</span>
                <span className="ml-2 font-medium">{team.members.length}人</span>
              </div>
              <div>
                <span className="text-gray-600">ステータス:</span>
                <span className={`ml-2 px-2 py-1 rounded-full text-xs font-medium ${
                  team.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {team.status === 'active' ? 'アクティブ' : '停止中'}
                </span>
              </div>
            </div>
          </div>

          {/* アクセスモード選択 */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">アクセスモード</h3>
            <div className="grid grid-cols-2 gap-4">
              <label className={`cursor-pointer p-4 border-2 rounded-lg transition-colors ${
                accessMode === 'view' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
              }`}>
                <input
                  type="radio"
                  name="accessMode"
                  value="view"
                  checked={accessMode === 'view'}
                  onChange={(e) => setAccessMode(e.target.value as 'view' | 'demo')}
                  className="sr-only"
                />
                <div className="text-center">
                  <div className="text-2xl mb-2">👁️</div>
                  <div className="font-medium text-gray-900">閲覧モード</div>
                  <div className="text-sm text-gray-600 mt-1">
                    データの確認のみ<br/>
                    2時間有効
                  </div>
                </div>
              </label>

              <label className={`cursor-pointer p-4 border-2 rounded-lg transition-colors ${
                accessMode === 'demo' ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
              }`}>
                <input
                  type="radio"
                  name="accessMode"
                  value="demo"
                  checked={accessMode === 'demo'}
                  onChange={(e) => setAccessMode(e.target.value as 'view' | 'demo')}
                  className="sr-only"
                />
                <div className="text-center">
                  <div className="text-2xl mb-2">🎯</div>
                  <div className="font-medium text-gray-900">デモモード</div>
                  <div className="text-sm text-gray-600 mt-1">
                    機能の実演可能<br/>
                    1時間有効
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* SNS選択 */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-3">アクセスするSNS</h3>
            <div className="grid grid-cols-2 gap-4">
              {availableSNS.map((sns) => (
                <label
                  key={sns.key}
                  className={`cursor-pointer p-4 border-2 rounded-lg transition-colors ${
                    selectedSNS === sns.key ? 'border-blue-500 bg-blue-50' : 'border-gray-200'
                  }`}
                >
                  <input
                    type="radio"
                    name="sns"
                    value={sns.key}
                    checked={selectedSNS === sns.key}
                    onChange={(e) => setSelectedSNS(e.target.value)}
                    className="sr-only"
                  />
                  <div className="text-center">
                    <div className="text-2xl mb-2">{sns.icon}</div>
                    <div className="font-medium text-gray-900">{sns.name}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* 注意事項 */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">注意事項</h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <ul className="list-disc list-inside space-y-1">
                    <li>運営側アクセスは一時的なものです</li>
                    <li>ユーザーデータの変更は行わないでください</li>
                    <li>アクセスログは記録されます</li>
                    <li>ミーティング等での共有目的での使用を推奨します</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* アクションボタン */}
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              キャンセル
            </button>
            <button
              onClick={handleAccessTool}
              disabled={!selectedSNS || isAccessing}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAccessing ? (
                <div className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  アクセス中...
                </div>
              ) : (
                'ツールにアクセス'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
