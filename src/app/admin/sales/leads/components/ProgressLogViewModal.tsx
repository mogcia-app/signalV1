'use client'

import React from 'react'
import ProgressLogViewer from './ProgressLogViewer'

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

interface Lead {
  id: string
  company: string
  email: string
  contactHistory?: ProgressLog[]
}

interface ProgressLogViewModalProps {
  isOpen: boolean
  onClose: () => void
  onAddLog: () => void
  onDeleteLog: (log: ProgressLog) => void
  lead: Lead | null
}

export default function ProgressLogViewModal({ 
  isOpen, 
  onClose, 
  onAddLog,
  onDeleteLog,
  lead 
}: ProgressLogViewModalProps) {
  if (!isOpen || !lead) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="relative top-4 mx-auto w-11/12 md:w-4/5 lg:w-3/4 xl:w-2/3 max-h-[95vh] rounded-xl bg-white shadow-lg overflow-hidden">
        {/* ヘッダー - 固定 */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
          <div>
            <h3 className="text-lg font-medium text-gray-900">
              進捗ログ - {lead.company}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {lead.email && `${lead.email} • `}
              {lead.contactHistory?.length || 0}件のログ
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="閉じる"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 進捗ログ表示 - スクロール可能 */}
        <div className="overflow-y-auto max-h-[calc(95vh-80px)] p-6">
          <ProgressLogViewer
            logs={lead.contactHistory || []}
            onAddLog={onAddLog}
            onDeleteLog={onDeleteLog}
          />
        </div>
      </div>
    </div>
  )
}
