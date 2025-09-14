'use client'

import React from 'react'

interface ProgressLog {
  id: string
  date: string
  type: 'email' | 'phone' | 'dm' | 'meeting' | 'other'
  method: string
  outcome: 'positive' | 'neutral' | 'negative' | 'no_response'
  notes: string
  nextAction?: string
  scheduledFollowUp?: string
}

interface ProgressLogViewerProps {
  logs: ProgressLog[]
  onAddLog: () => void
  onEditLog?: (log: ProgressLog) => void
  onDeleteLog: (logId: string) => void
}

const CONTACT_TYPE_ICONS = {
  email: '📧',
  phone: '📞',
  dm: '💬',
  meeting: '🤝',
  other: '📝'
} as const

const OUTCOME_COLORS = {
  positive: 'bg-green-100 text-green-800',
  neutral: 'bg-gray-100 text-gray-800',
  negative: 'bg-red-100 text-red-800',
  no_response: 'bg-yellow-100 text-yellow-800'
} as const

const OUTCOME_LABELS = {
  positive: 'ポジティブ',
  neutral: '中立',
  negative: 'ネガティブ',
  no_response: '無返答'
} as const

export default function ProgressLogViewer({ 
  logs, 
  onAddLog, 
  onEditLog, 
  onDeleteLog 
}: ProgressLogViewerProps) {
  // 日付でグループ化してソート
  const groupedLogs = logs
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .reduce((groups, log) => {
      const date = new Date(log.date)
      const dateKey = date.toLocaleDateString('ja-JP', { 
        month: 'short', 
        day: 'numeric' 
      }).toUpperCase()
      
      if (!groups[dateKey]) {
        groups[dateKey] = []
      }
      groups[dateKey].push(log)
      return groups
    }, {} as Record<string, ProgressLog[]>)

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleTimeString('ja-JP', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ja-JP', { 
      month: 'long', 
      day: 'numeric' 
    })
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-400 mb-4">
          <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">進捗ログがありません</h3>
        <p className="text-gray-500 mb-4">最初の進捗ログを追加して、営業活動を記録しましょう</p>
        <button
          onClick={onAddLog}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          進捗ログを追加
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* ヘッダー */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          進捗ログ ({logs.length})
        </h3>
        <button
          onClick={onAddLog}
          className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
        >
          <svg className="mr-2 h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          追加
        </button>
      </div>

      {/* タイムライン */}
      <div className="relative">
        {Object.entries(groupedLogs).map(([dateKey, dateLogs], dateIndex) => (
          <div key={dateKey} className="relative">
            {/* 日付ヘッダー */}
            <div className="flex items-center mb-4">
              <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
              <h4 className="text-sm font-medium text-gray-700">
                {dateKey} ({dateLogs.length})
              </h4>
            </div>

            {/* タイムラインライン */}
            {dateIndex < Object.keys(groupedLogs).length - 1 && (
              <div className="absolute left-1.5 top-6 w-0.5 h-full bg-blue-200"></div>
            )}

            {/* ログエントリー */}
            <div className="ml-6 space-y-4">
              {dateLogs.map((log, logIndex) => (
                <div key={log.id} className="relative">
                  {/* タイムラインの丸 */}
                  <div className="absolute -left-6 top-3 w-3 h-3 bg-blue-400 rounded-full border-2 border-white"></div>
                  
                  {/* ログカード */}
                  <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow">
                    {/* ヘッダー */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{CONTACT_TYPE_ICONS[log.type]}</span>
                        <div>
                          <h5 className="font-medium text-gray-900">{log.method}</h5>
                          <div className="flex items-center space-x-2 text-sm text-gray-500">
                            <span>{formatTime(log.date)}</span>
                            <span>•</span>
                            <span>{formatDate(log.date)}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${OUTCOME_COLORS[log.outcome]}`}>
                          {OUTCOME_LABELS[log.outcome]}
                        </span>
                        
                        {/* アクションボタン */}
                        <div className="flex items-center space-x-1">
                          {onEditLog && (
                            <button
                              onClick={() => onEditLog(log)}
                              className="text-gray-400 hover:text-blue-600 p-1"
                              title="編集"
                            >
                              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                          )}
                          <button
                            onClick={() => {
                              console.log('削除ボタンクリック:', log.id)
                              onDeleteLog(log.id)
                            }}
                            className="text-gray-400 hover:text-red-600 p-1"
                            title="削除"
                          >
                            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* 内容 */}
                    <div className="mb-3">
                      <p className="text-gray-700 text-sm leading-relaxed">{log.notes}</p>
                    </div>

                    {/* 次のアクション */}
                    {log.nextAction && (
                      <div className="mb-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-start space-x-2">
                          <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                          <div>
                            <p className="text-sm font-medium text-blue-900">次のアクション</p>
                            <p className="text-sm text-blue-700">{log.nextAction}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* フォローアップ予定日 */}
                    {log.scheduledFollowUp && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>フォローアップ予定: {formatDate(log.scheduledFollowUp)}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
