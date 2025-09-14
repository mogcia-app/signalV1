'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'
import ProtectedRoute from '@/components/ProtectedRoute'
import PageLoading from '@/components/ui/PageLoading'
import { useAuth } from '@/contexts/AuthContext'

interface User {
  uid: string
  email: string
  displayName: string
  plan: 'trial' | 'annual'
  usage: 'solo' | 'team'
  sns: Array<'instagram' | 'x' | 'tiktok' | 'youtube'>
  status: string
  addedAt: Date
  lastLoginAt: Date | null
  teamInfo: {
    teamName: string
    teamSize: number
  } | null
  addedBy: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

const SNS_LABELS = {
  instagram: 'Instagram',
  x: 'X (Twitter)',
  tiktok: 'TikTok',
  youtube: 'YouTube'
}

export default function UsersPage() {
  const { user } = useAuth()
  const [users, setUsers] = useState<User[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    status: 'all',
    plan: 'all',
    usage: 'all'
  })
  const [deletingUser, setDeletingUser] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{
    userId: string
    userName: string
  } | null>(null)
  const [showUsageChangeModal, setShowUsageChangeModal] = useState<{
    userId: string
    userName: string
    currentUsage: 'solo' | 'team'
  } | null>(null)
  const [changingUsage, setChangingUsage] = useState<string | null>(null)
  
  // 利用者登録用の状態
  const [showRegistrationModal, setShowRegistrationModal] = useState(false)
  const [registrationData, setRegistrationData] = useState({
    email: '',
    displayName: '',
    plan: 'trial' as 'trial' | 'annual',
    usage: 'solo' as 'solo' | 'team',
    sns: [] as Array<'instagram' | 'x' | 'tiktok' | 'youtube'>,
    teamInfo: {
      teamName: '',
      teamSize: 1
    },
    aiProfiles: {} as {
      [key in 'instagram' | 'x' | 'tiktok' | 'youtube']?: {
        businessType: string
        targetAudience: string
        contentStrategy: string
        painPoints: string
        teamStructure: string
        goals: string
      }
    }
  })
  const [registrationLoading, setRegistrationLoading] = useState(false)
  const [registrationError, setRegistrationError] = useState('')
  const [registrationSuccess, setRegistrationSuccess] = useState('')
  const [deleteSuccess, setDeleteSuccess] = useState('')

