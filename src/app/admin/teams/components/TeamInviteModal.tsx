'use client'

import React, { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'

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

interface TeamInviteModalProps {
  team: Team
  onClose: () => void
}

export default function TeamInviteModal({ team, onClose }: TeamInviteModalProps) {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    email: '',
    displayName: '',
    role: 'member' as 'admin' | 'member'
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    if (!user) {
      setError('ログインが必要です')
      setIsLoading(false)
      return
    }

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/admin/teams/invite-member', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          idToken,
          teamId: team.teamId,
          email: formData.email,
          displayName: formData.displayName,
          role: formData.role
        })
      })

      const result = await response.json()

      if (response.ok) {
        setSuccess(`チームメンバーの招待が完了しました！\n\n【招待情報】\nメールアドレス: ${result.email}\n表示名: ${result.displayName}\n役割: ${result.role === 'admin' ? '管理者' : 'メンバー'}\nチーム: ${result.teamName}\n\n【ログイン情報】\n一時パスワード: ${result.tempPassword}\n\n【招待リンク】\n${result.inviteUrl}\n\n上記のリンクからチームに参加できます。\n一時パスワードは事前に設定されていますが、変更も可能です。`)
        
        // フォームをリセット
        setFormData({
          email: '',
          displayName: '',
          role: 'member'
        })
      } else {
        setError(result.message || 'チームメンバーの招待に失敗しました')
      }
    } catch (error) {
      setError('ネットワークエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            チームメンバー招待 - {team.teamName}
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              メールアドレス
            </label>
            <input
              id="email"
              type="email"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="example@company.com"
              value={formData.email}
              onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
            />
          </div>

          <div>
            <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 mb-2">
              表示名
            </label>
            <input
              id="displayName"
              type="text"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="田中太郎"
              value={formData.displayName}
              onChange={(e) => setFormData(prev => ({ ...prev, displayName: e.target.value }))}
            />
          </div>

          <div>
            <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
              役割
            </label>
            <select
              id="role"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={formData.role}
              onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value as 'admin' | 'member' }))}
            >
              <option value="member">メンバー</option>
              <option value="admin">管理者</option>
            </select>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <p className="text-sm font-medium text-red-800">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 rounded-md p-4">
              <p className="text-sm font-medium text-green-800 whitespace-pre-line">{success}</p>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  招待中...
                </div>
              ) : (
                '招待する'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
