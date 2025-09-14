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

interface DeleteProgressLogModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (logId: string) => void
  log: ProgressLog | null
  leadCompany: string
  isLoading?: boolean
}

const CONTACT_TYPE_LABELS = {
  email: 'メール',
  phone: '電話',
  dm: 'DM',
  meeting: '面談',
  other: 'その他'
} as const

const OUTCOME_LABELS = {
  positive: 'ポジティブ',
  neutral: '中立',
  negative: 'ネガティブ',
  no_response: '無返答'
} as const

export default function DeleteProgressLogModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  log, 
  leadCompany,
  isLoading = false 
}: DeleteProgressLogModalProps) {
  if (!isOpen || !log) return null

  const handleConfirm = () => {
    if (isLoading) return
    console.log('削除確認:', log.id)
    onConfirm(log.id)
  }

  const handleClose = () => {
    if (isLoading) return
    onClose()
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('ja-JP', { 
      year: 'numeric',
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) handleClose()
      }}
    >
      <div className="relative top-20 mx-auto w-96 rounded-lg bg-white shadow-lg">
        {/* ヘッダー */}
        <div className="border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-medium text-gray-900">
            進捗ログ削除の確認
          </h3>
        </div>

        {/* 内容 */}
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600 mb-4">
            以下の進捗ログを削除しますか？この操作は取り消せません。
          </p>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-900">
                {leadCompany}
              </span>
              <span className="text-xs text-gray-500">
                {formatDate(log.date)}
              </span>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                  {CONTACT_TYPE_LABELS[log.type]}
                </span>
                <span className={`text-xs px-2 py-1 rounded ${
                  log.outcome === 'positive' ? 'bg-green-100 text-green-800' :
                  log.outcome === 'negative' ? 'bg-red-100 text-red-800' :
                  log.outcome === 'no_response' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {OUTCOME_LABELS[log.outcome]}
                </span>
              </div>
              
              <p className="text-sm font-medium text-gray-900">
                {log.method}
              </p>
              
              <p className="text-sm text-gray-600 line-clamp-2">
                {log.notes}
              </p>
              
              {log.nextAction && (
                <div className="text-xs text-blue-600">
                  次のアクション: {log.nextAction}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ボタン */}
        <div className="flex justify-end space-x-3 border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 transition-colors duration-200 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isLoading}
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading}
            className="rounded-lg bg-red-600 px-4 py-2 text-white transition-colors duration-200 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <span className="inline-flex items-center">
                <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-b-2 border-white" />
                削除中…
              </span>
            ) : (
              '削除する'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
