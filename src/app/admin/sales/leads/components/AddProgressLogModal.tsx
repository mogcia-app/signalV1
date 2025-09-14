'use client'

import React, { useEffect, useRef, useState } from 'react'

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

interface AddProgressLogModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (logData: Omit<ProgressLog, 'id'>) => void
  leadCompany: string
  isLoading?: boolean
}

const CONTACT_TYPES = [
  { value: 'email', label: 'メール', icon: '📧' },
  { value: 'phone', label: '電話', icon: '📞' },
  { value: 'dm', label: 'DM', icon: '💬' },
  { value: 'meeting', label: '面談', icon: '🤝' },
  { value: 'other', label: 'その他', icon: '📝' }
] as const

const OUTCOME_OPTIONS = [
  { value: 'positive', label: 'ポジティブ', color: 'text-green-600' },
  { value: 'neutral', label: '中立', color: 'text-gray-600' },
  { value: 'negative', label: 'ネガティブ', color: 'text-red-600' },
  { value: 'no_response', label: '無返答', color: 'text-yellow-600' }
] as const

export default function AddProgressLogModal({ 
  isOpen, 
  onClose, 
  onSubmit, 
  leadCompany, 
  isLoading = false 
}: AddProgressLogModalProps) {
  const [form, setForm] = useState({
    type: 'email' as const,
    method: '',
    outcome: 'neutral' as const,
    notes: '',
    nextAction: '',
    scheduledFollowUp: ''
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  // 初期フォーカス & Escape/スクロール抑止
  useEffect(() => {
    if (!isOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    firstFieldRef.current?.focus()

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [isOpen, isLoading, onClose])

  const validate = () => {
    const next: Record<string, string> = {}
    if (!form.method.trim()) next.method = '連絡方法は必須です'
    if (!form.notes.trim()) next.notes = '内容は必須です'
    
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit: React.FormEventHandler = (e) => {
    e.preventDefault()
    if (isLoading) return
    if (!validate()) return

    onSubmit({
      date: new Date().toISOString(),
      type: form.type,
      method: form.method.trim(),
      outcome: form.outcome,
      notes: form.notes.trim(),
      nextAction: form.nextAction.trim() || undefined,
      scheduledFollowUp: form.scheduledFollowUp.trim() || undefined
    })
  }

  const handleClose = () => {
    if (isLoading) return
    setForm({
      type: 'email',
      method: '',
      outcome: 'neutral',
      notes: '',
      nextAction: '',
      scheduledFollowUp: ''
    })
    setErrors({})
    onClose()
  }

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) handleClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-progress-log-title"
        className="relative top-10 mx-auto w-11/12 md:w-2/3 lg:w-1/2 max-h-[90vh] rounded-xl bg-white shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー - 固定 */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h3 id="add-progress-log-title" className="text-lg font-medium text-gray-900">
            進捗ログ追加 - {leadCompany}
          </h3>
          <button
            type="button"
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
            disabled={isLoading}
            aria-label="閉じる"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* フォーム - スクロール可能 */}
        <div className="overflow-y-auto max-h-[calc(90vh-80px)] px-6 py-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 連絡タイプ */}
            <div>
              <label className="mb-3 block text-sm font-medium text-gray-700">
                連絡タイプ <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {CONTACT_TYPES.map(type => (
                  <label
                    key={type.value}
                    className={`relative flex cursor-pointer flex-col items-center rounded-lg border p-3 hover:bg-gray-50 ${
                      form.type === type.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="type"
                      value={type.value}
                      checked={form.type === type.value}
                      onChange={(e) => setForm(prev => ({ ...prev, type: e.target.value as typeof form.type }))}
                      className="sr-only"
                    />
                    <span className="text-2xl mb-1">{type.icon}</span>
                    <span className="text-xs text-center">{type.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 連絡方法 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                連絡方法 <span className="text-red-500">*</span>
              </label>
              <input
                ref={firstFieldRef}
                type="text"
                value={form.method}
                onChange={(e) => setForm(prev => ({ ...prev, method: e.target.value }))}
                className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                  errors.method ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="例: 初回アプローチメール、フォローアップ電話、DM送信など"
                disabled={isLoading}
              />
              {errors.method && <p className="mt-1 text-sm text-red-600">{errors.method}</p>}
            </div>

            {/* 結果 */}
            <div>
              <label className="mb-3 block text-sm font-medium text-gray-700">
                結果 <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {OUTCOME_OPTIONS.map(outcome => (
                  <label
                    key={outcome.value}
                    className={`relative flex cursor-pointer flex-col items-center rounded-lg border p-3 hover:bg-gray-50 ${
                      form.outcome === outcome.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="outcome"
                      value={outcome.value}
                      checked={form.outcome === outcome.value}
                      onChange={(e) => setForm(prev => ({ ...prev, outcome: e.target.value as typeof form.outcome }))}
                      className="sr-only"
                    />
                    <span className={`text-sm font-medium ${outcome.color}`}>
                      {outcome.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* 内容 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                内容 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
                rows={4}
                className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                  errors.notes ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="連絡内容、返答内容、相手の反応などを詳細に記録してください"
                disabled={isLoading}
              />
              {errors.notes && <p className="mt-1 text-sm text-red-600">{errors.notes}</p>}
            </div>

            {/* 次のアクション */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                次のアクション
              </label>
              <input
                type="text"
                value={form.nextAction}
                onChange={(e) => setForm(prev => ({ ...prev, nextAction: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="例: 1週間後にフォローアップ、提案書送付、面談調整など"
                disabled={isLoading}
              />
            </div>

            {/* フォローアップ予定日 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                フォローアップ予定日
              </label>
              <input
                type="datetime-local"
                value={form.scheduledFollowUp}
                onChange={(e) => setForm(prev => ({ ...prev, scheduledFollowUp: e.target.value }))}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                disabled={isLoading}
              />
            </div>

            {/* ボタン */}
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 transition-colors duration-200 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={isLoading}
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="rounded-lg bg-red-600 px-4 py-2 text-white transition-colors duration-200 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? (
                  <span className="inline-flex items-center">
                    <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-b-2 border-white" />
                    追加中…
                  </span>
                ) : (
                  '進捗ログを追加'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
