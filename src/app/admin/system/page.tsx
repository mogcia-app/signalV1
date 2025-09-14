'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'

interface SystemStatus {
  isOnline: boolean
  maintenanceMode: boolean
  maintenanceMessage: string
  estimatedEndTime: string
  activeUsers: number
  lastBackup: string
  databaseSize: string
  memoryUsage: string
  cpuUsage: string
}

interface DormantUser {
  id: string
  name: string
  email: string
  lastLogin: string
  daysSinceLogin: number
}

export default function SystemPage() {
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    isOnline: true,
    maintenanceMode: false,
    maintenanceMessage: '',
    estimatedEndTime: '',
    activeUsers: 0,
    lastBackup: '',
    databaseSize: '0 MB',
    memoryUsage: '0%',
    cpuUsage: '0%'
  })
  const [dormantUsers, setDormantUsers] = useState<DormantUser[]>([])
  const [loading, setLoading] = useState(true)
  const [executingJob, setExecutingJob] = useState<string | null>(null)
  const [maintenanceMessage, setMaintenanceMessage] = useState('')
  const [estimatedEndTime, setEstimatedEndTime] = useState('')
  const [jobTarget, setJobTarget] = useState<'admin' | 'tool' | 'both'>('admin')

  useEffect(() => {
    fetchSystemStatus()
    fetchDormantUsers()
    
    // 30秒ごとにシステム状態を更新
    const interval = setInterval(() => {
      fetchSystemStatus()
    }, 30000)
    
    return () => clearInterval(interval)
  }, [])

  // システム状態が読み込まれたら、メンテナンス設定を初期化
  useEffect(() => {
    if (!loading) {
      setMaintenanceMessage(systemStatus.maintenanceMessage || '')
      setEstimatedEndTime(systemStatus.estimatedEndTime || '')
    }
  }, [loading, systemStatus.maintenanceMessage, systemStatus.estimatedEndTime])

  const fetchSystemStatus = async () => {
    try {
      // 実際のシステム状態を取得するAPIを呼び出し
      const response = await fetch('/api/admin/system/status')
      if (response.ok) {
        const data = await response.json()
        setSystemStatus({
          ...data,
          maintenanceMessage: data.maintenanceMessage || '',
          estimatedEndTime: data.estimatedEndTime || ''
        })
      }
    } catch (error) {
      console.error('Error fetching system status:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchDormantUsers = async () => {
    try {
      const response = await fetch('/api/admin/system/dormant-users')
      if (response.ok) {
        const data = await response.json()
        setDormantUsers(data.users || [])
      }
    } catch (error) {
      console.error('Error fetching dormant users:', error)
    }
  }

  const toggleMaintenanceMode = async () => {
    try {
      const response = await fetch('/api/admin/system/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          enabled: !systemStatus.maintenanceMode,
          message: maintenanceMessage || 'システムメンテナンス中です。しばらくお待ちください。',
          estimatedEndTime: estimatedEndTime || null
        })
      })

      if (response.ok) {
        setSystemStatus(prev => ({
          ...prev,
          maintenanceMode: !prev.maintenanceMode,
          maintenanceMessage: maintenanceMessage || 'システムメンテナンス中です。しばらくお待ちください。',
          estimatedEndTime: estimatedEndTime || ''
        }))
        
        // フォームの状態も更新
        setMaintenanceMessage(maintenanceMessage || 'システムメンテナンス中です。しばらくお待ちください。')
        setEstimatedEndTime(estimatedEndTime || '')
      }
    } catch (error) {
      console.error('Error toggling maintenance mode:', error)
    }
  }

  const executeJob = async (jobType: string) => {
    // 実行前の確認
    const jobDescriptions = {
      'データベースバックアップ': '全データのバックアップを作成します。重要な変更前のみ実行してください。',
      'ログクリーンアップ': '古いログファイルを削除してディスク容量を確保します。',
      'キャッシュクリア': 'メモリとブラウザキャッシュをクリアしてパフォーマンスを改善します。',
      '統計データ更新': 'ダッシュボードの統計データを再計算します。'
    }
    
    const confirmMessage = `${jobType}を${getTargetDisplayName(jobTarget)}で実行しますか？\n\n${jobDescriptions[jobType as keyof typeof jobDescriptions]}\n\n実行対象: ${getTargetDisplayName(jobTarget)}`
    
    if (!confirm(confirmMessage)) {
      return
    }
    
    setExecutingJob(jobType)
    try {
      const response = await fetch('/api/admin/system/jobs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          jobType,
          target: jobTarget
        })
      })

      if (response.ok) {
        const result = await response.json()
        alert(`✅ ${jobType}を${getTargetDisplayName(jobTarget)}で実行しました\n\n実行結果:\n${JSON.stringify(result, null, 2)}`)
        console.log('ジョブ実行結果:', result)
        fetchSystemStatus() // 状態を更新
      } else {
        const error = await response.json()
        alert(`❌ ${jobType}の実行に失敗しました\n\nエラー: ${error.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error(`Error executing ${jobType}:`, error)
      alert(`❌ ${jobType}の実行中にエラーが発生しました\n\n${error}`)
    } finally {
      setExecutingJob(null)
    }
  }

  const getTargetDisplayName = (target: string) => {
    switch (target) {
      case 'admin': return 'Admin側'
      case 'tool': return 'Tool側'
      case 'both': return 'Admin・Tool両方'
      default: return target
    }
  }

  const formatDate = (dateString: string) => {
    if (!dateString) return '未実行'
    return new Date(dateString).toLocaleString('ja-JP')
  }

  const formatDays = (days: number) => {
    if (days === 0) return '今日'
    if (days === 1) return '1日前'
    return `${days}日前`
  }
  return (
    <AdminLayout title="システム管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">システム管理</h1>
            <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
              システムの設定と管理ができます
            </p>
          </div>
        </div>
      </div>

      {/* システム状態 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">システム状態</p>
              <div className="flex items-center mt-2">
                <div className={`h-3 w-3 rounded-full mr-2 ${systemStatus.isOnline ? 'bg-green-500' : 'bg-red-500'}`}></div>
                <span className={`text-xl font-bold ${systemStatus.isOnline ? 'text-green-600' : 'text-red-600'}`}>
                  {systemStatus.isOnline ? '正常' : '異常'}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {systemStatus.isOnline ? 'すべてのサービスが正常に動作しています' : 'システムに問題が発生しています'}
              </p>
            </div>
            <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${systemStatus.isOnline ? 'bg-gradient-to-br from-green-500 to-green-600' : 'bg-gradient-to-br from-red-500 to-red-600'}`}>
              {systemStatus.isOnline ? (
                <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ) : (
                <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">メンテナンスモード</p>
              <div className="flex items-center mt-2">
                <div className={`h-3 w-3 rounded-full mr-2 ${systemStatus.maintenanceMode ? 'bg-red-500' : 'bg-green-500'}`}></div>
                <span className={`text-xl font-bold ${systemStatus.maintenanceMode ? 'text-red-600' : 'text-green-600'}`}>
                  {systemStatus.maintenanceMode ? '有効' : '無効'}
                </span>
              </div>
            </div>
            <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${systemStatus.maintenanceMode ? 'bg-gradient-to-br from-red-500 to-red-600' : 'bg-gradient-to-br from-green-500 to-green-600'}`}>
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">アクティブユーザー</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{systemStatus.activeUsers}</p>
              <p className="text-sm text-gray-500 mt-1">現在オンライン</p>
            </div>
            <div className="h-12 w-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">最終バックアップ</p>
              <p className="text-sm text-gray-900 mt-2">{formatDate(systemStatus.lastBackup)}</p>
              <p className="text-xs text-gray-500 mt-1">データベース</p>
            </div>
            <div className="h-12 w-12 bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl flex items-center justify-center">
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* システムリソース */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">データベースサイズ</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{systemStatus.databaseSize}</p>
            </div>
            <div className="h-12 w-12 bg-gradient-to-br from-red-600 to-red-700 rounded-xl flex items-center justify-center">
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">メモリ使用率</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{systemStatus.memoryUsage}</p>
            </div>
            <div className="h-12 w-12 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">CPU使用率</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{systemStatus.cpuUsage}</p>
            </div>
            <div className="h-12 w-12 bg-gradient-to-br from-rose-500 to-rose-600 rounded-xl flex items-center justify-center">
              <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* メンテナンス設定 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">メンテナンス設定</h3>
        
        <div className="space-y-6">
          {/* メンテナンスモード切り替え */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">メンテナンスモードを有効にする</p>
              <p className="text-xs text-gray-500 mt-1">システム全体を一時的に停止します</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                className="sr-only peer" 
                checked={systemStatus.maintenanceMode}
                onChange={toggleMaintenanceMode}
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-red-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
            </label>
          </div>

          {/* メンテナンスメッセージ */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              メンテナンスメッセージ
            </label>
            <textarea
              value={maintenanceMessage || ''}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
              placeholder="システムメンテナンス中です。しばらくお待ちください。"
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
              rows={3}
            />
            <p className="text-xs text-gray-500 mt-1">
              ユーザーに表示されるメッセージを入力してください
            </p>
          </div>

          {/* 予定終了時刻 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              予定終了時刻（任意）
            </label>
            <input
              type="datetime-local"
              value={estimatedEndTime || ''}
              onChange={(e) => setEstimatedEndTime(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-red-500 focus:border-red-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              メンテナンスの予定終了時刻を設定できます
            </p>
          </div>

          {/* 現在の設定表示 */}
          {systemStatus.maintenanceMode && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-yellow-800 mb-2">現在のメンテナンス設定</h4>
              <p className="text-sm text-yellow-700 mb-1">
                <strong>メッセージ:</strong> {systemStatus.maintenanceMessage}
              </p>
              {systemStatus.estimatedEndTime && (
                <p className="text-sm text-yellow-700">
                  <strong>予定終了時刻:</strong> {new Date(systemStatus.estimatedEndTime).toLocaleString('ja-JP')}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 休眠ユーザー一覧 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">休眠ユーザー一覧</h3>
          <p className="text-sm text-gray-600 mt-1">30日以上ログインしていないユーザー</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ユーザー
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  最終ログイン
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  経過日数
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                    読み込み中...
                  </td>
                </tr>
              ) : dormantUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-gray-500">
                    休眠ユーザーはありません
                  </td>
                </tr>
              ) : (
                dormantUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-8 w-8 bg-gradient-to-r from-gray-400 to-gray-500 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-white">
                            {user.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{user.name}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(user.lastLogin)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        user.daysSinceLogin > 90 
                          ? 'bg-red-100 text-red-800' 
                          : user.daysSinceLogin > 60 
                          ? 'bg-yellow-100 text-yellow-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {formatDays(user.daysSinceLogin)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button className="text-red-600 hover:text-red-900 transition-colors duration-200">
                        詳細
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ジョブ実行 */}
      <div className="bg-gradient-to-br from-white via-red-50 to-rose-50 rounded-2xl shadow-xl border border-red-200/50 p-8 relative overflow-hidden">
        {/* 背景装飾 */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-red-400/10 to-rose-400/10 rounded-full blur-2xl"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-pink-400/10 to-red-400/10 rounded-full blur-xl"></div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-red-500 to-rose-600 rounded-xl shadow-lg">
                <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                </svg>
              </div>
              <div>
                <h3 className="text-xl font-bold bg-gradient-to-r from-gray-900 via-red-800 to-rose-800 bg-clip-text text-transparent">システムメンテナンス</h3>
                <p className="text-sm text-gray-600">統合ジョブ実行システム</p>
              </div>
            </div>
            
            {/* ターゲット選択 */}
            <div className="flex items-center space-x-3">
              <label className="text-sm font-semibold text-gray-700">実行対象:</label>
              <div className="relative">
                <select
                  value={jobTarget}
                  onChange={(e) => setJobTarget(e.target.value as 'admin' | 'tool' | 'both')}
                  className="appearance-none px-4 py-2.5 pr-8 bg-white/80 backdrop-blur-sm border border-gray-300/50 rounded-xl shadow-lg focus:outline-none focus:ring-2 focus:ring-red-500/50 focus:border-red-500 text-sm font-medium transition-all duration-300 hover:shadow-xl"
                >
                  <option value="admin">Admin側のみ</option>
                  <option value="tool">Tool側のみ</option>
                  <option value="both">Admin・Tool両方</option>
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                  <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
          
          {/* ステータス表示 */}
          <div className={`mb-6 p-4 rounded-xl border-2 transition-all duration-300 ${
            jobTarget === 'admin' 
              ? 'bg-gradient-to-r from-red-50 to-rose-50 border-red-200' 
              : jobTarget === 'tool'
              ? 'bg-gradient-to-r from-orange-50 to-red-50 border-orange-200'
              : 'bg-gradient-to-r from-pink-50 to-rose-50 border-pink-200'
          }`}>
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg ${
                jobTarget === 'admin' 
                  ? 'bg-red-100' 
                  : jobTarget === 'tool'
                  ? 'bg-orange-100'
                  : 'bg-pink-100'
              }`}>
                <svg className={`h-5 w-5 ${
                  jobTarget === 'admin' 
                    ? 'text-red-600' 
                    : jobTarget === 'tool'
                    ? 'text-orange-600'
                    : 'text-pink-600'
                }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className={`font-semibold ${
                  jobTarget === 'admin' 
                    ? 'text-red-800' 
                    : jobTarget === 'tool'
                    ? 'text-orange-800'
                    : 'text-pink-800'
                }`}>
                  現在の実行対象: {getTargetDisplayName(jobTarget)}
                </p>
                <p className={`text-sm ${
                  jobTarget === 'admin' 
                    ? 'text-red-600' 
                    : jobTarget === 'tool'
                    ? 'text-orange-600'
                    : 'text-pink-600'
                }`}>
                  {jobTarget === 'admin' && '管理者システムのメンテナンス作業を実行します'}
                  {jobTarget === 'tool' && 'ユーザーツールのメンテナンス作業を実行します'}
                  {jobTarget === 'both' && '管理者システムとユーザーツール両方のメンテナンス作業を実行します'}
                </p>
              </div>
            </div>
          </div>
          
          {/* 使用ガイド */}
          <div className="mb-8 p-6 bg-gradient-to-r from-red-50 to-rose-50 border-2 border-red-200 rounded-2xl">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-bold text-red-800 mb-2">システムメンテナンスガイド</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <h5 className="font-semibold text-red-700 mb-2">🔄 定期実行（推奨）</h5>
                    <ul className="space-y-1 text-red-600">
                      <li>• <strong>ログクリーンアップ</strong>: 週1回（毎週月曜日）</li>
                      <li>• <strong>キャッシュクリア</strong>: 月1回（月初）</li>
                      <li>• <strong>統計データ更新</strong>: 日1回（深夜自動実行）</li>
                    </ul>
                  </div>
                  <div>
                    <h5 className="font-semibold text-red-700 mb-2">⚠️ 緊急時・手動実行</h5>
                    <ul className="space-y-1 text-red-600">
                      <li>• <strong>データベースバックアップ</strong>: 重要な変更前</li>
                      <li>• <strong>キャッシュクリア</strong>: パフォーマンス問題時</li>
                      <li>• <strong>ログクリーンアップ</strong>: ディスク容量不足時</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <button 
            onClick={() => executeJob('データベースバックアップ')}
            disabled={executingJob === 'データベースバックアップ'}
            className="group relative bg-gradient-to-br from-red-500 via-red-600 to-rose-600 hover:from-red-600 hover:via-red-700 hover:to-rose-700 disabled:from-gray-400 disabled:via-gray-500 disabled:to-gray-600 text-white rounded-2xl shadow-xl hover:shadow-2xl disabled:shadow-md transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative px-6 py-4 flex items-center justify-center space-x-3">
              <div className="p-2 bg-white/20 rounded-xl">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
              </div>
              <div className="text-left">
                <div className="font-semibold text-sm">
                  {executingJob === 'データベースバックアップ' ? '実行中...' : 'データベースバックアップ'}
                </div>
                <div className="text-xs opacity-90">全データのバックアップ作成</div>
                <div className="text-xs opacity-75 mt-1">⚠️ 重要な変更前のみ実行</div>
              </div>
              {executingJob === 'データベースバックアップ' && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
            </div>
          </button>
          <button 
            onClick={() => executeJob('ログクリーンアップ')}
            disabled={executingJob === 'ログクリーンアップ'}
            className="group relative bg-gradient-to-br from-orange-500 via-orange-600 to-red-600 hover:from-orange-600 hover:via-orange-700 hover:to-red-700 disabled:from-gray-400 disabled:via-gray-500 disabled:to-gray-600 text-white rounded-2xl shadow-xl hover:shadow-2xl disabled:shadow-md transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative px-6 py-4 flex items-center justify-center space-x-3">
              <div className="p-2 bg-white/20 rounded-xl">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div className="text-left">
                <div className="font-semibold text-sm">
                  {executingJob === 'ログクリーンアップ' ? '実行中...' : 'ログクリーンアップ'}
                </div>
                <div className="text-xs opacity-90">古いログの自動削除</div>
                <div className="text-xs opacity-75 mt-1">🔄 週1回（月曜日推奨）</div>
              </div>
              {executingJob === 'ログクリーンアップ' && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
            </div>
          </button>
          
          <button 
            onClick={() => executeJob('キャッシュクリア')}
            disabled={executingJob === 'キャッシュクリア'}
            className="group relative bg-gradient-to-br from-pink-500 via-pink-600 to-rose-600 hover:from-pink-600 hover:via-pink-700 hover:to-rose-700 disabled:from-gray-400 disabled:via-gray-500 disabled:to-gray-600 text-white rounded-2xl shadow-xl hover:shadow-2xl disabled:shadow-md transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative px-6 py-4 flex items-center justify-center space-x-3">
              <div className="p-2 bg-white/20 rounded-xl">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <div className="text-left">
                <div className="font-semibold text-sm">
                  {executingJob === 'キャッシュクリア' ? '実行中...' : 'キャッシュクリア'}
                </div>
                <div className="text-xs opacity-90">メモリ・ブラウザキャッシュクリア</div>
                <div className="text-xs opacity-75 mt-1">🔄 月1回 or パフォーマンス問題時</div>
              </div>
              {executingJob === 'キャッシュクリア' && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
            </div>
          </button>
          
          <button 
            onClick={() => executeJob('統計データ更新')}
            disabled={executingJob === '統計データ更新'}
            className="group relative bg-gradient-to-br from-rose-500 via-rose-600 to-red-600 hover:from-rose-600 hover:via-rose-700 hover:to-red-700 disabled:from-gray-400 disabled:via-gray-500 disabled:to-gray-600 text-white rounded-2xl shadow-xl hover:shadow-2xl disabled:shadow-md transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative px-6 py-4 flex items-center justify-center space-x-3">
              <div className="p-2 bg-white/20 rounded-xl">
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <div className="text-left">
                <div className="font-semibold text-sm">
                  {executingJob === '統計データ更新' ? '実行中...' : '統計データ更新'}
                </div>
                <div className="text-xs opacity-90">ダッシュボード統計の再計算</div>
                <div className="text-xs opacity-75 mt-1">🔄 日1回（深夜自動実行）</div>
              </div>
              {executingJob === '統計データ更新' && (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              )}
            </div>
          </button>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
