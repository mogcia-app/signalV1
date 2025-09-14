'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import AdminLayout from '../components/AdminLayout'
import AddTodoModal from './components/AddTodoModal'
import AddEventModal from './components/AddEventModal'
import DateDetailsModal from './components/DateDetailsModal'

interface Todo {
  id: string
  title: string
  description: string
  dueDate: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'in-progress' | 'completed'
  category: string
}

interface Event {
  id: string
  title: string
  date: string
  time: string
  description: string
  type: 'meeting' | 'deadline' | 'reminder' | 'other'
}

export default function SchedulePage() {
  const { user, loading } = useAuth()
  const [todos, setTodos] = useState<Todo[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showAddTodo, setShowAddTodo] = useState(false)
  const [showAddEvent, setShowAddEvent] = useState(false)
  const [selectedDateForDetails, setSelectedDateForDetails] = useState<Date | null>(null)
  const [showDateDetails, setShowDateDetails] = useState(false)

  // データ取得
  useEffect(() => {
    if (!loading && user) {
      fetchScheduleData()
    }
  }, [loading, user])

  const fetchScheduleData = async () => {
    try {
      setIsLoading(true)
      setError('')
      
      console.log('スケジュールデータ取得開始')
      const response = await fetch('/api/admin/schedule', {
        credentials: 'include' // セッションCookieを自動的に送信
      })

      console.log('API応答:', response.status, response.statusText)

      if (response.ok) {
        const data = await response.json()
        console.log('取得データ:', data)
        setTodos(data.todos || [])
        setEvents(data.events || [])
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('APIエラー:', errorData)
        setError(`スケジュールデータの取得に失敗しました: ${errorData.error || response.statusText}`)
      }
    } catch (error) {
      console.error('スケジュールデータ取得エラー:', error)
      setError('スケジュールデータの取得に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }
  const [newTodo, setNewTodo] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'medium' as const,
    category: ''
  })
  const [newEvent, setNewEvent] = useState({
    title: '',
    date: '',
    time: '',
    description: '',
    type: 'other' as const
  })

  // カレンダーの日付生成
  const generateCalendarDays = () => {
    const year = selectedDate.getFullYear()
    const month = selectedDate.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDate = new Date(firstDay)
    startDate.setDate(startDate.getDate() - firstDay.getDay())
    
    const days = []
    const currentDate = new Date(startDate)
    
    while (currentDate <= lastDay || currentDate.getDay() !== 0) {
      days.push(new Date(currentDate))
      currentDate.setDate(currentDate.getDate() + 1)
    }
    
    return days
  }

  // 日付のイベント取得
  const getEventsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0]
    return events.filter(event => event.date === dateStr)
  }

  // 日付のTODO取得
  const getTodosForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0]
    return todos.filter(todo => todo.dueDate === dateStr)
  }

  // 日付タップ時の処理
  const handleDateClick = (date: Date) => {
    setSelectedDateForDetails(date)
    setShowDateDetails(true)
  }

  // TODO追加
  const handleAddTodo = async () => {
    console.log('TODO追加開始:', newTodo)
    if (newTodo.title && newTodo.dueDate) {
      try {
        setIsLoading(true)
        const idToken = await user?.getIdToken()
        if (!idToken) {
          console.log('認証トークンが取得できません')
          return
        }

        console.log('TODO追加API呼び出し開始')
        const response = await fetch('/api/admin/schedule', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            type: 'todo',
            data: newTodo
          })
        })

        console.log('TODO追加API応答:', response.status, response.statusText)
        
        if (response.ok) {
          console.log('TODO追加成功')
          setSuccess('TODOが正常に追加されました')
          setNewTodo({ title: '', description: '', dueDate: '', priority: 'medium', category: '' })
          setShowAddTodo(false)
          fetchScheduleData() // データを再取得
        } else {
          const errorData = await response.json().catch(() => ({}))
          console.error('TODO追加失敗:', errorData)
          setError(errorData.error || 'TODOの追加に失敗しました')
        }
      } catch (error) {
        console.error('TODO追加エラー:', error)
        setError('TODOの追加に失敗しました')
      } finally {
        setIsLoading(false)
      }
    } else {
      console.log('TODO追加: 必須項目が不足しています', { title: newTodo.title, dueDate: newTodo.dueDate })
    }
  }

  // イベント追加
  const handleAddEvent = async () => {
    if (newEvent.title && newEvent.date) {
      try {
        setIsLoading(true)
        const idToken = await user?.getIdToken()
        if (!idToken) return

        const response = await fetch('/api/admin/schedule', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            type: 'event',
            data: {
              title: newEvent.title,
              date: newEvent.date,
              time: newEvent.time,
              description: newEvent.description,
              eventType: newEvent.type
            }
          })
        })

        if (response.ok) {
          setSuccess('イベントが正常に追加されました')
          setNewEvent({ title: '', date: '', time: '', description: '', type: 'other' })
          setShowAddEvent(false)
          fetchScheduleData() // データを再取得
        } else {
          const errorData = await response.json()
          setError(errorData.error || 'イベントの追加に失敗しました')
        }
      } catch (error) {
        console.error('イベント追加エラー:', error)
        setError('イベントの追加に失敗しました')
      } finally {
        setIsLoading(false)
      }
    }
  }

  // TODO削除
  const handleDeleteTodo = async (id: string) => {
    if (!confirm('このTODOを削除しますか？')) return
    
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      console.log('TODO削除開始:', id)
      const response = await fetch(`/api/admin/schedule/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        console.log('TODO削除成功')
        setSuccess('TODOが正常に削除されました')
        fetchScheduleData() // データを再取得
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('TODO削除失敗:', errorData)
        setError(errorData.error || 'TODOの削除に失敗しました')
      }
    } catch (error) {
      console.error('TODO削除エラー:', error)
      setError('TODOの削除に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  // TODOステータス更新
  const updateTodoStatus = (id: string, status: Todo['status']) => {
    setTodos(todos.map(todo => 
      todo.id === id ? { ...todo, status } : todo
    ))
  }

  // イベント削除
  const handleDeleteEvent = async (id: string) => {
    if (!confirm('このイベントを削除しますか？')) return
    
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      console.log('イベント削除開始:', id)
      const response = await fetch(`/api/admin/schedule/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        console.log('イベント削除成功')
        setSuccess('イベントが正常に削除されました')
        fetchScheduleData() // データを再取得
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('イベント削除失敗:', errorData)
        setError(errorData.error || 'イベントの削除に失敗しました')
      }
    } catch (error) {
      console.error('イベント削除エラー:', error)
      setError('イベントの削除に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  // 月の移動
  const changeMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate)
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1)
    } else {
      newDate.setMonth(newDate.getMonth() + 1)
    }
    setSelectedDate(newDate)
  }

  const calendarDays = generateCalendarDays()
  const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

  if (loading || isLoading) {
    return (
      <AdminLayout title="スケジュール管理">
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
            <p className="text-gray-600">読み込み中...</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!user) {
    return (
      <AdminLayout title="スケジュール管理">
        <div className="text-center py-12">
          <p className="text-gray-600">認証が必要です</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="スケジュール管理">
      {/* エラー・成功メッセージ */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">{error}</p>
        </div>
      )}
      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800">{success}</p>
        </div>
      )}

      {/* ページヘッダー */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">スケジュール管理</h1>
            <p className="mt-2 text-lg text-gray-600 dark:text-gray-300">
              カレンダーとTODOでスケジュールを管理できます
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowAddTodo(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              TODO追加
            </button>
            <button
              onClick={() => setShowAddEvent(true)}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-lg text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              イベント追加
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* カレンダー */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            {/* カレンダーヘッダー */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {selectedDate.getFullYear()}年 {monthNames[selectedDate.getMonth()]}
              </h2>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => changeMonth('prev')}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100 transition-colors duration-200"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                <button
                  onClick={() => setSelectedDate(new Date())}
                  className="px-3 py-1 text-sm text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-200"
                >
                  今日
                </button>
                <button
                  onClick={() => changeMonth('next')}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100 transition-colors duration-200"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            {/* カレンダーグリッド */}
            <div className="grid grid-cols-7 gap-1">
              {/* 曜日ヘッダー */}
              {['日', '月', '火', '水', '木', '金', '土'].map(day => (
                <div key={day} className="p-2 text-center text-sm font-medium text-gray-500 dark:text-gray-400">
                  {day}
                </div>
              ))}

              {/* 日付セル */}
              {calendarDays.map((date, index) => {
                const isCurrentMonth = date.getMonth() === selectedDate.getMonth()
                const isToday = date.toDateString() === new Date().toDateString()
                const dayEvents = getEventsForDate(date)
                const dayTodos = getTodosForDate(date)

                return (
                  <div
                    key={index}
                    onClick={() => handleDateClick(date)}
                    className={`min-h-[100px] p-2 border border-gray-200 dark:border-gray-600 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
                      isCurrentMonth ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-900'
                    } ${isToday ? 'ring-2 ring-red-500' : ''}`}
                  >
                    <div className={`text-sm font-medium mb-1 ${
                      isCurrentMonth 
                        ? 'text-gray-900 dark:text-white' 
                        : 'text-gray-400 dark:text-gray-500'
                    }`}>
                      {date.getDate()}
                    </div>
                    
                    {/* イベント表示 */}
                    {dayEvents.slice(0, 2).map(event => (
                      <div
                        key={event.id}
                        className="text-xs p-1 mb-1 rounded bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200 truncate"
                        title={event.title}
                      >
                        {event.title}
                      </div>
                    ))}
                    
                    {/* TODO表示 */}
                    {dayTodos.slice(0, 2).map(todo => (
                      <div
                        key={todo.id}
                        className={`text-xs p-1 mb-1 rounded truncate ${
                          todo.priority === 'high' 
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-200'
                            : todo.priority === 'medium'
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200'
                            : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
                        }`}
                        title={todo.title}
                      >
                        {todo.title}
                      </div>
                    ))}
                    
                    {/* 追加アイテム数表示 */}
                    {(dayEvents.length > 2 || dayTodos.length > 2) && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                        +{Math.max(dayEvents.length - 2, dayTodos.length - 2)}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* TODOリスト */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">TODOリスト</h2>
            
            {/* フィルター */}
            <div className="mb-4">
              <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent dark:bg-gray-700 dark:text-white">
                <option value="all">すべてのステータス</option>
                <option value="pending">未完了</option>
                <option value="in-progress">進行中</option>
                <option value="completed">完了</option>
              </select>
            </div>

            {/* TODOアイテム */}
            <div className="space-y-3">
              {todos.map(todo => (
                <div
                  key={todo.id}
                  className={`p-3 rounded-lg border ${
                    todo.status === 'completed'
                      ? 'bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600'
                      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600'
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <input
                      type="checkbox"
                      checked={todo.status === 'completed'}
                      onChange={(e) => updateTodoStatus(todo.id, e.target.checked ? 'completed' : 'pending')}
                      className="mt-1 rounded border-gray-300 dark:border-gray-600 text-red-600 focus:ring-red-500"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className={`text-sm font-medium ${
                        todo.status === 'completed' 
                          ? 'text-gray-500 dark:text-gray-400 line-through' 
                          : 'text-gray-900 dark:text-white'
                      }`}>
                        {todo.title}
                      </h3>
                      <p className={`text-xs mt-1 ${
                        todo.status === 'completed' 
                          ? 'text-gray-400 dark:text-gray-500' 
                          : 'text-gray-600 dark:text-gray-300'
                      }`}>
                        {todo.description}
                      </p>
                      <div className="flex items-center space-x-2 mt-2">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          todo.priority === 'high' 
                            ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                            : todo.priority === 'medium'
                            ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                            : 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                        }`}>
                          {todo.priority === 'high' ? '高' : todo.priority === 'medium' ? '中' : '低'}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {todo.dueDate}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteTodo(todo.id)}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                      title="削除"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* TODO追加モーダル */}
      <AddTodoModal
        isOpen={showAddTodo}
        onClose={() => setShowAddTodo(false)}
        newTodo={newTodo}
        setNewTodo={setNewTodo}
        onAdd={handleAddTodo}
      />

      {/* イベント追加モーダル */}
      <AddEventModal
        isOpen={showAddEvent}
        onClose={() => setShowAddEvent(false)}
        newEvent={newEvent}
        setNewEvent={setNewEvent}
        onAdd={handleAddEvent}
      />

      {/* 日付詳細モーダル */}
      <DateDetailsModal
        isOpen={showDateDetails}
        onClose={() => setShowDateDetails(false)}
        selectedDate={selectedDateForDetails}
        events={events}
        todos={todos}
        onDeleteEvent={handleDeleteEvent}
        onDeleteTodo={handleDeleteTodo}
      />
    </AdminLayout>
  )
}

