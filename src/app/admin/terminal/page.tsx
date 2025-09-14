'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'

interface TerminalData {
  [key: string]: {
    command: string
    output: string
    success: boolean
    timestamp: string
  }
}

interface CommandResult {
  output: string
  success: boolean
}

export default function TerminalPage() {
  const { user, signIn } = useAuth()
  const [terminalData, setTerminalData] = useState<TerminalData>({})
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [customCommand, setCustomCommand] = useState('')
  const [commandResult, setCommandResult] = useState<CommandResult | null>(null)
  const [isExecuting, setIsExecuting] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true)
  const [authForm, setAuthForm] = useState({
    email: '',
    password: '',
    passphrase: ''
  })
  const [authError, setAuthError] = useState('')
  const [isAuthenticating, setIsAuthenticating] = useState(false)

  // システム情報を取得
  const fetchSystemInfo = async () => {
    try {
      setIsLoading(true)
      setError('')
      
      const idToken = await user?.getIdToken()
      const response = await fetch('/api/admin/system/terminal', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('システム情報の取得に失敗しました')
      }

      const result = await response.json()
      setTerminalData(result.data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  // カスタムコマンドを実行
  const executeCustomCommand = async () => {
    if (!customCommand.trim()) return

    try {
      setIsExecuting(true)
      setCommandResult(null)
      
      const idToken = await user?.getIdToken()
      const response = await fetch('/api/admin/system/terminal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          command: customCommand,
          type: 'custom'
        })
      })

      if (!response.ok) {
        throw new Error('コマンドの実行に失敗しました')
      }

      const result = await response.json()
      setCommandResult(result.data)
    } catch (err: any) {
      setCommandResult({
        output: `Error: ${err.message}`,
        success: false
      })
    } finally {
      setIsExecuting(false)
    }
  }

  // 自動リフレッシュ
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(fetchSystemInfo, 5000) // 5秒ごと
      return () => clearInterval(interval)
    }
  }, [autoRefresh])

  // 認証処理
  const handleAuthentication = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsAuthenticating(true)
    setAuthError('')

    try {
      // 合言葉チェック
      if (authForm.passphrase !== 'mogcia') {
        setAuthError('合言葉が正しくありません')
        return
      }

      // ログイン実行
      const success = await signIn(authForm.email, authForm.password)
      
      if (success) {
        setIsAuthenticated(true)
        fetchSystemInfo()
      } else {
        setAuthError('ログインに失敗しました')
      }
    } catch (err: any) {
      setAuthError(err.message || '認証エラーが発生しました')
    } finally {
      setIsAuthenticating(false)
    }
  }

  // 入力フィールドの変更処理
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setAuthForm(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // 初回読み込み
  useEffect(() => {
    setIsCheckingAuth(false)
  }, [])

  const formatOutput = (output: string) => {
    return output.split('\n').map((line, index) => (
      <div key={index} className="font-mono text-sm">
        {line}
      </div>
    ))
  }

  const getStatusColor = (success: boolean) => {
    return success ? 'text-green-600' : 'text-red-600'
  }

  const getStatusIcon = (success: boolean) => {
    return success ? '✓' : '✗'
  }

  // 認証画面
  if (isCheckingAuth) {
    return (
      <ProtectedRoute>
        <AdminLayout title="ターミナル監視">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-center min-h-96">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
                <p className="text-gray-600 dark:text-gray-300">読み込み中...</p>
              </div>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    )
  }

  if (!isAuthenticated) {
    return (
      <ProtectedRoute>
        <AdminLayout title="ターミナル監視">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-center min-h-96">
              <div className="w-full max-w-md">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-8">
                  <div className="text-center mb-8">
                    <div className="bg-red-100 dark:bg-red-900/20 rounded-full p-4 w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                      ターミナル監視アクセス
                    </h2>
                    <p className="text-gray-600 dark:text-gray-300">
                      システムの機密情報にアクセスするため、再認証が必要です
                    </p>
                  </div>

                  <form onSubmit={handleAuthentication} className="space-y-6">
                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        メールアドレス
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={authForm.email}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="admin@example.com"
                      />
                    </div>

                    <div>
                      <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        パスワード
                      </label>
                      <input
                        type="password"
                        id="password"
                        name="password"
                        value={authForm.password}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="パスワードを入力"
                      />
                    </div>

                    <div>
                      <label htmlFor="passphrase" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        合言葉 <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        id="passphrase"
                        name="passphrase"
                        value={authForm.passphrase}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                        placeholder="管理者合言葉を入力"
                      />
                    </div>

                    {authError && (
                      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                        <div className="flex">
                          <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div className="ml-3">
                            <p className="text-sm text-red-800 dark:text-red-200">{authError}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isAuthenticating}
                      className="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-medium py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isAuthenticating ? '認証中...' : 'アクセス認証'}
                    </button>
                  </form>

                  <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                    <div className="flex">
                      <div className="flex-shrink-0">
                        <svg className="h-5 w-5 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                          セキュリティ警告
                        </h3>
                        <div className="mt-2 text-sm text-yellow-700 dark:text-yellow-300">
                          <p>この機能はシステムの機密情報にアクセスするため、追加の認証が必要です。</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </AdminLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <AdminLayout title="ターミナル監視">
        <div className="max-w-7xl mx-auto">
          {/* ヘッダー */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">
                  ターミナル監視
                </h1>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  システムのリアルタイム情報とコマンド実行
                </p>
              </div>
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setAutoRefresh(!autoRefresh)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                    autoRefresh
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600'
                  }`}
                >
                  {autoRefresh ? '自動更新 ON' : '自動更新 OFF'}
                </button>
                <button
                  onClick={fetchSystemInfo}
                  disabled={isLoading}
                  className="px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? '更新中...' : '手動更新'}
                </button>
              </div>
            </div>
          </div>

          {/* 使い方ガイド */}
          <div className="mb-8 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-6 w-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-3">
                  📖 ターミナル監視の使い方
                </h3>
                <div className="space-y-3 text-sm text-blue-800 dark:text-blue-200">
                  <div>
                    <h4 className="font-semibold mb-1">🔄 自動更新機能</h4>
                    <p>「自動更新 ON」ボタンで5秒間隔でシステム情報を自動取得できます。リアルタイム監視に便利です。</p>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">📊 システム情報表示</h4>
                    <p>以下の情報が自動的に表示されます：</p>
                    <ul className="ml-4 mt-1 space-y-1">
                      <li>• <strong>稼働時間</strong>: システムの起動時間</li>
                      <li>• <strong>メモリ</strong>: メモリ使用量と空き容量</li>
                      <li>• <strong>ディスク</strong>: ディスク使用量と空き容量</li>
                      <li>• <strong>プロセス</strong>: CPU使用率の高いプロセス上位10件</li>
                      <li>• <strong>ネットワーク</strong>: アクティブなネットワーク接続</li>
                      <li>• <strong>負荷</strong>: システムの負荷状況</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold mb-1">💻 カスタムコマンド実行</h4>
                    <p>入力欄にコマンドを入力して「実行」ボタンを押すと、安全にコマンドを実行できます。</p>
                    <p className="mt-1 text-xs text-blue-600 dark:text-blue-300">
                      ※ セキュリティのため、許可されたコマンドのみ実行可能です
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* エラー表示 */}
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

          {/* カスタムコマンド実行 */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 mb-8">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              カスタムコマンド実行
            </h2>
            <div className="flex space-x-3">
              <input
                type="text"
                value={customCommand}
                onChange={(e) => setCustomCommand(e.target.value)}
                placeholder="コマンドを入力 (例: ps aux, df -h, free -m)"
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                onKeyPress={(e) => e.key === 'Enter' && executeCustomCommand()}
              />
              <button
                onClick={executeCustomCommand}
                disabled={isExecuting || !customCommand.trim()}
                className="px-6 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExecuting ? '実行中...' : '実行'}
              </button>
            </div>
            
            {/* コマンド実行結果 */}
            {commandResult && (
              <div className="mt-4 bg-gray-900 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-medium text-gray-300">実行結果</h3>
                  <span className={`text-sm font-medium ${getStatusColor(commandResult.success)}`}>
                    {getStatusIcon(commandResult.success)} {commandResult.success ? '成功' : '失敗'}
                  </span>
                </div>
                <div className="text-green-400 font-mono text-sm whitespace-pre-wrap overflow-x-auto">
                  {commandResult.output}
                </div>
              </div>
            )}
          </div>

          {/* システム情報表示 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {Object.entries(terminalData).map(([key, data]) => (
              <div key={key} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white capitalize">
                      {key === 'processes' ? 'プロセス' :
                       key === 'memory' ? 'メモリ' :
                       key === 'disk' ? 'ディスク' :
                       key === 'network' ? 'ネットワーク' :
                       key === 'uptime' ? '稼働時間' :
                       key === 'load' ? '負荷' : key}
                    </h3>
                    <div className="flex items-center space-x-2">
                      <span className={`text-sm font-medium ${getStatusColor(data.success)}`}>
                        {getStatusIcon(data.success)}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {new Date(data.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    コマンド: <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-xs">{data.command}</code>
                  </p>
                </div>
                <div className="p-6">
                  <div className="bg-gray-900 rounded-lg p-4 max-h-64 overflow-y-auto">
                    <div className="text-green-400 font-mono text-sm">
                      {formatOutput(data.output)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* よく使うコマンド例 */}
          <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              💡 よく使うコマンド例
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">システム監視</h3>
                <div className="space-y-2">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <code className="text-sm font-mono text-gray-800 dark:text-gray-200">ps aux --sort=-%cpu | head -10</code>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">CPU使用率の高いプロセス上位10件</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <code className="text-sm font-mono text-gray-800 dark:text-gray-200">free -h</code>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">メモリ使用量を人間が読みやすい形式で表示</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <code className="text-sm font-mono text-gray-800 dark:text-gray-200">df -h</code>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">ディスク使用量を人間が読みやすい形式で表示</p>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-3">ネットワーク監視</h3>
                <div className="space-y-2">
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <code className="text-sm font-mono text-gray-800 dark:text-gray-200">netstat -tuln</code>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">リスニングポート一覧</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <code className="text-sm font-mono text-gray-800 dark:text-gray-200">ss -tuln</code>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">ネットワーク接続状況（netstatの代替）</p>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                    <code className="text-sm font-mono text-gray-800 dark:text-gray-200">uptime</code>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">システムの稼働時間と負荷</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 許可されたコマンド一覧 */}
          <div className="mt-8 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              許可されたコマンド一覧
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                'ps', 'top', 'htop', 'df', 'free', 'uptime', 'who', 'w',
                'netstat', 'ss', 'lsof', 'iostat', 'vmstat', 'sar'
              ].map((cmd) => (
                <div key={cmd} className="bg-gray-100 dark:bg-gray-700 rounded-lg p-3 text-center">
                  <code className="text-sm font-mono text-gray-800 dark:text-gray-200">{cmd}</code>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">
              セキュリティのため、上記のコマンドのみ実行可能です。
            </p>
          </div>
        </div>
      </AdminLayout>
    </ProtectedRoute>
  )
}
