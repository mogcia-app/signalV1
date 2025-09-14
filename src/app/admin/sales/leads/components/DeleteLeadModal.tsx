'use client'

import React from 'react'

interface Lead {
  id: string
  company: string
  email: string
}

interface DeleteLeadModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: (leadId: string) => void
  lead: Lead | null
  isLoading?: boolean
}

export default function DeleteLeadModal({ isOpen, onClose, onConfirm, lead, isLoading = false }: DeleteLeadModalProps) {
  if (!isOpen || !lead) return null

  const handleConfirm = () => {
    if (isLoading) return
    onConfirm(lead.id)
  }

  const handleClose = () => {
    if (isLoading) return
    onClose()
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
            リスト削除の確認
          </h3>
        </div>

        {/* 内容 */}
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600 mb-4">
            以下のリストを削除しますか？この操作は取り消せません。
          </p>
          <div className="bg-gray-50 rounded-lg p-3 mb-4">
            <p className="font-medium text-gray-900">{lead.company}</p>
            <p className="text-sm text-gray-600">{lead.email}</p>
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
