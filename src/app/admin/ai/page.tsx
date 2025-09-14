'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'

interface AIProfile {
  id: string
  userId: string
  userEmail: string
  userDisplayName: string
  sns: string
  businessType: string
  targetAudience: string
  contentStrategy: string
  painPoints: string
  teamStructure: string
  goals: string
  lastUpdated: string
  status: string
}

interface AISettings {
  model: string
  temperature: number
  maxTokens: number
  targetUsers: string
  dailyLimit: number
  enabledFeatures: {
    analysis: boolean
    contentGeneration: boolean
    optimization: boolean
  }
  lastUpdated: string
}

export default function AIPage() {
  const [profiles, setProfiles] = useState<AIProfile[]>([])
  const [settings, setSettings] = useState<AISettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedProfile, setSelectedProfile] = useState<AIProfile | null>(null)
  const [showEditModal, setShowEditModal] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [profilesResponse, settingsResponse] = await Promise.all([
        fetch('/api/admin/ai/profiles'),
        fetch('/api/admin/ai/settings')
      ])

      if (profilesResponse.ok) {
        const profilesData = await profilesResponse.json()
        setProfiles(profilesData.profiles || [])
      }

      if (settingsResponse.ok) {
        const settingsData = await settingsResponse.json()
        setSettings(settingsData)
      }
    } catch (error) {
      console.error('Error fetching AI data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleEditProfile = (profile: AIProfile) => {
    setSelectedProfile(profile)
    setShowEditModal(true)
  }

  const handleSaveProfile = async (updatedProfile: AIProfile) => {
    try {
      const response = await fetch('/api/admin/ai/profiles', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: updatedProfile.userId,
          sns: updatedProfile.sns,
          profileData: {
            businessType: updatedProfile.businessType,
            targetAudience: updatedProfile.targetAudience,
            contentStrategy: updatedProfile.contentStrategy,
            painPoints: updatedProfile.painPoints,
            teamStructure: updatedProfile.teamStructure,
            goals: updatedProfile.goals
          }
        })
      })

      if (response.ok) {
        await fetchData()
        setShowEditModal(false)
        setSelectedProfile(null)
      }
    } catch (error) {
      console.error('Error saving profile:', error)
    }
  }

  const handleSaveSettings = async (newSettings: AISettings) => {
    try {
      const response = await fetch('/api/admin/ai/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newSettings)
      })

      if (response.ok) {
        const result = await response.json()
        setSettings(result.settings)
      }
    } catch (error) {
      console.error('Error saving settings:', error)
    }
  }
  return (
    <AdminLayout title="AI管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">AI管理</h1>
            <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
              AIプロファイルの編集とユーザー設定ができます
            </p>
          </div>
          <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200">
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            プロファイル作成
          </button>
        </div>
      </div>

      {/* AIプロファイル一覧 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  プロファイル名
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  タイプ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  対象ユーザー
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ステータス
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  更新日
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto"></div>
                    <p className="mt-2">読み込み中...</p>
                  </td>
                </tr>
              ) : profiles.length > 0 ? (
                profiles.map((profile) => (
                  <tr key={profile.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                          <span className="text-sm font-medium text-white">
                            {profile.sns === 'instagram' ? '📷' : 
                             profile.sns === 'x' ? '🐦' : 
                             profile.sns === 'tiktok' ? '🎵' : 
                             profile.sns === 'youtube' ? '📺' : '🤖'}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {profile.userDisplayName || profile.userEmail}
                          </div>
                          <div className="text-sm text-gray-500">
                            {profile.businessType || '未設定'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        {profile.sns.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {profile.userEmail}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {profile.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(profile.lastUpdated).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => handleEditProfile(profile)}
                          className="text-red-600 hover:text-red-900 transition-colors duration-200"
                        >
                          編集
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    AIプロファイルが登録されていません
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* AI設定エリア */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">AI設定</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                AIモデル選択
              </label>
              <select 
                value={settings?.model || ''}
                onChange={(e) => settings && setSettings({...settings, model: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="gpt-4">GPT-4</option>
                <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                <option value="claude-3">Claude 3</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                温度設定: {settings?.temperature || 0.7}
              </label>
              <input
                type="range"
                min="0"
                max="2"
                step="0.1"
                value={settings?.temperature || ''}
                onChange={(e) => settings && setSettings({...settings, temperature: parseFloat(e.target.value)})}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>論理的 (0)</span>
                <span>バランス (1)</span>
                <span>創造的 (2)</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                最大トークン数
              </label>
              <input
                type="number"
                value={settings?.maxTokens || ''}
                onChange={(e) => settings && setSettings({...settings, maxTokens: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <button
              onClick={() => settings && handleSaveSettings(settings)}
              className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              設定を保存
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">ユーザー割り当て</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                対象ユーザー
              </label>
              <select 
                value={settings?.targetUsers || ''}
                onChange={(e) => settings && setSettings({...settings, targetUsers: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="all">全ユーザー</option>
                <option value="premium">プレミアムユーザーのみ</option>
                <option value="team">チームユーザーのみ</option>
                <option value="solo">ソロユーザーのみ</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                利用制限 (1日あたりの最大利用回数)
              </label>
              <input
                type="number"
                value={settings?.dailyLimit || ''}
                onChange={(e) => settings && setSettings({...settings, dailyLimit: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                有効機能
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={settings?.enabledFeatures?.analysis || false}
                    onChange={(e) => settings && setSettings({
                      ...settings,
                      enabledFeatures: {
                        ...settings.enabledFeatures,
                        analysis: e.target.checked
                      }
                    })}
                    className="mr-2"
                  />
                  <span className="text-sm">分析機能</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={settings?.enabledFeatures?.contentGeneration || false}
                    onChange={(e) => settings && setSettings({
                      ...settings,
                      enabledFeatures: {
                        ...settings.enabledFeatures,
                        contentGeneration: e.target.checked
                      }
                    })}
                    className="mr-2"
                  />
                  <span className="text-sm">コンテンツ生成</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={settings?.enabledFeatures?.optimization || false}
                    onChange={(e) => settings && setSettings({
                      ...settings,
                      enabledFeatures: {
                        ...settings.enabledFeatures,
                        optimization: e.target.checked
                      }
                    })}
                    className="mr-2"
                  />
                  <span className="text-sm">最適化機能</span>
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 編集モーダル */}
      {showEditModal && selectedProfile && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-2/3 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                AIプロファイル編集 - {selectedProfile.userDisplayName} ({selectedProfile.sns.toUpperCase()})
              </h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    事業タイプ
                  </label>
                  <input
                    type="text"
                    value={selectedProfile.businessType || ''}
                    onChange={(e) => setSelectedProfile({
                      ...selectedProfile,
                      businessType: e.target.value
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ターゲットオーディエンス
                  </label>
                  <input
                    type="text"
                    value={selectedProfile.targetAudience || ''}
                    onChange={(e) => setSelectedProfile({
                      ...selectedProfile,
                      targetAudience: e.target.value
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    コンテンツ戦略
                  </label>
                  <textarea
                    value={selectedProfile.contentStrategy || ''}
                    onChange={(e) => setSelectedProfile({
                      ...selectedProfile,
                      contentStrategy: e.target.value
                    })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    課題・悩み
                  </label>
                  <textarea
                    value={selectedProfile.painPoints || ''}
                    onChange={(e) => setSelectedProfile({
                      ...selectedProfile,
                      painPoints: e.target.value
                    })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    チーム構成
                  </label>
                  <input
                    type="text"
                    value={selectedProfile.teamStructure || ''}
                    onChange={(e) => setSelectedProfile({
                      ...selectedProfile,
                      teamStructure: e.target.value
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    目標
                  </label>
                  <textarea
                    value={selectedProfile.goals || ''}
                    onChange={(e) => setSelectedProfile({
                      ...selectedProfile,
                      goals: e.target.value
                    })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowEditModal(false)
                    setSelectedProfile(null)
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  キャンセル
                </button>
                <button
                  onClick={() => handleSaveProfile(selectedProfile)}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  保存
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

