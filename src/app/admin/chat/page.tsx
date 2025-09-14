'use client'

import React, { useState, useEffect, useRef } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAuth } from '@/contexts/AuthContext'

interface ChatMessage {
  id: string
  content: string
  senderId: string
  senderName: string
  senderEmail: string
  timestamp: string
  type: string
  isEdited: boolean
  editedAt?: string
  roomId: string
}

interface ChatRoom {
  id: string
  name: string
  type: 'direct' | 'group'
  members: Array<{uid: string, displayName: string, email: string}> | string[]
  memberDetails?: Array<{uid: string, displayName: string, email: string}>
  customDisplayName?: string
  createdAt: string
  createdBy: string
  lastMessageAt: string
}

interface Admin {
  uid: string
  displayName: string
  email: string
  status: string
}

export default function AdminChatPage() {
  const { user } = useAuth()
  const [rooms, setRooms] = useState<ChatRoom[]>([])
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [admins, setAdmins] = useState<Admin[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [editingMessage, setEditingMessage] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')
  const [showCreateRoom, setShowCreateRoom] = useState(false)
  const [newRoomName, setNewRoomName] = useState('')
  const [selectedAdmins, setSelectedAdmins] = useState<string[]>([])
  const [roomType, setRoomType] = useState<'direct' | 'group'>('direct')
  const [customDisplayName, setCustomDisplayName] = useState('')
  const [adminMap, setAdminMap] = useState<Map<string, Admin>>(new Map())
  const [aiLoading, setAiLoading] = useState(false)
  const [showTemplates, setShowTemplates] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // AIテンプレート
  const aiTemplates = [
    {
      id: 'system_status',
      title: 'システム状況確認',
      content: '現在のシステムの状況を教えてください。ユーザー数、チーム数、最近のアクティビティなども含めて。'
    },
    {
      id: 'user_management',
      title: 'ユーザー管理について',
      content: 'ユーザー管理機能の使い方を教えてください。ユーザーの追加、編集、削除、権限設定などについて。'
    },
    {
      id: 'team_management',
      title: 'チーム管理について',
      content: 'チーム管理機能の使い方を教えてください。チームの作成、メンバー管理、招待機能などについて。'
    },
    {
      id: 'guide_management',
      title: 'ガイド管理について',
      content: 'ガイド管理機能の使い方を教えてください。ガイドの作成、編集、削除、画像アップロードなどについて。'
    },
    {
      id: 'audit_logs',
      title: '監査ログについて',
      content: '監査ログ機能について教えてください。ログの確認方法、フィルタリング、エクスポートなどについて。'
    },
    {
      id: 'error_troubleshooting',
      title: 'エラー解決',
      content: 'システムでエラーが発生した場合の対処法を教えてください。一般的な問題と解決方法について。'
    }
  ]

  useEffect(() => {
    fetchRooms()
    fetchAdmins()
  }, [])

  useEffect(() => {
    if (selectedRoom) {
      fetchMessages()
      // 10秒ごとにメッセージを更新（レート制限を考慮）
      const interval = setInterval(fetchMessages, 10000)
      return () => clearInterval(interval)
    }
  }, [selectedRoom])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const fetchRooms = async () => {
    try {
      const response = await fetch('/api/admin/chat/rooms')
      if (response.ok) {
        const data = await response.json()
        setRooms(data.rooms || [])
        if (data.rooms && data.rooms.length > 0 && !selectedRoom) {
          setSelectedRoom(data.rooms[0])
        }
      }
    } catch (error) {
      console.error('Error fetching rooms:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchAdmins = async () => {
    try {
      const response = await fetch('/api/admin/chat/admins')
      if (response.ok) {
        const data = await response.json()
        setAdmins(data.admins || [])
        
        // adminMapを作成
        const map = new Map<string, Admin>()
        data.admins.forEach((admin: Admin) => {
          map.set(admin.uid, admin)
        })
        setAdminMap(map)
      }
    } catch (error) {
      console.error('Error fetching admins:', error)
    }
  }

  const fetchMessages = async () => {
    if (!selectedRoom) return

    try {
      const response = await fetch(`/api/admin/chat/messages?roomId=${selectedRoom.id}&limit=100`)
      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages || [])
      } else {
        console.error('Failed to fetch messages:', response.status, response.statusText)
        const errorData = await response.json().catch(() => ({}))
        console.error('Error details:', errorData)
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
      setMessages([])
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || sending || !selectedRoom) return

    try {
      setSending(true)
      const response = await fetch('/api/admin/chat/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: newMessage.trim(),
          roomId: selectedRoom.id,
          type: 'text'
        })
      })

      if (response.ok) {
        setNewMessage('')
        await fetchMessages()
        await fetchRooms() // ルーム一覧も更新
      }
    } catch (error) {
      console.error('Error sending message:', error)
    } finally {
      setSending(false)
    }
  }

  const askAI = async () => {
    if (!newMessage.trim() || aiLoading || !selectedRoom) return

    setAiLoading(true)
    try {
      // 通常のチャットの場合はユーザーメッセージを先に送信
      await sendMessage()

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
        
        // AIの回答をメッセージとして送信
        const aiMessageResponse = await fetch('/api/admin/chat/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            content: aiResponse.answer,
            roomId: selectedRoom.id,
            type: 'ai_response'
          })
        })

        if (aiMessageResponse.ok) {
          await fetchMessages()
        } else {
          alert('AIからの回答を取得できませんでした')
        }
      } else {
        alert('AIからの回答を取得できませんでした')
      }
    } catch (error) {
      console.error('Error asking AI:', error)
      alert('AI機能でエラーが発生しました')
    } finally {
      setAiLoading(false)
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

  const startEdit = (message: ChatMessage) => {
    setEditingMessage(message.id)
    setEditContent(message.content)
  }

  const saveEdit = async () => {
    if (!editingMessage || !editContent.trim()) return

    try {
      const response = await fetch(`/api/admin/chat/messages/${editingMessage}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: editContent.trim()
        })
      })

      if (response.ok) {
        setEditingMessage(null)
        setEditContent('')
        await fetchMessages()
      }
    } catch (error) {
      console.error('Error editing message:', error)
    }
  }

  const deleteMessage = async (messageId: string) => {
    if (!confirm('このメッセージを削除しますか？')) return

    try {
      const response = await fetch(`/api/admin/chat/messages/${messageId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await fetchMessages()
      }
    } catch (error) {
      console.error('Error deleting message:', error)
    }
  }

  const createRoom = async () => {
    if (roomType === 'direct' && selectedAdmins.length !== 1) {
      alert('個別チャットには1人の管理者を選択してください')
      return
    }
    if (roomType === 'group' && selectedAdmins.length < 1) {
      alert('グループチャットには1人以上の管理者を選択してください')
      return
    }

    try {
      const members = selectedAdmins.map(uid => {
        const admin = adminMap.get(uid)
        return {
          uid,
          displayName: admin?.displayName || '管理者',
          email: admin?.email || ''
        }
      })

      const response = await fetch('/api/admin/chat/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newRoomName.trim(),
          type: roomType,
          memberIds: selectedAdmins,
          customDisplayName: customDisplayName.trim() || undefined
        })
      })

      if (response.ok) {
        setShowCreateRoom(false)
        setNewRoomName('')
        setSelectedAdmins([])
        setCustomDisplayName('')
        await fetchRooms()
      }
    } catch (error) {
      console.error('Error creating room:', error)
    }
  }

  const deleteRoom = async (roomId: string) => {
    if (!confirm('このチャットルームを削除しますか？')) return

    try {
      const response = await fetch(`/api/admin/chat/rooms/${roomId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        if (selectedRoom?.id === roomId) {
          setSelectedRoom(null)
        }
        await fetchRooms()
      }
    } catch (error) {
      console.error('Error deleting room:', error)
    }
  }

  const getRoomDisplayName = (room: ChatRoom) => {
    if (room.customDisplayName) {
      return room.customDisplayName
    }
    
    if (room.type === 'group') {
      return room.name || 'グループチャット'
    }
    
    // 個別チャットの場合
    if (Array.isArray(room.members)) {
      const otherMember = room.members.find(member => {
        if (typeof member === 'string') {
          return member !== user?.uid
        }
        return member.uid !== user?.uid
      })
      
      if (otherMember) {
        if (typeof otherMember === 'string') {
          const admin = adminMap.get(otherMember)
          return admin?.displayName || '管理者'
        }
        return otherMember.displayName || '管理者'
      }
    }
    
    return '個別チャット'
  }

  const getOtherMember = (room: ChatRoom) => {
    if (Array.isArray(room.members)) {
      const otherMember = room.members.find(member => {
        if (typeof member === 'string') {
          return member !== user?.uid
        }
        return member.uid !== user?.uid
      })
      
      if (otherMember) {
        if (typeof otherMember === 'string') {
          const admin = adminMap.get(otherMember)
          return admin || { uid: otherMember, displayName: '管理者', email: '' }
        }
        return otherMember
      }
    }
    
    return null
  }

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'たった今'
    if (minutes < 60) return `${minutes}分前`
    if (hours < 24) return `${hours}時間前`
    if (days < 7) return `${days}日前`
    return date.toLocaleDateString('ja-JP')
  }

  if (loading) {
    return (
      <AdminLayout title="社内チャット">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="社内チャット">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg h-[calc(100vh-200px)] flex">
          {/* サイドバー */}
          <div className="w-80 border-r border-gray-200 dark:border-gray-700 flex flex-col">
            {/* ヘッダー */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">チャット</h2>
                <button
                  onClick={() => setShowCreateRoom(true)}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition-colors"
                >
                  + 新規作成
                </button>
              </div>
            </div>

            {/* ルーム一覧 */}
            <div className="flex-1 overflow-y-auto">
              {rooms.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-gray-500 text-sm">チャットルームがありません</p>
                </div>
              ) : (
                <div className="p-2">
                  {rooms.map((room) => (
                    <div
                      key={room.id}
                      onClick={() => setSelectedRoom(room)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors mb-2 ${
                        selectedRoom?.id === room.id
                          ? 'bg-red-100 dark:bg-red-900/30 text-red-900 dark:text-red-100'
                          : 'hover:bg-gray-100 dark:hover:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {getRoomDisplayName(room)}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {room.type === 'direct' ? '個別チャット' : 'グループチャット'}
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs text-gray-400">
                            {formatTime(room.lastMessageAt)}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteRoom(room.id)
                            }}
                            className="text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* メインエリア */}
          <div className="flex-1 flex flex-col">
            {selectedRoom ? (
              <>
                {/* チャットヘッダー */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {getRoomDisplayName(selectedRoom)}
                  </h3>
                </div>

                {/* メッセージエリア */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {messages.length === 0 ? (
                    <div className="text-center py-12">
                      <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                        </svg>
                      </div>
                      <p className="text-lg font-medium">まだメッセージがありません</p>
                      <p className="text-sm mt-1">最初のメッセージを送信してみましょう</p>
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
                            {editingMessage === message.id ? (
                              <div className="space-y-2">
                                <textarea
                                  value={editContent || ''}
                                  onChange={(e) => setEditContent(e.target.value)}
                                  className="w-full p-2 border border-gray-300 rounded text-gray-900"
                                  rows={3}
                                />
                                <div className="flex space-x-2">
                                  <button
                                    onClick={saveEdit}
                                    className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                                  >
                                    保存
                                  </button>
                                  <button
                                    onClick={() => {
                                      setEditingMessage(null)
                                      setEditContent('')
                                    }}
                                    className="px-3 py-1 bg-gray-500 text-white text-sm rounded hover:bg-gray-600"
                                  >
                                    キャンセル
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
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
                                <div className="text-xs opacity-70 mt-2 flex items-center justify-between">
                                  <span>
                                    {formatTime(message.timestamp)}
                                    {message.isEdited && ' (編集済み)'}
                                  </span>
                                  {(message.senderId === user?.uid || message.senderId === 'dev-admin') && (
                                    <div className="flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button
                                        onClick={() => startEdit(message)}
                                        className="text-xs hover:text-red-400 transition-colors"
                                      >
                                        編集
                                      </button>
                                      <button
                                        onClick={() => deleteMessage(message.id)}
                                        className="text-xs hover:text-red-400 transition-colors"
                                      >
                                        削除
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      )
                    })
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
                        placeholder="メッセージを入力..."
                        className="w-full px-4 py-3 pr-20 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                        rows={1}
                        style={{ minHeight: '48px', maxHeight: '120px' }}
                      />
                      <div className="absolute right-2 top-2 flex space-x-1">
                        <button
                          onClick={askAI}
                          disabled={!newMessage.trim() || aiLoading}
                          className="p-2 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-lg hover:from-red-700 hover:to-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                          title="AIに質問"
                        >
                          {aiLoading ? (
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                          )}
                        </button>
                        <button
                          onClick={sendMessage}
                          disabled={!newMessage.trim() || sending}
                          className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <p className="text-lg font-medium text-gray-900 dark:text-white">チャットルームを選択してください</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">左側のルーム一覧から選択するか、新しいルームを作成してください</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ルーム作成モーダル */}
        {showCreateRoom && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">新しいチャットルーム</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ルームタイプ
                  </label>
                  <div className="space-y-2">
                    <label className={`relative flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
                      roomType === 'direct' 
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                    }`}>
                      <input
                        type="radio"
                        value="direct"
                        checked={roomType === 'direct'}
                        onChange={(e) => setRoomType(e.target.value as 'direct')}
                        className="sr-only"
                      />
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 border-2 border-gray-300 rounded-full flex items-center justify-center">
                          {roomType === 'direct' && <div className="w-2 h-2 bg-red-600 rounded-full"></div>}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">個別チャット</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">1対1の会話</div>
                        </div>
                      </div>
                    </label>
                    
                    <label className={`relative flex items-center p-4 border-2 rounded-xl cursor-pointer transition-all ${
                      roomType === 'group' 
                        ? 'border-red-500 bg-red-50 dark:bg-red-900/20' 
                        : 'border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500'
                    }`}>
                      <input
                        type="radio"
                        value="group"
                        checked={roomType === 'group'}
                        onChange={(e) => setRoomType(e.target.value as 'group')}
                        className="sr-only"
                      />
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 border-2 border-gray-300 rounded-full flex items-center justify-center">
                          {roomType === 'group' && <div className="w-2 h-2 bg-red-600 rounded-full"></div>}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">グループチャット</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">複数人での会話</div>
                        </div>
                      </div>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    表示名（オプション）
                  </label>
                  <input
                    type="text"
                    value={customDisplayName || ''}
                    onChange={(e) => setCustomDisplayName(e.target.value)}
                    placeholder="カスタム表示名を入力"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {roomType === 'direct' ? '相手を選択' : 'メンバーを選択'}
                  </label>
                  <div className="max-h-40 overflow-y-auto border border-gray-300 dark:border-gray-600 rounded-lg">
                    {admins.map((admin) => (
                      <label key={admin.uid} className="flex items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedAdmins.includes(admin.uid)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              if (roomType === 'direct') {
                                setSelectedAdmins([admin.uid])
                              } else {
                                setSelectedAdmins([...selectedAdmins, admin.uid])
                              }
                            } else {
                              setSelectedAdmins(selectedAdmins.filter(id => id !== admin.uid))
                            }
                          }}
                          className="mr-3"
                        />
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{admin.displayName}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{admin.email}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowCreateRoom(false)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  キャンセル
                </button>
                <button
                  onClick={createRoom}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  作成
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}