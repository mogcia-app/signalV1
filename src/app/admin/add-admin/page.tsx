'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import AdminLayout from '../components/AdminLayout'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import AdminDetailModal from '../components/AdminDetailModal'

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

interface AdminRegistration {
  email: string
  displayName: string
  temporaryPassword: string
  confirmPassword: string
}

export default function AddAdminPage() {
  const router = useRouter()
  const { user } = useAuth()
  const [formData, setFormData] = useState<AdminRegistration>({
    email: '',
    displayName: '',
    temporaryPassword: '',
    confirmPassword: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // 管理者一覧用の状態
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [loadingAdmins, setLoadingAdmins] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  
  // 詳細モーダル用の状態
  const [selectedAdmin, setSelectedAdmin] = useState<AdminUser | null>(null)
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
  
  // 既存ユーザー登録用の状態
  const [showExistingUserForm, setShowExistingUserForm] = useState(false)
  const [existingUserForm, setExistingUserForm] = useState({
    email: '',
    displayName: ''
  })
  const [existingUserLoading, setExistingUserLoading] = useState(false)
  const [existingUserError, setExistingUserError] = useState('')
  const [existingUserSuccess, setExistingUserSuccess] = useState('')

  // 管理者一覧を取得
  const fetchAdmins = async () => {
    try {
      setLoadingAdmins(true)
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const response = await fetch('/api/admin/admins', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('管理者一覧の取得に失敗しました')
      }

      const result = await response.json()
      setAdmins(result.admins || [])
    } catch (err: any) {
      console.error('管理者一覧取得エラー:', err)
    } finally {
      setLoadingAdmins(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchAdmins()
    }
  }, [user])

  const generateSecurePassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*'
    let password = ''
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    setFormData(prev => ({
      ...prev,
      temporaryPassword: password,
      confirmPassword: password
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      // バリデーション
      if (!formData.email || !formData.displayName) {
        throw new Error('基本情報を入力してください')
      }

      if (!formData.temporaryPassword || !formData.confirmPassword) {
        throw new Error('仮パスワードを入力してください')
      }

      if (formData.temporaryPassword !== formData.confirmPassword) {
        throw new Error('パスワードが一致しません')
      }

      if (formData.temporaryPassword.length < 8) {
        throw new Error('パスワードは8文字以上で入力してください')
      }

      // あなたのIDトークンを取得
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      // 管理者追加APIを呼び出し
      const response = await fetch('/api/admin/add-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          idToken,
          newAdminData: {
            email: formData.email,
            displayName: formData.displayName,
            temporaryPassword: formData.temporaryPassword
          }
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || '管理者アカウントの作成に失敗しました')
      }

      // 成功時の処理
      setSuccess(`管理者アカウントが正常に作成されました！\n\nメールアドレス: ${formData.email}\n仮パスワード: ${formData.temporaryPassword}\n\nこの情報を安全に共有してください。\n\nFirebase Authアカウントも作成されました。`)
      
      // フォームをリセット
      setFormData({
        email: '',
        displayName: '',
        temporaryPassword: '',
        confirmPassword: ''
      })

      // 管理者一覧を更新
      fetchAdmins()

    } catch (err: any) {
      setError(err.message || '管理者アカウントの作成に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleDetailClick = (admin: AdminUser) => {
    setSelectedAdmin(admin)
    setIsDetailModalOpen(true)
  }

  const handleDetailModalClose = () => {
    setIsDetailModalOpen(false)
    setSelectedAdmin(null)
  }

  const handleExistingUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setExistingUserLoading(true)
    setExistingUserError('')
    setExistingUserSuccess('')

    try {
      if (!existingUserForm.email || !existingUserForm.displayName) {
        throw new Error('すべての項目を入力してください')
      }

      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const response = await fetch('/api/admin/register-existing-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(existingUserForm)
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || '既存ユーザーの管理者登録に失敗しました')
      }

      setExistingUserSuccess('既存ユーザーが管理者として登録されました！')
      setExistingUserForm({ email: '', displayName: '' })
      fetchAdmins() // 管理者一覧を更新

    } catch (err: any) {
      setExistingUserError(err.message || '既存ユーザーの管理者登録に失敗しました')
    } finally {
      setExistingUserLoading(false)
    }
  }

  const handleExistingUserInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setExistingUserForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const formatDate = (date: Date) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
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

  return (
    <ProtectedRoute>
      <AdminLayout title="管理者管理">
        <div className="max-w-7xl mx-auto">
          {/* ヘッダー */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">管理者管理</h1>
                <p className="mt-2 text-xs text-gray-600 dark:text-gray-300">
                  管理者アカウントの追加と管理ができます
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowExistingUserForm(!showExistingUserForm)}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors duration-200"
                >
                  {showExistingUserForm ? 'フォームを隠す' : '既存ユーザーを管理者に'}
                </button>
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200"
                >
                  {showAddForm ? 'フォームを隠す' : '管理者を追加'}
                </button>
              </div>
            </div>
          </div>

          {/* 既存ユーザー管理者登録フォーム */}
          {showExistingUserForm && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8 mb-8">
              <h2 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent mb-6">既存ユーザーを管理者に登録</h2>
              
              {/* 成功メッセージ */}
              {existingUserSuccess && (
                <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-green-800">{existingUserSuccess}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* エラーメッセージ */}
              {existingUserError && (
                <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-red-800">{existingUserError}</p>
                    </div>
                  </div>
                </div>
              )}

              <form onSubmit={handleExistingUserSubmit} className="space-y-6">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">既存ユーザー情報</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="existingEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        メールアドレス *
                      </label>
                      <input
                        id="existingEmail"
                        name="email"
                        type="email"
                        required
                        value={existingUserForm.email}
                        onChange={handleExistingUserInputChange}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="existing@signal.com"
                      />
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Firebase Authに既に存在するユーザーのメールアドレスを入力してください
                      </p>
                    </div>

                    <div>
                      <label htmlFor="existingDisplayName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        表示名 *
                      </label>
                      <input
                        id="existingDisplayName"
                        name="displayName"
                        type="text"
                        required
                        value={existingUserForm.displayName}
                        onChange={handleExistingUserInputChange}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="既存ユーザー"
                      />
                    </div>
                  </div>
                </div>

                {/* 注意事項 */}
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">注意事項</h3>
                      <div className="mt-2 text-sm text-yellow-700 dark:text-yellow-300">
                        <ul className="list-disc list-inside space-y-1">
                          <li>指定されたメールアドレスのユーザーがFirebase Authに存在する必要があります</li>
                          <li>既存のユーザーに管理者権限が付与されます</li>
                          <li>パスワードは変更されません</li>
                          <li>この操作は監査ログに記録されます</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 送信ボタン */}
                <div className="flex justify-center">
                  <button
                    type="submit"
                    disabled={existingUserLoading}
                    className="px-8 py-3 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {existingUserLoading ? (
                      <div className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        登録中...
                      </div>
                    ) : (
                      '既存ユーザーを管理者に登録'
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 管理者追加フォーム */}
          {showAddForm && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8 mb-8">
              <h2 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent mb-6">新しい管理者を追加</h2>
              
              {/* 成功メッセージ */}
              {success && (
                <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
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
                <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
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

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* 基本情報 */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">基本情報</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        メールアドレス *
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="admin@signal.com"
                      />
                    </div>

                    <div>
                      <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        表示名 *
                      </label>
                      <input
                        id="displayName"
                        name="displayName"
                        type="text"
                        required
                        value={formData.displayName}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="田中太郎"
                      />
                    </div>
                  </div>
                </div>

                {/* 認証情報 */}
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">認証情報</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label htmlFor="temporaryPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        仮パスワード *
                      </label>
                      <div className="flex space-x-2">
                        <input
                          id="temporaryPassword"
                          name="temporaryPassword"
                          type="text"
                          required
                          value={formData.temporaryPassword}
                          onChange={handleInputChange}
                          className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                          placeholder="8文字以上で入力"
                        />
                        <button
                          type="button"
                          onClick={generateSecurePassword}
                          className="px-4 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200 text-sm font-medium"
                        >
                          自動生成
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        8文字以上で入力してください。このパスワードを安全に共有してください。
                      </p>
                    </div>

                    <div>
                      <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        パスワード確認 *
                      </label>
                      <input
                        id="confirmPassword"
                        name="confirmPassword"
                        type="text"
                        required
                        value={formData.confirmPassword}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="パスワードを再入力"
                      />
                    </div>
                  </div>
                </div>

                {/* 管理者権限の説明 */}
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-red-800 dark:text-red-200">管理者権限について</h3>
                      <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                        <p>作成されるアカウントには以下の権限が付与されます：</p>
                        <ul className="list-disc list-inside mt-1 space-y-1">
                          <li>管理者ページへのアクセス</li>
                          <li>利用者の登録・管理</li>
                          <li>システム設定の変更</li>
                          <li>すべての操作の監査ログ記録</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 送信ボタン */}
                <div className="flex justify-center">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-8 py-3 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {isLoading ? (
                      <div className="flex items-center">
                        <div className="relative mr-3">
                          <div className="h-5 w-5 rounded-full border-2 border-white/30 animate-spin">
                            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-white animate-pulse"></div>
                          </div>
                        </div>
                        作成中...
                      </div>
                    ) : (
                      '管理者アカウントを作成'
                    )}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 管理者一覧 */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">管理者一覧</h2>
            </div>
            
            {loadingAdmins ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        管理者情報
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        ステータス
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        登録日
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        最終ログイン
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        操作
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {admins.length > 0 ? (
                      admins.map((admin) => (
                        <tr key={admin.uid} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-10 w-10 bg-gradient-to-r from-red-500 to-pink-500 rounded-lg flex items-center justify-center">
                                <span className="text-sm font-medium text-white">
                                  {admin.displayName.charAt(0).toUpperCase()}
                                </span>
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                  {admin.displayName}
                                  <span className="ml-2 inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                    管理者
                                  </span>
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  {admin.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {getStatusBadge(admin.status)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {formatDate(admin.addedAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {admin.lastLoginAt ? formatDate(admin.lastLoginAt) : '未ログイン'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button 
                              onClick={() => handleDetailClick(admin)}
                              className="text-red-600 hover:text-red-900 transition-colors duration-200"
                            >
                              詳細
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                          管理者が登録されていません
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* 管理者詳細モーダル */}
        <AdminDetailModal
          admin={selectedAdmin}
          isOpen={isDetailModalOpen}
          onClose={handleDetailModalClose}
          onUpdate={fetchAdmins}
        />
      </AdminLayout>
    </ProtectedRoute>
  )
}
