'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Laugh } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import ToolLayout from '../../components/ToolLayout'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  metadata?: {
    searchQuery?: string
    relevantContexts?: number
    processingTime?: number
    ragStats?: any
  }
}

interface UserStats {
  totalStrategies: number
  activeStrategies: number
  averageSuccessRate: number
  totalFollowerGain: number
  highPerformanceStrategies: number
  recentStrategies: number
  topCategories: string[]
  performanceTrend: 'improving' | 'stable' | 'declining'
}

export default function InstagramAiChatPage() {
  const { user } = useAuth()
  
  // チャット状態
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [userStats, setUserStats] = useState<UserStats | null>(null)
  
  // UI状態
  const [analysisType, setAnalysisType] = useState<'general' | 'performance' | 'trends' | 'recommendations'>('general')
  const [showStats, setShowStats] = useState(false)
  const [showTips, setShowTips] = useState(true)
  const [chatTips, setChatTips] = useState<string[]>([])
  
  // Ref
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // 初期化
  useEffect(() => {
    if (user) {
      initializeChat()
    }
  }, [user])

  // メッセージリストの自動スクロール
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // 初期化処理
  const initializeChat = async () => {
    try {
      const idToken = await user!.getIdToken()
      const response = await fetch('/api/tool/instagram/ai-chat', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setChatTips(data.chatTips || [])
      }

      // 初期メッセージを追加
      const welcomeMessage: ChatMessage = {
        id: 'welcome',
        role: 'assistant',
        content: `こんにちは！🤖 あなた専用のInstagram戦略アドバイザーです。

過去の戦略データを分析して、パーソナライズされたアドバイスを提供します。

戦略の成果、改善点、次のアクション、トレンド分析など、何でもお気軽にお聞きください！✨`,
        timestamp: new Date()
      }

      setMessages([welcomeMessage])
    } catch (error) {
      console.error('チャット初期化エラー:', error)
      setError('チャットの初期化に失敗しました')
    }
  }

  // メッセージ送信
  const sendMessage = async () => {
    if (!user || !inputMessage.trim() || isLoading) return

    const startTime = Date.now()
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputMessage('')
    setIsLoading(true)
    setError('')

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/ai-chat', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: userMessage.content,
          conversationHistory: messages.slice(-10), // 最新10件の履歴を送信
          analysisType
        })
      })

      if (!response.ok) {
        throw new Error('AIチャットの送信に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setMessages(prev => [...prev, data.message])
        
        // 統計情報を更新
        if (data.userStats) {
          setUserStats(data.userStats)
        }
      } else {
        // フォールバック応答がある場合はそれを使用
        if (data.fallbackResponse) {
          const fallbackMessage: ChatMessage = {
            id: `fallback-${Date.now()}`,
            role: 'assistant',
            content: data.fallbackResponse,
            timestamp: new Date(),
            metadata: {
              processingTime: Date.now() - startTime,
              relevantContexts: 0
            }
          }
          setMessages(prev => [...prev, fallbackMessage])
          
          // エラーメッセージは表示するが、チャットは継続可能
          setError(data.error || 'AI機能に問題がありますが、基本的な応答は可能です')
        } else {
          throw new Error(data.error || 'AIチャットに失敗しました')
        }
      }
    } catch (error) {
      console.error('メッセージ送信エラー:', error)
      setError(error instanceof Error ? error.message : 'メッセージの送信に失敗しました')
      
      // エラーメッセージを追加
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: '申し訳ございません。一時的にサービスが利用できません。しばらくしてからもう一度お試しください。🙏',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  // チャットTipをクリック
  const handleTipClick = (tip: string) => {
    setInputMessage(tip)
    inputRef.current?.focus()
  }

  // スクロール
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Enterキーでの送信
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // 認証チェック
  if (!user) {
    return (
      <ToolLayout title="Instagram AIチャット">
        <div className="text-center py-12">
          <p className="text-slate-600 dark:text-slate-400">ログインが必要です</p>
        </div>
      </ToolLayout>
    )
  }

  return (
    <ToolLayout title="Instagram AIチャット">
      <div className="space-y-8">
        {/* ヘッダーセクション */}
        <div className="bg-gradient-to-r from-violet-500 via-purple-500 to-fuchsia-500 rounded-2xl p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">AIチャット</h1>
              <p className="text-white/90 text-lg">あなた専用のInstagram戦略アドバイザーと対話</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">🤖</div>
              <div className="text-white/80">AI</div>
            </div>
          </div>
        </div>

        <div className="max-w-5xl mx-auto h-[calc(100vh-200px)] flex flex-col">
          {/* コントロールパネル */}
          <div className="mb-6 flex items-center justify-between">
          
          <div className="flex items-center space-x-3">
            {/* 分析タイプ選択 */}
            <select
              value={analysisType}
              onChange={(e) => setAnalysisType(e.target.value as any)}
              className="px-3 py-1.5 border border-orange-300 dark:border-orange-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            >
              <option value="general">総合分析</option>
              <option value="performance">パフォーマンス分析</option>
              <option value="trends">トレンド分析</option>
              <option value="recommendations">改善提案</option>
            </select>
            
            {/* 統計表示トグル */}
            <button
              onClick={() => setShowStats(!showStats)}
              className="flex items-center space-x-1 px-3 py-1.5 bg-orange-100 hover:bg-orange-200 dark:bg-orange-900 dark:hover:bg-orange-800 text-orange-700 dark:text-orange-300 rounded-lg transition-colors text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>統計</span>
            </button>
          </div>
        </div>

        {/* 統計パネル */}
        {showStats && userStats && (
          <div className="mb-3 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800">
            <h3 className="font-semibold text-orange-900 dark:text-orange-100 mb-3">
              <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2zM9 7a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V7zM15 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              あなたの戦略実績
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="font-bold text-[#ff8a15] text-lg">{userStats.totalStrategies}</div>
                <div className="text-slate-600 dark:text-slate-400">総戦略数</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-orange-600 text-lg">{userStats.averageSuccessRate}%</div>
                <div className="text-slate-600 dark:text-slate-400">平均成功率</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-orange-500 text-lg">{userStats.highPerformanceStrategies}</div>
                <div className="text-slate-600 dark:text-slate-400">高成功戦略</div>
              </div>
              <div className="text-center">
                <div className={`font-bold text-lg ${
                  userStats.performanceTrend === 'improving' ? 'text-orange-600' :
                  userStats.performanceTrend === 'declining' ? 'text-red-600' : 'text-slate-600'
                }`}>
                  {userStats.performanceTrend === 'improving' ? 
                    <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 17l9.2-9.2M17 17V7H7" />
                    </svg> :
                   userStats.performanceTrend === 'declining' ? 
                    <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 7l-9.2 9.2M7 7v10h10" />
                    </svg> : 
                    <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2zM9 7a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V7zM15 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>}
                </div>
                <div className="text-slate-600 dark:text-slate-400">トレンド</div>
              </div>
            </div>
          </div>
        )}

        {/* チャットエリア */}
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
          {/* チャットヘッダー */}
          <div className="bg-gradient-to-r from-orange-500 to-red-500 p-4 text-white">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <Laugh className="text-white w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold">Instagram AI アドバイザー</h3>
                <p className="text-sm opacity-90">あなた専用の戦略パートナー</p>
              </div>
              <div className="ml-auto flex items-center space-x-1">
                <div className="w-2 h-2 bg-orange-300 rounded-full animate-pulse"></div>
                <span className="text-sm">オンライン</span>
              </div>
            </div>
          </div>

          {/* メッセージリスト */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50 dark:bg-slate-800">
            {messages.map((message, index) => (
              <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                {/* AIアバター */}
                {message.role === 'assistant' && (
                  <div className="flex-shrink-0 mr-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center shadow-md">
                      <Laugh className="text-white w-4 h-4" />
                    </div>
                  </div>
                )}
                
                <div className={`max-w-[80%] ${message.role === 'user' ? 'order-1' : ''}`}>
                  {/* メッセージバブル */}
                  <div
                    className={`relative px-4 py-3 rounded-2xl shadow-md transition-all duration-200 ${
                      message.role === 'user'
                        ? 'bg-[#ff8a15] text-white ml-auto'
                        : 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-600'
                    }`}
                  >
                    <div className="whitespace-pre-wrap leading-relaxed text-sm">
                      {message.content}
                    </div>
                    
                    {/* メタデータ */}
                    <div className="flex items-center justify-between mt-2 text-xs opacity-60">
                      <span>
                        {new Date(message.timestamp).toLocaleTimeString('ja-JP', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      {message.metadata && (
                        <div className="flex items-center space-x-2">
                          {message.metadata.relevantContexts && message.metadata.relevantContexts > 0 && (
                            <span className="text-xs opacity-80" title={`${message.metadata.relevantContexts}件の関連戦略を参照`}>
                              🧠{message.metadata.relevantContexts}
                            </span>
                          )}
                          {message.metadata.processingTime && (
                            <span className="text-xs opacity-80" title={`処理時間: ${message.metadata.processingTime}ms`}>
                              ⚡{Math.round(message.metadata.processingTime / 100) / 10}s
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                
                {/* ユーザーアバター */}
                {message.role === 'user' && (
                  <div className="flex-shrink-0 ml-3">
                    <div className="w-8 h-8 bg-[#ff8a15] rounded-full flex items-center justify-center shadow-md">
                      <span className="text-white text-sm">👤</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {/* ローディング表示 */}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex-shrink-0 mr-3">
                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-md">
                    <span className="text-white text-sm">🤖</span>
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-700 px-4 py-3 rounded-2xl shadow-md border border-slate-200 dark:border-slate-600">
                  <div className="flex items-center space-x-2">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <span className="text-slate-600 dark:text-slate-400 text-sm">分析中...</span>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* チャットTips */}
          {messages.length <= 1 && chatTips.length > 0 && (
            <div className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 border-t border-orange-200 dark:border-orange-600">
              {/* Tips ヘッダー */}
              <div className="px-4 py-3 flex items-center justify-between">
                <p className="text-sm font-medium text-orange-700 dark:text-orange-300 flex items-center">
                  <span className="mr-2">💡</span>
                  こんな質問をしてみてください
                </p>
                <button
                  onClick={() => setShowTips(!showTips)}
                  className="p-1 hover:bg-orange-100/50 dark:hover:bg-orange-800/50 rounded transition-colors"
                  title={showTips ? '質問例を閉じる' : '質問例を開く'}
                >
                  <svg 
                    className={`w-4 h-4 text-orange-600 dark:text-orange-400 transition-transform duration-200 ${showTips ? 'rotate-180' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
              </div>
              
              {/* Tips コンテンツ */}
              {showTips && (
                <div className="px-4 pb-4">
                  <div className="flex flex-wrap gap-2">
                    {chatTips.slice(0, 4).map((tip, index) => (
                      <button
                        key={index}
                        onClick={() => handleTipClick(tip.replace(/「|」/g, '').split(' - ')[0])}
                        className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-orange-50 dark:hover:bg-orange-900/30 text-orange-700 dark:text-orange-300 text-sm rounded-lg border border-orange-200 dark:border-orange-600 transition-all duration-200 hover:shadow-sm hover:scale-105"
                      >
                        {tip.replace(/「|」/g, '').split(' - ')[0]}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 入力エリア */}
          <div className="p-4 border-t border-orange-200 dark:border-orange-600 bg-white dark:bg-slate-800">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="✨ 戦略について質問してみてください..."
                  rows={2}
                  className="w-full px-4 py-3 pr-12 border-2 border-orange-300 dark:border-orange-600 rounded-2xl focus:ring-2 focus:ring-orange-200 focus:border-orange-500 resize-none bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 transition-all duration-200 shadow-sm"
                  disabled={isLoading}
                />
                <div className="absolute bottom-2 right-3 text-xs text-orange-400">
                  {inputMessage.length}/500
                </div>
              </div>
              <button
                onClick={sendMessage}
                disabled={!inputMessage.trim() || isLoading}
                className="px-6 py-3 bg-gradient-to-r from-[#ff8a15] to-[#ff6b35] hover:from-orange-600 hover:to-red-500 disabled:from-slate-300 disabled:to-slate-400 disabled:cursor-not-allowed text-white rounded-2xl transition-all duration-200 flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
              >
                {isLoading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span>分析中</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                    <span>送信</span>
                  </>
                )}
              </button>
            </div>
            
            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-center space-x-2">
                  <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-red-700 dark:text-red-300 text-sm">{error}</span>
                </div>
              </div>
            )}
            
            <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center space-x-1">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                <span>Shift + Enterで改行、Enterで送信</span>
              </span>
              <span className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                <span>AI準備完了</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </ToolLayout>
  )
}
