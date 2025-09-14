import React, { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Atom } from 'lucide-react'

interface Notification {
  id: string
  type: 'success' | 'warning' | 'info' | 'danger'
  title: string
  message: string
  timestamp: string
  read: boolean
  priority: 'high' | 'medium' | 'low'
}

interface NotificationData {
  notifications: Notification[]
  unreadCount: number
  priorityCounts: {
    high: number
    medium: number
    low: number
  }
  generatedAt: string
}

export default function NotificationIcon() {
  const [notificationData, setNotificationData] = useState<NotificationData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [showDropdown, setShowDropdown] = useState(false)
  const [error, setError] = useState('')
  const [readNotifications, setReadNotifications] = useState<Set<string>>(new Set())
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // ローカルストレージから既読状態を読み込み
  useEffect(() => {
    const savedReadNotifications = localStorage.getItem('readNotifications')
    if (savedReadNotifications) {
      try {
        const readIds = JSON.parse(savedReadNotifications)
        setReadNotifications(new Set(readIds))
      } catch (err) {
        console.error('既読状態の読み込みに失敗:', err)
      }
    }
  }, [])

  // 既読状態をローカルストレージに保存
  const saveReadNotifications = (readIds: Set<string>) => {
    localStorage.setItem('readNotifications', JSON.stringify(Array.from(readIds)))
  }

  // 通知データを取得
  const fetchNotifications = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/tool/notifications', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          // APIレスポンスをNotificationData形式に変換
          const notifications = result.data || []
          
          // 既読状態を適用
          console.log('🔍 既読状態デバッグ:', {
            readNotifications: Array.from(readNotifications),
            notificationIds: notifications.map((n: any) => n.id)
          })
          
          const notificationsWithReadState = notifications.map((n: any) => {
            const isRead = readNotifications.has(n.id)
            console.log(`通知 ${n.id}: ${isRead ? '既読' : '未読'}`)
            
            return {
              id: n.id,
              type: n.type === 'alert' || n.type === 'warning' ? 'danger' : 
                    n.type === 'achievement' ? 'success' : 
                    n.type === 'update' ? 'info' : 'info',
              title: n.title,
              message: n.message,
              timestamp: n.createdAt,
              read: isRead, // ローカルストレージの既読状態を適用
              priority: n.priority
            }
          })
          
          const unreadCount = notificationsWithReadState.filter((n: any) => !n.read).length
          const priorityCounts = {
            high: notificationsWithReadState.filter((n: any) => (n.priority === 'high' || n.priority === 'urgent') && !n.read).length,
            medium: notificationsWithReadState.filter((n: any) => n.priority === 'medium' && !n.read).length,
            low: notificationsWithReadState.filter((n: any) => n.priority === 'low' && !n.read).length
          }
          
          setNotificationData({
            notifications: notificationsWithReadState,
            unreadCount,
            priorityCounts,
            generatedAt: new Date().toISOString()
          })
        } else {
          setError('通知の取得に失敗しました')
        }
      } else {
        setError('通知の取得に失敗しました')
      }
    } catch (err) {
      setError('通知の取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  // 通知を既読にする
  const markAsRead = async (notificationId: string) => {
    try {
      // Firebase認証トークンを取得
      const user = await import('firebase/auth').then(auth => auth.getAuth())
      const token = await user.currentUser?.getIdToken()
      
      if (!token) {
        console.error('認証トークンが取得できません')
        return
      }

      const response = await fetch('/api/tool/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ notificationId, markAsRead: true })
      })

      if (response.ok) {
        // ローカルストレージに既読状態を保存
        const newReadNotifications = new Set(readNotifications)
        newReadNotifications.add(notificationId)
        console.log('📝 既読処理:', {
          notificationId,
          before: Array.from(readNotifications),
          after: Array.from(newReadNotifications)
        })
        setReadNotifications(newReadNotifications)
        saveReadNotifications(newReadNotifications)

        // ローカル状態を更新
        setNotificationData(prev => {
          if (!prev) return prev
          
          // 既読にする通知が実際に未読だった場合のみカウントを減らす
          const targetNotification = prev.notifications.find(n => n.id === notificationId)
          const shouldDecreaseCount = targetNotification && !targetNotification.read
          
          return {
            ...prev,
            notifications: prev.notifications.map(n => 
              n.id === notificationId ? { ...n, read: true } : n
            ),
            unreadCount: shouldDecreaseCount ? Math.max(0, prev.unreadCount - 1) : prev.unreadCount
          }
        })
      }
    } catch (err) {
      console.error('通知の既読化に失敗:', err)
    }
  }

  useEffect(() => {
    fetchNotifications()
    
    // 30秒ごとに自動更新
    const interval = setInterval(fetchNotifications, 30 * 1000)
    return () => clearInterval(interval)
  }, [readNotifications]) // readNotificationsが変更されたら再取得

  // ドロップダウンの外側クリックで閉じる
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success': return '✅'
      case 'warning': return '⚠️'
      case 'danger': return '🚨'
      case 'info': return 'ℹ️'
      default: return '📢'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 dark:text-red-400'
      case 'medium': return 'text-yellow-600 dark:text-yellow-400'
      case 'low': return 'text-blue-600 dark:text-blue-400'
      default: return 'text-slate-600 dark:text-slate-400'
    }
  }

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    const minutes = Math.floor(diff / (1000 * 60))
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (minutes < 60) return `${minutes}分前`
    if (hours < 24) return `${hours}時間前`
    return `${days}日前`
  }

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead(notification.id)
    }
    setShowDropdown(false)
    // お知らせ一覧ページに遷移（仮のパス）
    router.push('/tool/notifications')
  }

  // 全ての通知を既読にする
  const markAllAsRead = async () => {
    if (!notificationData || notificationData.unreadCount === 0) return
    
    try {
      // 未読の通知IDを取得
      const unreadNotifications = notificationData.notifications.filter(n => !n.read)
      const unreadIds = unreadNotifications.map(n => n.id)
      
      // ローカルストレージに全ての未読IDを追加
      const newReadNotifications = new Set(readNotifications)
      unreadIds.forEach(id => newReadNotifications.add(id))
      setReadNotifications(newReadNotifications)
      saveReadNotifications(newReadNotifications)
      
      // UI状態を即座に更新
      setNotificationData(prev => {
        if (!prev) return prev
        return {
          ...prev,
          notifications: prev.notifications.map(n => ({ ...n, read: true })),
          unreadCount: 0,
          priorityCounts: { high: 0, medium: 0, low: 0 }
        }
      })
      
      // 各通知を既読にする（並列処理、バックグラウンド）
      Promise.all(
        unreadNotifications.map(async (notification) => {
          try {
            const user = await import('firebase/auth').then(auth => auth.getAuth())
            const token = await user.currentUser?.getIdToken()
            
            if (token) {
              await fetch('/api/tool/notifications', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ notificationId: notification.id, markAsRead: true })
              })
            }
          } catch (err) {
            console.error(`通知 ${notification.id} の既読化に失敗:`, err)
          }
        })
      )
    } catch (err) {
      console.error('全ての通知の既読化に失敗:', err)
    }
  }

  const handleViewAll = () => {
    setShowDropdown(false)
    router.push('/tool/notifications')
  }

  if (isLoading) {
    return (
      <div className="relative">
        <button className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors">
          <div className="w-6 h-6 bg-slate-200 dark:bg-slate-600 rounded animate-pulse"></div>
        </button>
      </div>
    )
  }

  if (error) {
    return (
      <div className="relative">
        <button className="p-2 text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/10 transition-all duration-200 rounded-lg">
          <div className="relative w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-lg">
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
            </svg>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full"></div>
          </div>
        </button>
      </div>
    )
  }

  const unreadCount = notificationData?.unreadCount || 0
  const hasHighPriority = (notificationData?.priorityCounts?.high || 0) > 0

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className={`relative p-2 rounded-lg transition-all duration-200 ${
          showDropdown 
            ? 'bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400' 
            : 'text-slate-500 dark:text-slate-400 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-900/10'
        }`}
      >
        <div className="relative w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-lg">
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
          </svg>
        </div>
        
        {/* 通知アイコンの装飾 */}
        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-orange-500/10 to-red-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
        
        {/* 未読通知バッジ */}
        {unreadCount > 0 && (
          <span className={`absolute -top-1 -right-1 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shadow-lg ${
            hasHighPriority 
              ? 'bg-gradient-to-r from-red-500 to-red-600 text-white ring-2 ring-red-200 dark:ring-red-800' 
              : 'bg-gradient-to-r from-orange-500 to-orange-600 text-white ring-2 ring-orange-200 dark:ring-orange-800'
          }`}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
        
      </button>

      {/* 通知ドロップダウン */}
      {showDropdown && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-orange-200 dark:border-orange-700 z-50">
          {/* ヘッダー */}
          <div className="px-4 py-4 border-b border-orange-200 dark:border-orange-700 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-t-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
                </svg>
                <h3 className="text-lg font-semibold text-orange-800 dark:text-orange-200">
                  通知
                </h3>
              </div>
              <div className="flex items-center space-x-2">
                {unreadCount > 0 && (
                  <>
                    <button
                      onClick={markAllAsRead}
                      className="px-2 py-1 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-100 dark:hover:bg-orange-800/30 rounded transition-colors"
                      title="すべて既読にする"
                    >
                      すべて既読
                    </button>
                    <span className="px-3 py-1 bg-orange-500 text-white text-xs font-medium rounded-full shadow-sm">
                      {unreadCount}件
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 通知リスト */}
          <div className="max-h-96 overflow-y-auto">
            {notificationData?.notifications.slice(0, 5).map((notification) => (
              <div
                key={notification.id}
                onClick={() => handleNotificationClick(notification)}
                className={`px-4 py-3 border-b border-slate-100 dark:border-slate-700 cursor-pointer hover:bg-orange-50 dark:hover:bg-orange-900/20 transition-colors ${
                  !notification.read ? 'bg-orange-50 dark:bg-orange-900/20 border-l-4 border-l-orange-500' : ''
                }`}
              >
                <div className="flex items-start space-x-3">
                  <div className="text-lg">{getNotificationIcon(notification.type)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className={`text-sm font-semibold truncate ${
                        !notification.read ? 'text-slate-900 dark:text-slate-100' : 'text-slate-700 dark:text-slate-300'
                      }`}>
                        {notification.title}
                      </h4>
                      <span className={`text-xs font-medium ${getPriorityColor(notification.priority)}`}>
                        {notification.priority === 'high' ? '高' : notification.priority === 'medium' ? '中' : '低'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-1">
                      {notification.message}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {formatTimestamp(notification.timestamp)}
                      </span>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* フッター */}
          <div className="px-4 py-3 border-t border-orange-200 dark:border-orange-700 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-b-xl">
            <button
              onClick={handleViewAll}
              className="w-full text-center text-sm text-orange-600 hover:text-orange-700 font-medium transition-colors py-1 px-3 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-800/30"
            >
              すべての通知を見る →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
