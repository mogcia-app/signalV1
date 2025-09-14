'use client'

import React, { useState, useEffect } from 'react'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import ToolLayout from '../components/ToolLayout'

// ---------- Types ----------
type NotificationType = 'system' | 'alert' | 'update' | 'achievement' | 'reminder' | 'warning'
type NotificationPriority = 'low' | 'medium' | 'high' | 'urgent'

interface Notification {
  id: string
  type: NotificationType
  priority: NotificationPriority
  title: string
  message: string
  timestamp: Date
  read: boolean
  actionUrl?: string
  actionText?: string
  icon?: string
  category?: string
}

// APIから通知を取得する関数
const fetchNotifications = async (idToken: string): Promise<Notification[]> => {
  try {
    console.log('🔍 通知取得開始')
    const response = await fetch('/api/tool/notifications', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      const errorData = await response.json()
      console.error('❌ 通知取得APIエラー:', errorData)
      throw new Error(errorData.error || '通知の取得に失敗しました')
    }
    
    const result = await response.json()
    console.log('✅ 通知取得成功:', result)
    
    if (result.success) {
      // APIのデータをNotification型に変換
      return result.data.map((item: any) => ({
        id: item.id,
        type: item.type,
        priority: item.priority,
        title: item.title,
        message: item.message,
        timestamp: new Date(item.createdAt),
        read: item.read || false,
        actionUrl: item.actionUrl,
        actionText: item.actionText,
        icon: item.icon,
        category: item.category
      }))
    } else {
      console.error('通知取得エラー:', result.error)
      return []
    }
  } catch (error) {
    console.error('通知取得エラー:', error)
    return []
  }
}

