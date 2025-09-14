'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface AdminUser {
  uid: string
  email: string
  displayName: string
  role: string
  status: string
  addedAt: Date
  lastLoginAt: Date | null
  addedBy: string
}

interface AdminDetailModalProps {
  admin: AdminUser | null
  isOpen: boolean
  onClose: () => void
  onUpdate: () => void
}

interface EditFormData {
  displayName: string
  email: string
  status: 'active' | 'inactive' | 'suspended'
}

export default function AdminDetailModal({ admin, isOpen, onClose, onUpdate }: AdminDetailModalProps) {
  const { user } = useAuth()
  const [isEditing, setIsEditing] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [editFormData, setEditFormData] = useState<EditFormData>({
    displayName: '',
    email: '',
    status: 'active'
  })

  // モーダルが開いたときにフォームデータを初期化
  useEffect(() => {
    if (admin && isOpen) {
      setEditFormData({
        displayName: admin.displayName,
        email: admin.email,
        status: admin.status as 'active' | 'inactive' | 'suspended'
      })
      setError('')
      setSuccess('')
      setIsEditing(false)
    }
  }, [admin, isOpen])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleEdit = () => {
    setIsEditing(true)
    setError('')
    setSuccess('')
  }

  const handleCancel = () => {
    setIsEditing(false)
    if (admin) {
      setEditFormData({
        displayName: admin.displayName,
        email: admin.email,
        status: admin.status as 'active' | 'inactive' | 'suspended'
      })
    }
    setError('')
    setSuccess('')
  }

  const handleSave = async () => {
    if (!admin) return

    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const response = await fetch('/api/admin/update-admin', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          adminUid: admin.uid,
          updates: editFormData
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || '管理者情報の更新に失敗しました')
      }

      setSuccess('管理者情報が正常に更新されました')
      setIsEditing(false)
      onUpdate() // 親コンポーネントの更新をトリガー

    } catch (err: any) {
      setError(err.message || '管理者情報の更新に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handlePasswordReset = async () => {
    if (!admin) return

    if (!confirm('この管理者のパスワードをリセットしますか？\n新しいパスワードが生成されます。')) {
      return
    }

    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const response = await fetch('/api/admin/reset-admin-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          adminUid: admin.uid
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'パスワードのリセットに失敗しました')
      }

      setSuccess(`パスワードがリセットされました！\n\n新しいパスワード: ${result.newPassword}\n\nこの情報を安全に共有してください。`)

    } catch (err: any) {
      setError(err.message || 'パスワードのリセットに失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const formatDate = (date: Date) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: 'アクティブ', color: 'bg-green-100 text-green-800' },
      inactive: { label: '非アクティブ', color: 'bg-gray-100 text-gray-800' },
      suspended: { label: '停止中', color: 'bg-red-100 text-red-800' }
    }
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    )
  }

  if (!isOpen || !admin) return null

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* ヘッダー */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              管理者詳細
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors duration-200"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* 成功メッセージ */}
        {success && (
          <div className="mx-6 mt-4 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-green-800 whitespace-pre-line">{success}</p>
              </div>
            </div>
          </div>
        )}

        {/* エラーメッセージ */}
        {error && (
          <div className="mx-6 mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* コンテンツ */}
        <div className="px-6 py-4 space-y-6">
          {/* 基本情報 */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">基本情報</h3>
            
            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    表示名
                  </label>
                  <input
                    type="text"
                    name="displayName"
                    value={editFormData.displayName}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    メールアドレス
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={editFormData.email}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ステータス
                  </label>
                  <select
                    name="status"
                    value={editFormData.status}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                  >
                    <option value="active">アクティブ</option>
                    <option value="inactive">非アクティブ</option>
                    <option value="suspended">停止中</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center">
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-24">表示名:</span>
                  <span className="text-sm text-gray-900 dark:text-white">{admin.displayName}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-24">メール:</span>
                  <span className="text-sm text-gray-900 dark:text-white">{admin.email}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-24">ステータス:</span>
                  {getStatusBadge(admin.status)}
                </div>
              </div>
            )}
          </div>

          {/* 詳細情報 */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">詳細情報</h3>
            <div className="space-y-3">
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-24">UID:</span>
                <span className="text-sm text-gray-900 dark:text-white font-mono">{admin.uid}</span>
              </div>
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-24">登録日:</span>
                <span className="text-sm text-gray-900 dark:text-white">{formatDate(admin.addedAt)}</span>
              </div>
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-24">最終ログイン:</span>
                <span className="text-sm text-gray-900 dark:text-white">
                  {admin.lastLoginAt ? formatDate(admin.lastLoginAt) : '未ログイン'}
                </span>
              </div>
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-24">登録者:</span>
                <span className="text-sm text-gray-900 dark:text-white">{admin.addedBy}</span>
              </div>
            </div>
          </div>

          {/* 操作履歴（将来的な拡張用） */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">操作履歴</h3>
            <div className="text-center py-8">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                操作履歴の表示機能は今後実装予定です
              </p>
            </div>
          </div>
        </div>

        {/* フッター */}
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 rounded-b-xl">
          <div className="flex items-center justify-between">
            <div className="flex space-x-2">
              {isEditing ? (
                <>
                  <button
                    onClick={handleSave}
                    disabled={isLoading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    {isLoading ? '保存中...' : '保存'}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={isLoading}
                    className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    キャンセル
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleEdit}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors duration-200"
                  >
                    編集
                  </button>
                  <button
                    onClick={handlePasswordReset}
                    disabled={isLoading}
                    className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                  >
                    {isLoading ? 'リセット中...' : 'パスワードリセット'}
                  </button>
                </>
              )}
            </div>
            
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors duration-200"
            >
              閉じる
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

