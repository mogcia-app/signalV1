'use client'

import React from 'react'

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

interface DateDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  selectedDate: Date | null
  events: Event[]
  todos: Todo[]
  onDeleteEvent: (id: string) => void
  onDeleteTodo: (id: string) => void
}

export default function DateDetailsModal({
  isOpen,
  onClose,
  selectedDate,
  events,
  todos,
  onDeleteEvent,
  onDeleteTodo
}: DateDetailsModalProps) {
  if (!isOpen || !selectedDate) return null

  const getEventsForDate = (date: Date) => {
    return events.filter(event => event.date === date.toISOString().split('T')[0])
  }

  const getTodosForDate = (date: Date) => {
    return todos.filter(todo => todo.dueDate === date.toISOString().split('T')[0])
  }

  const dayEvents = getEventsForDate(selectedDate)
  const dayTodos = getTodosForDate(selectedDate)

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">
              {selectedDate.toLocaleDateString('ja-JP', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })} の予定
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        
        <div className="px-6 py-4 space-y-6">
          {/* イベント一覧 */}
          <div>
            <h4 className="text-md font-medium text-gray-900 dark:text-white mb-3">イベント</h4>
            {dayEvents.length > 0 ? (
              <div className="space-y-2">
                {dayEvents.map(event => (
                  <div key={event.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                    <div className="flex-1">
                      <h5 className="font-medium text-red-900 dark:text-red-100">{event.title}</h5>
                      <p className="text-sm text-red-700 dark:text-red-300">{event.time} - {event.description}</p>
                    </div>
                    <button
                      onClick={() => onDeleteEvent(event.id)}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                      title="削除"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">この日のイベントはありません</p>
            )}
          </div>

          {/* TODO一覧 */}
          <div>
            <h4 className="text-md font-medium text-gray-900 dark:text-white mb-3">TODO</h4>
            {dayTodos.length > 0 ? (
              <div className="space-y-2">
                {dayTodos.map(todo => (
                  <div key={todo.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900 dark:text-white">{todo.title}</h5>
                      <p className="text-sm text-gray-600 dark:text-gray-300">{todo.description}</p>
                      <div className="flex items-center space-x-2 mt-1">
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
                          期限: {todo.dueDate}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => onDeleteTodo(todo.id)}
                      className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors"
                      title="削除"
                    >
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 dark:text-gray-400 text-sm">この日のTODOはありません</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
