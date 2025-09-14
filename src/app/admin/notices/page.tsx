
'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'

// 通知の型定義
type NotificationType = 'system' | 'alert' | 'update' | 'achievement' | 'reminder' | 'warning'
type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent'

interface Notification {
  id: string
  type: NotificationType
  priority: NotificationPriority
  title: string
  message: string
  category?: string
  icon?: string
  actionUrl?: string
  actionText?: string
  published: boolean
  publishStartDate?: string
  publishEndDate?: string
  createdAt: string
  updatedAt: string
  createdBy: string
}

export default function NoticesPage() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingNotification, setEditingNotification] = useState<Notification | null>(null)
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all')

  // 通知一覧を取得
  const fetchNotifications = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/notifications')
      const result = await response.json()
      
      if (result.success) {
        setNotifications(result.data)
      } else {
        setError('通知の取得に失敗しました')
      }
    } catch (error) {
      console.error('通知取得エラー:', error)
      setError('通知の取得中にエラーが発生しました')
    } finally {
      setLoading(false)
    }
  }

  // 通知を削除
  const deleteNotification = async (id: string) => {
    if (!confirm('この通知を削除しますか？')) return

    try {
      const response = await fetch(`/api/admin/notifications?id=${id}`, {
        method: 'DELETE'
      })
      const result = await response.json()
      
      if (result.success) {
        setNotifications(prev => prev.filter(n => n.id !== id))
      } else {
        alert('通知の削除に失敗しました')
      }
    } catch (error) {
      console.error('通知削除エラー:', error)
      alert('通知の削除中にエラーが発生しました')
    }
  }

  // 通知の公開状態を切り替え
  const togglePublishStatus = async (notification: Notification) => {
    try {
      const response = await fetch('/api/admin/notifications', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id: notification.id,
          published: !notification.published
        })
      })
      const result = await response.json()
      
      if (result.success) {
        setNotifications(prev => 
          prev.map(n => n.id === notification.id ? result.data : n)
        )
      } else {
        alert('通知の更新に失敗しました')
      }
    } catch (error) {
      console.error('通知更新エラー:', error)
      alert('通知の更新中にエラーが発生しました')
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  // フィルタリング
  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'published') return notification.published
    if (filter === 'draft') return !notification.published
    return true
  })

  // 優先度の色を取得
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800'
      case 'high': return 'bg-orange-100 text-orange-800'
      case 'medium': return 'bg-blue-100 text-blue-800'
      case 'low': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  // タイプの色を取得
  const getTypeColor = (type: string) => {
    switch (type) {
      case 'achievement': return 'text-green-600'
      case 'alert': return 'text-red-600'
      case 'update': return 'text-blue-600'
      case 'reminder': return 'text-yellow-600'
      case 'warning': return 'text-red-600'
      case 'system': return 'text-gray-600'
      default: return 'text-gray-600'
    }
  }

  // 通知作成・編集用のフォーム状態
  const [formData, setFormData] = useState({
    type: 'system' as NotificationType,
    priority: 'medium' as NotificationPriority,
    title: '',
    message: '',
    category: '',
    icon: '📢',
    actionUrl: '',
    actionText: '',
    published: false,
    publishStartDate: '',
    publishEndDate: ''
  })

  // フォームをリセット
  const resetForm = () => {
    setFormData({
      type: 'system',
      priority: 'medium',
      title: '',
      message: '',
      category: '',
      icon: '📢',
      actionUrl: '',
      actionText: '',
      published: false,
      publishStartDate: '',
      publishEndDate: ''
    })
  }

  // 通知作成・更新
  const saveNotification = async () => {
    try {
      const url = editingNotification ? '/api/admin/notifications' : '/api/admin/notifications'
      const method = editingNotification ? 'PUT' : 'POST'
      
      const payload = editingNotification 
        ? { id: editingNotification.id, ...formData }
        : formData

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })
      
      const result = await response.json()
      
      if (result.success) {
        if (editingNotification) {
          setNotifications(prev => 
            prev.map(n => n.id === editingNotification.id ? result.data : n)
          )
        } else {
          setNotifications(prev => [result.data, ...prev])
        }
        
        setShowCreateModal(false)
        setEditingNotification(null)
        resetForm()
      } else {
        alert('保存に失敗しました: ' + result.error)
      }
    } catch (error) {
      console.error('保存エラー:', error)
      alert('保存中にエラーが発生しました')
    }
  }

  // 編集モードでフォームを設定
  const handleEdit = (notification: Notification) => {
    setFormData({
      type: notification.type,
      priority: notification.priority,
      title: notification.title,
      message: notification.message,
      category: notification.category || '',
      icon: notification.icon || '📢',
      actionUrl: notification.actionUrl || '',
      actionText: notification.actionText || '',
      published: notification.published,
      publishStartDate: notification.publishStartDate ? notification.publishStartDate.split('T')[0] : '',
      publishEndDate: notification.publishEndDate ? notification.publishEndDate.split('T')[0] : ''
    })
    setEditingNotification(notification)
    setShowCreateModal(true)
  }

  // 新規作成モードでフォームを設定
  const handleCreate = () => {
    resetForm()
    setEditingNotification(null)
    setShowCreateModal(true)
  }

  return (
    <AdminLayout title="お知らせ管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">お知らせ管理</h1>
            <p className="mt-1 text-sm text-gray-600">
              お知らせの作成・編集・公開管理ができます
            </p>
          </div>
          <button 
            onClick={handleCreate}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
          >
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            お知らせ作成
          </button>
        </div>
      </div>

      {/* フィルター */}
      <div className="mb-4">
        <div className="flex space-x-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'all' 
                ? 'bg-red-100 text-red-700' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            すべて ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('published')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'published' 
                ? 'bg-green-100 text-green-700' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            公開中 ({notifications.filter(n => n.published).length})
          </button>
          <button
            onClick={() => setFilter('draft')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === 'draft' 
                ? 'bg-yellow-100 text-yellow-700' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            下書き ({notifications.filter(n => !n.published).length})
          </button>
        </div>
      </div>

      {/* エラー表示 */}
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center">
            <svg className="w-5 h-5 text-red-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-red-800">{error}</span>
          </div>
        </div>
      )}

      {/* お知らせ一覧 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-red-600 border-t-transparent mx-auto mb-4"></div>
            <p className="text-gray-600">読み込み中...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5-5-5h5v-5a7.5 7.5 0 0 0-15 0v5h5l-5 5-5-5h5v-5a7.5 7.5 0 0 0 15 0v5z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">通知がありません</h3>
            <p className="text-gray-600">新しい通知を作成してください。</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    通知内容
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    タイプ・優先度
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ステータス
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    公開期間
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    作成日
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredNotifications.map((notification) => (
                  <tr key={notification.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-start space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center text-lg">
                            {notification.icon || '📢'}
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-gray-900 truncate">
                            {notification.title}
                          </div>
                          <div className="text-sm text-gray-500 line-clamp-2">
                            {notification.message}
                          </div>
                          {notification.category && (
                            <span className="inline-block mt-1 px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                              {notification.category}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="space-y-1">
                        <span className={`text-xs font-medium ${getTypeColor(notification.type)}`}>
                          {notification.type === 'achievement' ? '達成' :
                           notification.type === 'alert' ? 'アラート' :
                           notification.type === 'update' ? '更新' :
                           notification.type === 'reminder' ? 'リマインダー' :
                           notification.type === 'warning' ? '警告' : 'システム'}
                        </span>
                        <br />
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(notification.priority)}`}>
                          {notification.priority === 'urgent' ? '緊急' :
                           notification.priority === 'high' ? '高' :
                           notification.priority === 'medium' ? '中' : '低'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        notification.published 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {notification.published ? '公開中' : '下書き'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {notification.publishStartDate && notification.publishEndDate ? (
                        <div>
                          <div>{new Date(notification.publishStartDate).toLocaleDateString('ja-JP')}</div>
                          <div>〜 {new Date(notification.publishEndDate).toLocaleDateString('ja-JP')}</div>
                        </div>
                      ) : (
                        <span className="text-gray-400">未設定</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(notification.createdAt).toLocaleDateString('ja-JP')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(notification)}
                          className="text-red-600 hover:text-red-900 transition-colors duration-200"
                        >
                          編集
                        </button>
                        <button
                          onClick={() => togglePublishStatus(notification)}
                          className={`transition-colors duration-200 ${
                            notification.published 
                              ? 'text-yellow-600 hover:text-yellow-900' 
                              : 'text-green-600 hover:text-green-900'
                          }`}
                        >
                          {notification.published ? '非公開' : '公開'}
                        </button>
                        <button
                          onClick={() => deleteNotification(notification.id)}
                          className="text-red-600 hover:text-red-900 transition-colors duration-200"
                        >
                          削除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 作成・編集モーダル */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  {editingNotification ? 'お知らせ編集' : 'お知らせ作成'}
                </h3>
                <button
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingNotification(null)
                    resetForm()
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                {/* 基本情報 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      通知タイプ *
                    </label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as NotificationType }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="system">システム</option>
                      <option value="alert">アラート</option>
                      <option value="update">更新</option>
                      <option value="achievement">達成</option>
                      <option value="reminder">リマインダー</option>
                      <option value="warning">警告</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      優先度 *
                    </label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as NotificationPriority }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="low">低</option>
                      <option value="medium">中</option>
                      <option value="high">高</option>
                      <option value="urgent">緊急</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    タイトル *
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="通知のタイトルを入力"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    メッセージ *
                  </label>
                  <textarea
                    value={formData.message}
                    onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="通知の内容を入力"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      カテゴリ
                    </label>
                    <input
                      type="text"
                      value={formData.category}
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="例: システム、パフォーマンス"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      アイコン
                    </label>
                    <input
                      type="text"
                      value={formData.icon}
                      onChange={(e) => setFormData(prev => ({ ...prev, icon: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="例: 📢, ⚠️, 🎉"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      アクションURL
                    </label>
                    <input
                      type="text"
                      value={formData.actionUrl}
                      onChange={(e) => setFormData(prev => ({ ...prev, actionUrl: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="例: /tool/instagram/analysis"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      アクションテキスト
                    </label>
                    <input
                      type="text"
                      value={formData.actionText}
                      onChange={(e) => setFormData(prev => ({ ...prev, actionText: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                      placeholder="例: 分析を見る"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      公開開始日
                    </label>
                    <input
                      type="date"
                      value={formData.publishStartDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, publishStartDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      公開終了日
                    </label>
                    <input
                      type="date"
                      value={formData.publishEndDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, publishEndDate: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="published"
                    checked={formData.published}
                    onChange={(e) => setFormData(prev => ({ ...prev, published: e.target.checked }))}
                    className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                  />
                  <label htmlFor="published" className="ml-2 block text-sm text-gray-700">
                    すぐに公開する
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => {
                    setShowCreateModal(false)
                    setEditingNotification(null)
                    resetForm()
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors duration-200"
                >
                  キャンセル
                </button>
                <button
                  onClick={saveNotification}
                  disabled={!formData.title || !formData.message}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-lg transition-colors duration-200"
                >
                  {editingNotification ? '更新' : '作成'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