function NotificationsPageContent() {
  const { user, getIdToken, loading: authLoading } = useToolAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [typeFilter, setTypeFilter] = useState<NotificationType | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = useState<NotificationPriority | 'all'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'priority'>('newest')

  // 通知を読み込む
  const loadNotifications = async () => {
    try {
      setLoading(true)
      setError('')
      
      console.log('🔍 通知読み込み開始 - 認証状態:', { user: !!user, authLoading })
      
      // 認証トークンを取得
      const idToken = await getIdToken()
      console.log('🔍 認証トークン取得結果:', { hasToken: !!idToken, tokenLength: idToken?.length })
      
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました。ログインし直してください。')
      }
      
      const data = await fetchNotifications(idToken)
      setNotifications(data)
      console.log('✅ 通知読み込み完了:', data.length, '件')
    } catch (error) {
      console.error('通知読み込みエラー:', error)
      const errorMessage = error instanceof Error ? error.message : '通知の読み込みに失敗しました'
      setError(errorMessage)
      
      // 認証エラーの場合はログインページにリダイレクトを提案
      if (errorMessage.includes('認証') || errorMessage.includes('ログイン')) {
        setTimeout(() => {
          if (confirm('認証に問題があります。ログインページに移動しますか？')) {
            window.location.href = '/tool/login'
          }
        }, 2000)
      }
    } finally {
      setLoading(false)
    }
  }

  // 初回読み込み
  useEffect(() => {
    // 認証が完了してから通知を読み込む
    if (!authLoading && user) {
      loadNotifications()
    } else if (!authLoading && !user) {
      setError('ログインが必要です')
      setLoading(false)
    }
  }, [authLoading, user])

  // フィルタリングとソート
  const filteredNotifications = notifications
    .filter(notification => {
      if (filter === 'unread') return !notification.read
      if (filter === 'read') return notification.read
      return true
    })
    .filter(notification => {
      if (typeFilter === 'all') return true
      return notification.type === typeFilter
    })
    .filter(notification => {
      if (priorityFilter === 'all') return true
      return notification.priority === priorityFilter
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return b.timestamp.getTime() - a.timestamp.getTime()
      if (sortBy === 'oldest') return a.timestamp.getTime() - b.timestamp.getTime()
      if (sortBy === 'priority') {
        const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 }
        return priorityOrder[b.priority] - priorityOrder[a.priority]
      }
      return 0
    })

  // 通知を既読にする
  const markAsRead = async (id: string) => {
    try {
      const idToken = await getIdToken()
      if (!idToken) {
        console.error('認証トークンの取得に失敗しました')
        return
      }

      // APIで既読化
      const response = await fetch('/api/tool/notifications', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          notificationId: id,
          markAsRead: true
        })
      })

      if (response.ok) {
        // ローカル状態も更新
        setNotifications(prev => 
          prev.map(notification => 
            notification.id === id 
              ? { ...notification, read: true }
              : notification
          )
        )
        console.log('✅ 通知を既読にしました:', id)
      } else {
        console.error('既読化に失敗しました')
      }
    } catch (error) {
      console.error('既読化エラー:', error)
    }
  }

  // すべての通知を既読にする
  const markAllAsRead = async () => {
    try {
      const idToken = await getIdToken()
      if (!idToken) {
        console.error('認証トークンの取得に失敗しました')
        return
      }

      // 未読の通知をすべて既読化
      const unreadNotifications = notifications.filter(n => !n.read)
      
      for (const notification of unreadNotifications) {
        const response = await fetch('/api/tool/notifications', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            notificationId: notification.id,
            markAsRead: true
          })
        })

        if (!response.ok) {
          console.error('既読化に失敗しました:', notification.id)
        }
      }

      // ローカル状態も更新
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, read: true }))
      )
      console.log('✅ すべての通知を既読にしました')
    } catch (error) {
      console.error('一括既読化エラー:', error)
    }
  }

  // 通知を削除する
  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id))
  }

  // 未読数
  const unreadCount = notifications.filter(n => !n.read).length

  // 優先度の色を取得
  const getPriorityColor = (priority: NotificationPriority) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-50 border-red-200'
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200'
      case 'medium': return 'text-blue-600 bg-blue-50 border-blue-200'
      case 'low': return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  // タイプの色を取得
  const getTypeColor = (type: NotificationType) => {
    switch (type) {
      case 'achievement': return 'text-green-600'
      case 'alert': return 'text-red-600'
      case 'update': return 'text-blue-600'
      case 'reminder': return 'text-yellow-600'
      case 'warning': return 'text-red-600'
      case 'system': return 'text-gray-600'
    }
  }

  // 認証中の表示
  if (authLoading) {
    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-slate-800 rounded-lg p-12 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">認証を確認中...</p>
        </div>
      </div>
    )
  }

  // 未認証の場合
  if (!user) {
    return (
      <div className="space-y-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-8 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">🔒</span>
          </div>
          <h3 className="text-lg font-medium text-red-800 dark:text-red-200 mb-2">
            ログインが必要です
          </h3>
          <p className="text-red-600 dark:text-red-400 mb-4">
            通知を表示するにはログインしてください。
          </p>
          <button
            onClick={() => window.location.href = '/tool/login'}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
          >
            ログインページへ
          </button>
        </div>
      </div>
    )
  }

  return (
      <div className="space-y-6">
        {/* エラー表示 */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex items-center">
              <svg className="w-5 h-5 text-red-600 dark:text-red-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-red-800 dark:text-red-200">{error}</span>
            </div>
          </div>
        )}

        {/* ローディング表示 */}
        {loading ? (
          <div className="bg-white dark:bg-slate-800 rounded-lg p-12 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">通知を読み込み中...</p>
          </div>
        ) : (
          <>
          {/* ヘッダー統計 */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">総通知数</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{notifications.length}</p>
                </div>
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">📬</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">未読</p>
                  <p className="text-2xl font-bold text-red-600">{unreadCount}</p>
                </div>
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🔴</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">今週の通知</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                    {notifications.filter(n => {
                      const weekAgo = new Date()
                      weekAgo.setDate(weekAgo.getDate() - 7)
                      return n.timestamp >= weekAgo
                    }).length}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">📅</span>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">緊急通知</p>
                  <p className="text-2xl font-bold text-red-600">
                    {notifications.filter(n => n.priority === 'urgent' && !n.read).length}
                  </p>
                </div>
                <div className="w-12 h-12 bg-red-100 dark:bg-red-900/20 rounded-lg flex items-center justify-center">
                  <span className="text-2xl">🚨</span>
                </div>
              </div>
            </div>
          </div>

          {/* フィルターとソート */}
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="flex flex-wrap gap-4 items-center justify-between">
              <div className="flex flex-wrap gap-4">
                {/* 読み取り状態フィルター */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    読み取り状態
                  </label>
                  <select
                    value={filter}
                    onChange={(e) => setFilter(e.target.value as 'all' | 'unread' | 'read')}
                    className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="all">すべて</option>
                    <option value="unread">未読のみ</option>
                    <option value="read">既読のみ</option>
                  </select>
                </div>

                {/* タイプフィルター */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    通知タイプ
                  </label>
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as NotificationType | 'all')}
                    className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="all">すべて</option>
                    <option value="achievement">達成</option>
                    <option value="alert">アラート</option>
                    <option value="update">更新</option>
                    <option value="reminder">リマインダー</option>
                    <option value="warning">警告</option>
                    <option value="system">システム</option>
                  </select>
                </div>

                {/* 優先度フィルター */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    優先度
                  </label>
                  <select
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value as NotificationPriority | 'all')}
                    className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="all">すべて</option>
                    <option value="urgent">緊急</option>
                    <option value="high">高</option>
                    <option value="medium">中</option>
                    <option value="low">低</option>
                  </select>
                </div>

                {/* ソート */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    並び順
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'priority')}
                    className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="newest">新しい順</option>
                    <option value="oldest">古い順</option>
                    <option value="priority">優先度順</option>
                  </select>
                </div>
              </div>

              {/* アクションボタン */}
              <div className="flex gap-2">
                <button
                  onClick={markAllAsRead}
                  disabled={unreadCount === 0}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
                >
                  すべて既読にする
                </button>
              </div>
            </div>
          </div>

          {/* 通知一覧 */}
          <div className="space-y-4">
            {filteredNotifications.length === 0 ? (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-12 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">📭</span>
                </div>
                <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">
                  通知がありません
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  条件に一致する通知が見つかりませんでした。
                </p>
              </div>
            ) : (
              filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700 transition-all duration-200 hover:shadow-md ${
                    !notification.read ? 'ring-2 ring-blue-200 dark:ring-blue-800' : ''
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4 flex-1">
                      {/* アイコン */}
                      <div className="flex-shrink-0">
                        <div className={`w-12 h-12 rounded-lg flex items-center justify-center text-xl ${
                          notification.read ? 'bg-slate-100 dark:bg-slate-700' : 'bg-blue-100 dark:bg-blue-900/20'
                        }`}>
                          {notification.icon || '📢'}
                        </div>
                      </div>

                      {/* 通知内容 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-2">
                          <h3 className={`text-lg font-semibold ${
                            notification.read ? 'text-slate-700 dark:text-slate-300' : 'text-slate-900 dark:text-white'
                          }`}>
                            {notification.title}
                          </h3>
                          {!notification.read && (
                            <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                          )}
                        </div>

                        <p className="text-slate-600 dark:text-slate-400 mb-3">
                          {notification.message}
                        </p>

                        <div className="flex items-center space-x-4 text-sm">
                          <span className="text-slate-500 dark:text-slate-400">
                            {notification.timestamp.toLocaleString('ja-JP')}
                          </span>
                          
                          {notification.category && (
                            <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 rounded-full text-xs">
                              {notification.category}
                            </span>
                          )}

                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(notification.priority)}`}>
                            {notification.priority === 'urgent' ? '緊急' :
                             notification.priority === 'high' ? '高' :
                             notification.priority === 'medium' ? '中' : '低'}
                          </span>

                          <span className={`text-xs font-medium ${getTypeColor(notification.type)}`}>
                            {notification.type === 'achievement' ? '達成' :
                             notification.type === 'alert' ? 'アラート' :
                             notification.type === 'update' ? '更新' :
                             notification.type === 'reminder' ? 'リマインダー' :
                             notification.type === 'warning' ? '警告' : 'システム'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* アクションボタン */}
                    <div className="flex items-center space-x-2 ml-4">
                      {notification.actionUrl && notification.actionText && (
                        <a
                          href={notification.actionUrl}
                          className="px-4 py-2 bg-[#ff8a15] hover:bg-orange-600 text-white text-sm rounded-lg transition-colors"
                        >
                          {notification.actionText}
                        </a>
                      )}

                      {!notification.read && (
                        <button
                          onClick={() => markAsRead(notification.id)}
                          className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
                        >
                          既読にする
                        </button>
                      )}

                      <button
                        onClick={() => deleteNotification(notification.id)}
                        className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-sm rounded-lg transition-colors"
                      >
                        削除
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
        )}
      </div>
  )
}

export default function NotificationsPage() {
  return (
    <ToolLayout 
      title="お知らせ一覧" 
      subtitle="システムからの通知やお知らせを確認できます。"
    >
      <NotificationsPageContent />
    </ToolLayout>
  )
}