  // 利用者登録関数
  const registerUser = async () => {
    try {
      setRegistrationLoading(true)
      setRegistrationError('')
      setRegistrationSuccess('')
      
      console.log('🔍 利用者登録開始:', registrationData)
      
      if (!user) {
        throw new Error('認証が必要です')
      }
      
      const idToken = await user.getIdToken()
      
      // 一時パスワードを生成
      const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8).toUpperCase()
      
      const response = await fetch('/api/admin/register-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          idToken,
          userData: {
            ...registrationData,
            temporaryPassword: tempPassword
          }
        })
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || '利用者登録に失敗しました')
      }
      
      const result = await response.json()
      console.log('✅ 利用者登録成功:', result)
      
      // 成功メッセージを設定
      setRegistrationSuccess(`利用者の登録が完了しました！\n\n【登録情報】\nメールアドレス: ${result.email}\n表示名: ${result.displayName}\nプラン: ${registrationData.plan === 'trial' ? '14日間トライアル' : '1年本契約'}\n利用形態: ${registrationData.usage === 'solo' ? 'ソロ利用' : 'チーム利用'}\n選択SNS: ${registrationData.sns.map(s => s).join(', ')}\n\n【ログイン情報】\n一時パスワード: ${tempPassword}\n\n【ログインURL】\n${result.loginInfo?.loginUrl || '/tool/login'}`)
      
      // フォームをリセット
      setRegistrationData({
        email: '',
        displayName: '',
        plan: 'trial',
        usage: 'solo',
        sns: [],
        teamInfo: {
          teamName: '',
          teamSize: 1
        },
        aiProfiles: {}
      })
      
      // ユーザー一覧を再取得
      await fetchUsers(pagination?.page || 1)
      
      // モーダルを閉じる
      setTimeout(() => {
        setShowRegistrationModal(false)
        setRegistrationSuccess('')
      }, 3000)
      
    } catch (error: any) {
      console.error('❌ 利用者登録エラー:', error)
      setRegistrationError(error.message || '利用者登録に失敗しました')
    } finally {
      setRegistrationLoading(false)
    }
  }

  // 利用形態変更関数
  const changeUsage = async (userId: string, newUsage: 'solo' | 'team') => {
    try {
      setChangingUsage(userId)
      console.log('🔍 利用形態変更開始:', { userId, newUsage })
      
      if (!user) {
        throw new Error('認証が必要です')
      }
      
      const idToken = await user.getIdToken()
      
      const response = await fetch('/api/admin/users/change-usage', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId, usage: newUsage })
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || '利用形態変更に失敗しました')
      }
      
      const result = await response.json()
      console.log('✅ 利用形態変更成功:', result)
      
      // ユーザー一覧を再取得
      await fetchUsers(pagination?.page || 1)
      
      setShowUsageChangeModal(null)
      
    } catch (error: any) {
      console.error('❌ 利用形態変更エラー:', error)
      setError(error.message || '利用形態変更に失敗しました')
    } finally {
      setChangingUsage(null)
    }
  }

  // ユーザー削除関数（簡易版）
  const deleteUser = async (userId: string) => {
    try {
      setDeletingUser(userId)
      console.log('🔍 ユーザー削除開始（バックエンドAPI呼び出し）:', { userId })
      
      if (!user) {
        throw new Error('認証が必要です')
      }
      
      const idToken = await user.getIdToken()
      
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error('❌ 削除APIエラー:', errorData)
        throw new Error(errorData.message || errorData.error || 'ユーザー削除に失敗しました')
      }
      
      const result = await response.json()
      console.log('✅ ユーザー削除成功:', result)
      
      // 成功メッセージを設定
      setDeleteSuccess('ユーザーが正常に削除されました')
      
      // ローカル状態からも即座にユーザーを削除
      setUsers(prevUsers => {
        const updatedUsers = prevUsers.filter(user => user.uid !== userId)
        console.log('🗑️ ローカル状態からユーザーを削除:', { before: prevUsers.length, after: updatedUsers.length })
        return updatedUsers
      })
      
      // ページネーション情報も更新
      setPagination(prevPagination => {
        if (prevPagination) {
          const newTotal = Math.max(0, prevPagination.total - 1)
          const newTotalPages = Math.ceil(newTotal / prevPagination.limit)
          const newPage = newTotalPages > 0 ? Math.min(prevPagination.page, newTotalPages) : 1
          
          console.log('📊 ページネーション更新:', { 
            before: { total: prevPagination.total, totalPages: prevPagination.totalPages, page: prevPagination.page },
            after: { total: newTotal, totalPages: newTotalPages, page: newPage }
          })
          
          return {
            ...prevPagination,
            total: newTotal,
            totalPages: newTotalPages,
            page: newPage
          }
        }
        return prevPagination
      })
      
      // 削除処理では再取得をスキップ（ローカル状態の更新で十分）
      // 必要に応じて手動でリフレッシュボタンを提供
      console.log('✅ 削除処理完了（再取得スキップ）')
      
      setShowDeleteConfirm(null)
      
      // 成功メッセージを3秒後にクリア
      setTimeout(() => {
        setDeleteSuccess('')
      }, 3000)
      
    } catch (error: any) {
      console.error('❌ ユーザー削除エラー:', error)
      setError(error.message || 'ユーザー削除に失敗しました')
    } finally {
      setDeletingUser(null)
    }
  }

  const fetchUsers = async (page = 1) => {
    try {
      console.log('🔍 fetchUsers開始:', { page, filters })
      setLoading(true)
      setError('') // エラーをリセット
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...filters
      })

      console.log('📡 API呼び出し:', `/api/admin/users?${params}`)
      const response = await fetch(`/api/admin/users?${params}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('利用者一覧の取得に失敗しました')
      }

      const result = await response.json()
      console.log('📊 取得したデータ:', { usersCount: result.users?.length, pagination: result.pagination })
      
      // 削除されたユーザーをフィルタリング（削除処理中の場合）
      const filteredUsers = result.users || []
      console.log('📊 フィルタリング後のデータ:', { usersCount: filteredUsers.length })
      
      setUsers(filteredUsers) // 空配列のフォールバック
      setPagination(result.pagination)
    } catch (err: any) {
      setError(err.message)
      setUsers([]) // エラー時は空配列に設定
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (user) {
      fetchUsers()
    }
  }, [user, filters])

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }))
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

  const getPlanBadge = (plan: string) => {
    const planConfig = {
      trial: { label: 'トライアル', color: 'bg-blue-100 text-blue-800' },
      annual: { label: '年額プラン', color: 'bg-purple-100 text-purple-800' }
    }
    
    const config = planConfig[plan as keyof typeof planConfig] || planConfig.trial
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    )
  }

  if (loading && users.length === 0) {
    return (
      <ProtectedRoute>
        <AdminLayout title="利用者一覧">
          <PageLoading message="利用者情報を読み込み中..." showSkeleton={true} />
        </AdminLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <AdminLayout title="利用者一覧">
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">利用者一覧</h1>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                登録された利用者の一覧と管理ができます
              </p>
            </div>
            <div className="flex items-center space-x-3">
              <span className="text-sm text-gray-500 dark:text-gray-400">
                総利用者数: {pagination?.total || 0}
              </span>
              <button
                onClick={() => setShowRegistrationModal(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                + 利用者登録
              </button>
            </div>
          </div>
        </div>

        {/* フィルター */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <div className="flex items-center space-x-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                ステータス
              </label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="all">すべて</option>
                <option value="active">アクティブ</option>
                <option value="inactive">非アクティブ</option>
                <option value="suspended">停止中</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                プラン
              </label>
              <select
                value={filters.plan}
                onChange={(e) => handleFilterChange('plan', e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="all">すべて</option>
                <option value="trial">トライアル</option>
                <option value="annual">年額プラン</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                利用形態
              </label>
              <select
                value={filters.usage}
                onChange={(e) => handleFilterChange('usage', e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
              >
                <option value="all">すべて</option>
                <option value="solo">ソロ利用</option>
                <option value="team">チーム利用</option>
              </select>
            </div>
          </div>
        </div>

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

        {/* 成功メッセージ */}
        {deleteSuccess && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-green-800">{deleteSuccess}</p>
              </div>
            </div>
          </div>
        )}

        {/* 利用者一覧テーブル */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    利用者情報
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    プラン・形態
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    選択SNS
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
                    アクション
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {users && users.length > 0 ? (
                  users.map((user) => (
                    <tr key={user.uid} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                            <span className="text-sm font-medium text-white">
                              {user.displayName.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                              {user.displayName}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {user.email}
                            </div>
                            {user.usage === 'team' && user.teamInfo && (
                              <div className="text-xs text-gray-400 dark:text-gray-500">
                                {user.teamInfo.teamName} ({user.teamInfo.teamSize}人)
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="space-y-1">
                          {getPlanBadge(user.plan)}
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {user.usage === 'solo' ? 'ソロ利用' : 'チーム利用'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1">
                          {user.sns && user.sns.map((sns) => (
                            <span
                              key={sns}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                            >
                              {SNS_LABELS[sns]}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(user.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {formatDate(user.addedAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {user.lastLoginAt ? formatDate(user.lastLoginAt) : '未ログイン'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => setShowUsageChangeModal({
                              userId: user.uid,
                              userName: user.displayName,
                              currentUsage: user.usage
                            })}
                            disabled={changingUsage === user.uid}
                            className="text-blue-600 hover:text-blue-900 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {changingUsage === user.uid ? '変更中...' : '利用形態変更'}
                          </button>
                          <button
                            onClick={() => {
                              console.log('🗑️ 削除ボタンクリック:', { userId: user.uid, userName: user.displayName })
                              setShowDeleteConfirm({
                                userId: user.uid,
                                userName: user.displayName
                              })
                            }}
                            disabled={deletingUser === user.uid}
                            className="px-3 py-1 text-sm text-red-600 hover:text-red-900 hover:bg-red-50 rounded-md disabled:opacity-50 disabled:cursor-not-allowed border border-red-200"
                          >
                            {deletingUser === user.uid ? '削除中...' : '🗑️ 削除'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                      {loading ? '読み込み中...' : '利用者が登録されていません'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ページネーション */}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">
              {pagination.total}件中 {(pagination.page - 1) * pagination.limit + 1}-
              {Math.min(pagination.page * pagination.limit, pagination.total)}件を表示
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => fetchUsers(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                前へ
              </button>
              <span className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                {pagination.page} / {pagination.totalPages}
              </span>
              <button
                onClick={() => fetchUsers(pagination.page + 1)}
                disabled={pagination.page >= pagination.totalPages}
                className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                次へ
              </button>
            </div>
          </div>
        )}

        {/* 利用形態変更モーダル */}
        {showUsageChangeModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex items-center mb-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">利用形態を変更しますか？</h3>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-sm text-gray-500 mb-2">
                  以下のユーザーの利用形態を変更しようとしています：
                </p>
                <div className="bg-gray-50 rounded-md p-3 mb-4">
                  <p className="font-medium text-gray-900">{showUsageChangeModal.userName}</p>
                  <p className="text-sm text-gray-500">
                    現在: {showUsageChangeModal.currentUsage === 'solo' ? '個人利用' : 'チーム利用'}
                  </p>
                </div>
                
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="usage"
                      value="solo"
                      defaultChecked={showUsageChangeModal.currentUsage === 'solo'}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">個人利用（solo）</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="usage"
                      value="team"
                      defaultChecked={showUsageChangeModal.currentUsage === 'team'}
                      className="mr-2"
                    />
                    <span className="text-sm text-gray-700">チーム利用（team）</span>
                  </label>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowUsageChangeModal(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  キャンセル
                </button>
                <button
                  onClick={() => {
                    const selectedUsage = document.querySelector('input[name="usage"]:checked') as HTMLInputElement
                    if (selectedUsage) {
                      changeUsage(showUsageChangeModal.userId, selectedUsage.value as 'solo' | 'team')
                    }
                  }}
                  disabled={changingUsage === showUsageChangeModal.userId}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {changingUsage === showUsageChangeModal.userId ? '変更中...' : '変更する'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 利用者登録モーダル */}
        {showRegistrationModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">利用者登録</h3>
                <button
                  onClick={() => setShowRegistrationModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {registrationSuccess && (
                <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-md">
                  <pre className="text-sm text-green-800 whitespace-pre-wrap">{registrationSuccess}</pre>
                </div>
              )}
              
              {registrationError && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-800">{registrationError}</p>
                </div>
              )}
              
              <div className="space-y-4">
                {/* 基本情報 */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">メールアドレス *</label>
                    <input
                      type="email"
                      value={registrationData.email}
                      onChange={(e) => setRegistrationData(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="user@example.com"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">表示名 *</label>
                    <input
                      type="text"
                      value={registrationData.displayName}
                      onChange={(e) => setRegistrationData(prev => ({ ...prev, displayName: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="山田太郎"
                    />
                  </div>
                </div>
                
                {/* プラン・利用形態 */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">プラン</label>
                    <select
                      value={registrationData.plan}
                      onChange={(e) => setRegistrationData(prev => ({ ...prev, plan: e.target.value as 'trial' | 'annual' }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="trial">14日間トライアル</option>
                      <option value="annual">1年本契約</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">利用形態</label>
                    <select
                      value={registrationData.usage}
                      onChange={(e) => setRegistrationData(prev => ({ ...prev, usage: e.target.value as 'solo' | 'team' }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="solo">個人利用</option>
                      <option value="team">チーム利用</option>
                    </select>
                  </div>
                </div>
                
                {/* SNS選択 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">利用SNS</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['instagram', 'x', 'tiktok', 'youtube'].map((sns) => (
                      <label key={sns} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={registrationData.sns.includes(sns as any)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setRegistrationData(prev => ({
                                ...prev,
                                sns: [...prev.sns, sns as any]
                              }))
                            } else {
                              setRegistrationData(prev => ({
                                ...prev,
                                sns: prev.sns.filter(s => s !== sns)
                              }))
                            }
                          }}
                          className="mr-2"
                        />
                        <span className="text-sm text-gray-700 capitalize">{sns}</span>
                      </label>
                    ))}
                  </div>
                </div>
                
                {/* チーム情報（チーム利用の場合） */}
                {registrationData.usage === 'team' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">チーム名</label>
                      <input
                        type="text"
                        value={registrationData.teamInfo.teamName}
                        onChange={(e) => setRegistrationData(prev => ({
                          ...prev,
                          teamInfo: { ...prev.teamInfo, teamName: e.target.value }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="チーム名"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">チームサイズ</label>
                      <input
                        type="number"
                        min="1"
                        value={registrationData.teamInfo.teamSize}
                        onChange={(e) => setRegistrationData(prev => ({
                          ...prev,
                          teamInfo: { ...prev.teamInfo, teamSize: parseInt(e.target.value) || 1 }
                        }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                )}
                
                {/* AI設定（選択したSNS別） */}
                {registrationData.sns.length > 0 && (
                  <div className="border-t pt-4">
                    <h4 className="text-lg font-medium text-gray-900 mb-4">AI設定</h4>
                    <div className="space-y-6">
                      {registrationData.sns.map((sns) => (
                        <div key={sns} className="bg-gray-50 rounded-lg p-4">
                          <h5 className="text-md font-medium text-gray-800 mb-3 capitalize">{sns} のAI設定</h5>
                          <div className="grid grid-cols-1 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">事業タイプ</label>
                              <input
                                type="text"
                                value={registrationData.aiProfiles[sns]?.businessType || ''}
                                onChange={(e) => setRegistrationData(prev => ({
                                  ...prev,
                                  aiProfiles: {
                                    ...prev.aiProfiles,
                                    [sns]: {
                                      ...prev.aiProfiles[sns],
                                      businessType: e.target.value
                                    }
                                  }
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="例: 美容・ファッション、飲食店、IT企業など"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">ターゲットオーディエンス</label>
                              <input
                                type="text"
                                value={registrationData.aiProfiles[sns]?.targetAudience || ''}
                                onChange={(e) => setRegistrationData(prev => ({
                                  ...prev,
                                  aiProfiles: {
                                    ...prev.aiProfiles,
                                    [sns]: {
                                      ...prev.aiProfiles[sns],
                                      targetAudience: e.target.value
                                    }
                                  }
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="例: 20-30代女性、ビジネスパーソン、学生など"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">コンテンツ戦略</label>
                              <textarea
                                value={registrationData.aiProfiles[sns]?.contentStrategy || ''}
                                onChange={(e) => setRegistrationData(prev => ({
                                  ...prev,
                                  aiProfiles: {
                                    ...prev.aiProfiles,
                                    [sns]: {
                                      ...prev.aiProfiles[sns],
                                      contentStrategy: e.target.value
                                    }
                                  }
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                rows={3}
                                placeholder="例: エデュテインメント中心、商品紹介、ブランドストーリーなど"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">課題・ペインポイント</label>
                              <textarea
                                value={registrationData.aiProfiles[sns]?.painPoints || ''}
                                onChange={(e) => setRegistrationData(prev => ({
                                  ...prev,
                                  aiProfiles: {
                                    ...prev.aiProfiles,
                                    [sns]: {
                                      ...prev.aiProfiles[sns],
                                      painPoints: e.target.value
                                    }
                                  }
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                rows={3}
                                placeholder="例: 認知度不足、売上向上、ブランドイメージ向上など"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">チーム構成</label>
                              <input
                                type="text"
                                value={registrationData.aiProfiles[sns]?.teamStructure || ''}
                                onChange={(e) => setRegistrationData(prev => ({
                                  ...prev,
                                  aiProfiles: {
                                    ...prev.aiProfiles,
                                    [sns]: {
                                      ...prev.aiProfiles[sns],
                                      teamStructure: e.target.value
                                    }
                                  }
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="例: 1人、3-5人チーム、外部委託など"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">目標・ゴール</label>
                              <textarea
                                value={registrationData.aiProfiles[sns]?.goals || ''}
                                onChange={(e) => setRegistrationData(prev => ({
                                  ...prev,
                                  aiProfiles: {
                                    ...prev.aiProfiles,
                                    [sns]: {
                                      ...prev.aiProfiles[sns],
                                      goals: e.target.value
                                    }
                                  }
                                }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                rows={3}
                                placeholder="例: フォロワー1万人達成、月間売上100万円、ブランド認知度向上など"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowRegistrationModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  キャンセル
                </button>
                <button
                  onClick={registerUser}
                  disabled={registrationLoading || !registrationData.email || !registrationData.displayName}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {registrationLoading ? '登録中...' : '登録する'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 削除確認モーダル */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <div className="flex items-center mb-4">
                <div className="flex-shrink-0">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-medium text-gray-900">ユーザーを削除しますか？</h3>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-sm text-gray-500 mb-2">
                  以下のユーザーを削除しようとしています：
                </p>
                <div className="bg-gray-50 rounded-md p-3">
                  <p className="font-medium text-gray-900">{showDeleteConfirm.userName}</p>
                  <p className="text-sm text-gray-500">この操作は取り消せません</p>
                </div>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                >
                  キャンセル
                </button>
                <button
                  onClick={() => {
                    console.log('🗑️ 削除確認ボタンクリック:', showDeleteConfirm)
                    console.log('🗑️ 削除実行:', showDeleteConfirm.userId)
                    deleteUser(showDeleteConfirm.userId)
                  }}
                  disabled={deletingUser === showDeleteConfirm.userId}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deletingUser === showDeleteConfirm.userId ? '削除中...' : '🗑️ 削除する'}
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminLayout>
    </ProtectedRoute>
  )
}