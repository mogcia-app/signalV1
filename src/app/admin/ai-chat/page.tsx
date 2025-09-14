'use client'

import React, { useState, useEffect, useRef } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAuth } from '@/contexts/AuthContext'

interface ChatMessage {
  id: string
  content: string
  senderId: string
  senderName: string
  timestamp: string
  type: string
  isEdited: boolean
}

export default function AIChatPage() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // AIテンプレート
  const aiTemplates = [
    {
      id: 'how_to_add_user',
      title: 'ユーザーを追加する方法',
      content: '新しいユーザーをシステムに追加する方法を教えてください。利用者管理での操作手順を詳しく説明してください。'
    },
    {
      id: 'how_to_create_team',
      title: 'チームを作成する方法',
      content: '新しいチームを作成して、メンバーを追加する方法を教えてください。利用者管理での操作手順を詳しく説明してください。'
    },
    {
      id: 'how_to_create_guide',
      title: 'ガイドを作成する方法',
      content: '使い方ガイドを作成して公開する方法を教えてください。ガイド管理での操作手順を詳しく説明してください。'
    },
    {
      id: 'how_to_use_dashboard',
      title: 'ダッシュボードの使い方',
      content: 'ダッシュボードで何ができるか、どのように使うかを教えてください。各統計データの見方も説明してください。'
    },
    {
      id: 'how_to_manage_sales',
      title: '営業管理の使い方',
      content: '営業管理機能の使い方を教えてください。リード管理、売上レポートの確認方法を詳しく説明してください。'
    },
    {
      id: 'how_to_use_pdca',
      title: 'PDCA管理の使い方',
      content: 'PDCA管理機能の使い方を教えてください。計画、実行、評価、改善の各サイクルの操作方法を説明してください。'
    },
    {
      id: 'how_to_use_schedule',
      title: 'スケジュール管理の使い方',
      content: 'スケジュール管理機能の使い方を教えてください。イベントの作成、参加者の招待方法を詳しく説明してください。'
    },
    {
      id: 'how_to_use_ai_settings',
      title: 'AI設定の使い方',
      content: 'AI管理機能の使い方を教えてください。AIプロファイルの設定、システム全体のAI設定方法を説明してください。'
    },
    {
      id: 'how_to_check_logs',
      title: '監査ログの確認方法',
      content: '監査ログでシステムの操作履歴を確認する方法を教えてください。フィルタリングや検索の使い方も説明してください。'
    },
    {
      id: 'how_to_use_chat',
      title: 'チャット機能の使い方',
      content: '社内チャットとAIチャットの使い方を教えてください。チャットルームの作成、メッセージの送信方法を説明してください。'
    },
    {
      id: 'how_to_system_settings',
      title: 'システム設定の変更方法',
      content: 'システム管理で設定を変更する方法を教えてください。セキュリティ設定、通知設定の変更手順を説明してください。'
    },
    {
      id: 'common_errors',
      title: 'よくあるエラーの対処法',
      content: 'システムでよく発生するエラーとその対処法を教えてください。エラーメッセージの見方、解決手順を説明してください。'
    }
  ]

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('ja-JP', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || sending) return

    const userMessage = {
      id: `temp-${Date.now()}`,
      content: newMessage.trim(),
      senderId: user?.uid || 'dev-admin',
      senderName: user?.displayName || '管理者',
      timestamp: new Date().toISOString(),
      type: 'text',
      isEdited: false
    }

    setMessages(prev => [...prev, userMessage])
    setNewMessage('')
    setSending(true)

    try {
      // AIに質問を送信
      const response = await fetch('/api/admin/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          question: newMessage.trim()
        })
      })

      if (response.ok) {
        const aiResponse = await response.json()
        
        const aiMessage = {
          id: `ai-${Date.now()}`,
          content: aiResponse.answer,
          senderId: 'ai-assistant',
          senderName: 'AIアシスタント',
          timestamp: new Date().toISOString(),
          type: 'ai_response',
          isEdited: false
        }

        setMessages(prev => [...prev, aiMessage])
      } else {
        alert('AIからの回答を取得できませんでした')
      }
    } catch (error) {
      console.error('Error asking AI:', error)
      alert('AI機能でエラーが発生しました')
    } finally {
      setSending(false)
    }
  }

  const sendTemplate = (template: any) => {
    setNewMessage(template.content)
    setShowTemplates(false)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <AdminLayout title="AIチャット" hideAIFloatingButton={true}>
      <div className="max-w-4xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg h-[calc(100vh-200px)] flex flex-col">
          {/* ヘッダー */}
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-red-600 to-rose-600 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-white">AIアシスタント</h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">システムに関する質問にお答えします</p>
              </div>
            </div>
          </div>

          {/* メッセージエリア */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gradient-to-r from-red-100 to-rose-100 dark:from-red-900/30 dark:to-rose-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                </div>
                <p className="text-lg font-medium text-gray-900 dark:text-white">AIアシスタントに質問してみましょう</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">システムに関する質問や操作方法についてお答えします</p>
              </div>
            ) : (
              messages.map((message) => {
                const isOwnMessage = message.senderId === user?.uid || message.senderId === 'dev-admin'
                
                return (
                  <div
                    key={message.id}
                    className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} group`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-3 rounded-2xl shadow-sm ${
                        message.type === 'ai_response'
                          ? 'bg-gradient-to-r from-red-100 to-rose-100 dark:from-red-900/30 dark:to-rose-900/30 text-gray-900 dark:text-white border border-red-200 dark:border-red-700 rounded-bl-md'
                          : isOwnMessage
                          ? 'bg-red-600 text-white rounded-br-md'
                          : 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white border border-gray-200 dark:border-gray-600 rounded-bl-md'
                      }`}
                    >
                      {!isOwnMessage && (
                        <div className="text-xs font-medium text-gray-600 dark:text-gray-300 mb-1 flex items-center space-x-1">
                          {message.type === 'ai_response' && (
                            <svg className="w-3 h-3 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                          )}
                          <span>{message.type === 'ai_response' ? 'AI アシスタント' : message.senderName}</span>
                        </div>
                      )}
                      <div className="text-sm whitespace-pre-wrap leading-relaxed">
                        {message.content}
                      </div>
                      <div className="text-xs opacity-70 mt-2">
                        {formatTime(message.timestamp)}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
            {sending && (
              <div className="flex justify-end">
                <div className="bg-gray-200 dark:bg-gray-700 px-4 py-3 rounded-2xl rounded-br-md">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* テンプレート表示 */}
          {showTemplates && (
            <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {aiTemplates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => sendTemplate(template)}
                    className="p-3 text-left bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-red-300 dark:hover:border-red-600 transition-colors"
                  >
                    <div className="font-medium text-sm text-gray-900 dark:text-white">
                      {template.title}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                      {template.content}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 入力エリア */}
          <div className="p-6 border-t border-gray-200 dark:border-gray-700">
            <div className="flex space-x-3">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors text-sm"
              >
                テンプレート
              </button>
              <div className="flex-1 relative">
                <textarea
                  value={newMessage || ''}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="AIアシスタントに質問を入力..."
                  className="w-full px-4 py-3 pr-12 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                  rows={1}
                  style={{ minHeight: '48px', maxHeight: '120px' }}
                />
                <button
                  onClick={sendMessage}
                  disabled={!newMessage.trim() || sending}
                  className="absolute right-2 top-2 p-2 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-lg hover:from-red-700 hover:to-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
