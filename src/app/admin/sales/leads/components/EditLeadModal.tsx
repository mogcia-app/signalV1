'use client'

import React, { useEffect, useRef, useState } from 'react'

type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'closed' | 'lost'

interface Lead {
  id: string
  company: string
  email: string
  phone: string
  status: LeadStatus
  source: string
  assignedTo: string
  createdAt: string
  lastContact: string
  value: number
  notes?: string
  nextAction?: string
  firstActionDate?: string
  snsAccounts?: {
    instagram?: string
    x?: string
    tiktok?: string
    youtube?: string
  }
  snsMetrics?: {
    instagram?: number
    x?: number
    tiktok?: number
    youtube?: number
  }
  websites?: {
    homepage?: string
    other?: string
  }
  contactHistory?: Array<{
    id: string
    date: string
    type: 'email' | 'phone' | 'dm' | 'meeting' | 'other'
    method: string
    outcome: 'positive' | 'neutral' | 'negative' | 'no_response'
    notes: string
    nextAction?: string
    scheduledFollowUp?: string
  }>
}

interface EditLeadModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (leadId: string, leadData: Partial<Lead>) => void
  lead: Lead | null
  isLoading?: boolean
}

const STATUS_OPTIONS = [
  { value: 'new', label: '新規' },
  { value: 'contacted', label: '連絡済み' },
  { value: 'qualified', label: '見込みあり' },
  { value: 'proposal', label: '提案中' },
  { value: 'negotiation', label: '交渉中' },
  { value: 'closed', label: '成約' },
  { value: 'lost', label: '失注' }
] as const satisfies ReadonlyArray<{ value: LeadStatus; label: string }>

const SOURCE_OPTIONS = ['Webサイト', '電話', 'メール', 'SNS', '広告', '紹介', 'その他'] as const

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const normalize = (s: string) => s.trim()
const isUrl = (v: string) => !v || /^https?:\/\/\S+$/i.test(v)

export default function EditLeadModal({ isOpen, onClose, onSubmit, lead, isLoading = false }: EditLeadModalProps) {
  // フォーム状態の明示型定義
  type FormState = {
    company: string
    email: string
    phone: string
    status: LeadStatus
    source: (typeof SOURCE_OPTIONS)[number]
    assignedTo: string
    value: number
    notes: string
    nextAction: string
    firstActionDate: string
    snsAccounts: {
      instagram: string
      x: string
      tiktok: string
      youtube: string
    }
    snsMetrics: {
      instagram: number
      x: number
      tiktok: number
      youtube: number
    }
    websites: {
      homepage: string
      other: string
    }
  }

  const [form, setForm] = useState<FormState>({
    company: '',
    email: '',
    phone: '',
    status: 'new',
    source: 'その他',
    assignedTo: '',
    value: 0,
    notes: '',
    nextAction: '',
    firstActionDate: '',
    snsAccounts: {
      instagram: '',
      x: '',
      tiktok: '',
      youtube: ''
    },
    snsMetrics: {
      instagram: 0,
      x: 0,
      tiktok: 0,
      youtube: 0
    },
    websites: {
      homepage: '',
      other: ''
    }
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  const firstFieldRef = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  // リードデータが変更されたらフォームを更新
  useEffect(() => {
    if (lead) {
      setForm({
        company: lead.company || '',
        email: lead.email || '',
        phone: lead.phone || '',
        status: lead.status || 'new',
        source: lead.source || 'その他',
        assignedTo: lead.assignedTo || '',
        value: lead.value || 0,
        notes: lead.notes || '',
        nextAction: lead.nextAction || '',
        firstActionDate: lead.firstActionDate || '',
        snsAccounts: {
          instagram: lead.snsAccounts?.instagram || '',
          x: lead.snsAccounts?.x || '',
          tiktok: lead.snsAccounts?.tiktok || '',
          youtube: lead.snsAccounts?.youtube || ''
        },
        snsMetrics: {
          instagram: lead.snsMetrics?.instagram || 0,
          x: lead.snsMetrics?.x || 0,
          tiktok: lead.snsMetrics?.tiktok || 0,
          youtube: lead.snsMetrics?.youtube || 0
        },
        websites: {
          homepage: lead.websites?.homepage || '',
          other: lead.websites?.other || ''
        }
      })
      setErrors({})
    }
  }, [lead])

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

  // 型安全なエラーキー
  type ErrorKey =
    | keyof typeof form
    | `websites.${keyof typeof form.websites}`
    | `snsAccounts.${keyof typeof form.snsAccounts}`
    | `snsMetrics.${keyof typeof form.snsMetrics}`

  // エラークリア専用ヘルパー
  const clearError = (key: ErrorKey) => {
    setErrors(prev => {
      if (!(key in prev)) return prev
      const { [key]: _, ...rest } = prev
      return rest
    })
  }

  // 型安全なsetter関数
  const setRoot = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    setForm(prev => ({ ...prev, [k]: v }))
    clearError(k as ErrorKey)
  }

  const setSnsAccount = <K extends keyof typeof form.snsAccounts>(k: K, v: string) => {
    setForm(prev => ({ ...prev, snsAccounts: { ...prev.snsAccounts, [k]: v } }))
    clearError(`snsAccounts.${k}`)
  }

  const setSnsMetric = <K extends keyof typeof form.snsMetrics>(k: K, v: number) => {
    setForm(prev => ({ ...prev, snsMetrics: { ...prev.snsMetrics, [k]: v } }))
    clearError(`snsMetrics.${k}`)
  }

  const setWebsite = <K extends keyof typeof form.websites>(k: K, v: string) => {
    setForm(prev => ({ ...prev, websites: { ...prev.websites, [k]: v } }))
    clearError(`websites.${k}`)
  }

  const validate = () => {
    const next: Record<string, string> = {}
    if (!normalize(form.company)) next.company = '会社名は必須です'
    if (!normalize(form.email)) next.email = 'メールアドレスは必須です'
    else if (!emailRegex.test(form.email)) next.email = '有効なメールアドレスを入力してください'
    if (Number.isNaN(form.value) || form.value < 0) next.value = '案件価値は0以上の数値で入力してください'
    
    // URLバリデーション
    if (!isUrl(form.websites.homepage)) next['websites.homepage'] = 'URL形式で入力してください'
    if (!isUrl(form.websites.other)) next['websites.other'] = 'URL形式で入力してください'
    
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit: React.FormEventHandler = (e) => {
    e.preventDefault()
    if (isLoading || !lead) return
    if (!validate()) return

    onSubmit(lead.id, {
      company: normalize(form.company),
      email: normalize(form.email),
      phone: normalize(form.phone),
      status: form.status,
      source: form.source,
      assignedTo: normalize(form.assignedTo),
      value: form.value || 0,
      notes: normalize(form.notes),
      nextAction: normalize(form.nextAction),
      firstActionDate: form.firstActionDate || new Date().toISOString(),
      snsAccounts: {
        instagram: normalize(form.snsAccounts.instagram),
        x: normalize(form.snsAccounts.x),
        tiktok: normalize(form.snsAccounts.tiktok),
        youtube: normalize(form.snsAccounts.youtube)
      },
      snsMetrics: {
        instagram: form.snsMetrics.instagram || 0,
        x: form.snsMetrics.x || 0,
        tiktok: form.snsMetrics.tiktok || 0,
        youtube: form.snsMetrics.youtube || 0
      },
      websites: {
        homepage: normalize(form.websites.homepage),
        other: normalize(form.websites.other)
      }
    })
  }

  const handleClose = () => {
    if (isLoading) return
    onClose()
  }

  if (!isOpen || !lead) return null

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
        aria-labelledby="edit-lead-title"
        className="relative top-10 mx-auto w-11/12 md:w-4/5 lg:w-3/4 xl:w-2/3 max-h-[90vh] rounded-xl bg-white shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー - 固定 */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-4">
          <h3 id="edit-lead-title" className="text-lg font-medium text-gray-900">
            リスト編集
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
            {/* 基本情報 */}
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                基本情報
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  会社名 <span className="text-red-500">*</span>
                </label>
                <input
                  ref={firstFieldRef}
                  type="text"
                  value={form.company}
                  onChange={(e) => setRoot('company', e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                    errors.company ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="株式会社サンプル"
                  disabled={isLoading}
                  aria-invalid={!!errors.company}
                  aria-describedby={errors.company ? 'err-company' : undefined}
                />
                {errors.company && <p id="err-company" className="mt-1 text-sm text-red-600">{errors.company}</p>}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  メールアドレス <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setRoot('email', e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                    errors.email ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="tanaka@sample.co.jp"
                  disabled={isLoading}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'err-email' : undefined}
                />
                {errors.email && <p id="err-email" className="mt-1 text-sm text-red-600">{errors.email}</p>}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">電話番号</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setRoot('phone', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="03-1234-5678"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* SNSアカウント情報 */}
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                SNSアカウント情報
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-pink-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                  Instagram
                </label>
                <input
                  type="text"
                  value={form.snsAccounts.instagram}
                  onChange={(e) => setSnsAccount('instagram', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="@username または username"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-black" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                  X (Twitter)
                </label>
                <input
                  type="text"
                  value={form.snsAccounts.x}
                  onChange={(e) => setSnsAccount('x', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="@username または username"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-black" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-.88-.05A6.33 6.33 0 0 0 4 15.53a6.34 6.34 0 0 0 10.3-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.23-.09z"/>
                  </svg>
                  TikTok
                </label>
                <input
                  type="text"
                  value={form.snsAccounts.tiktok}
                  onChange={(e) => setSnsAccount('tiktok', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="@username または username"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                  YouTube
                </label>
                <input
                  type="text"
                  value={form.snsAccounts.youtube}
                  onChange={(e) => setSnsAccount('youtube', e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="@username または username"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* SNSフォロワー数 */}
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                SNSフォロワー数
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-pink-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                  Instagram フォロワー数
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.snsMetrics.instagram || ''}
                  onChange={(e) => setSnsMetric('instagram', e.target.value === '' ? 0 : Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="10000"
                  min="0"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-black" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                  X (Twitter) フォロワー数
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.snsMetrics.x || ''}
                  onChange={(e) => setSnsMetric('x', e.target.value === '' ? 0 : Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="5000"
                  min="0"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-black" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-.88-.05A6.33 6.33 0 0 0 4 15.53a6.34 6.34 0 0 0 10.3-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.23-.09z"/>
                  </svg>
                  TikTok フォロワー数
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.snsMetrics.tiktok || ''}
                  onChange={(e) => setSnsMetric('tiktok', e.target.value === '' ? 0 : Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="20000"
                  min="0"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                  YouTube フォロワー数
                </label>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.snsMetrics.youtube || ''}
                  onChange={(e) => setSnsMetric('youtube', e.target.value === '' ? 0 : Number(e.target.value))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  placeholder="15000"
                  min="0"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* ウェブサイト情報 */}
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                ウェブサイト情報
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                  </svg>
                  ホームページ
                </label>
                <input
                  type="url"
                  value={form.websites.homepage}
                  onChange={(e) => setWebsite('homepage', e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                    errors['websites.homepage'] ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="https://example.com"
                  disabled={isLoading}
                  aria-invalid={!!errors['websites.homepage']}
                  aria-describedby={errors['websites.homepage'] ? 'err-websites-homepage' : undefined}
                />
                {errors['websites.homepage'] && (
                  <p id="err-websites-homepage" className="mt-1 text-sm text-red-600">
                    {errors['websites.homepage']}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  <svg className="inline-block h-4 w-4 mr-2 text-gray-500" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.94-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
                  </svg>
                  その他
                </label>
                <input
                  type="url"
                  value={form.websites.other}
                  onChange={(e) => setWebsite('other', e.target.value)}
                  className={`w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500 ${
                    errors['websites.other'] ? 'border-red-300' : 'border-gray-300'
                  }`}
                  placeholder="https://example.com"
                  disabled={isLoading}
                  aria-invalid={!!errors['websites.other']}
                  aria-describedby={errors['websites.other'] ? 'err-websites-other' : undefined}
                />
                {errors['websites.other'] && (
                  <p id="err-websites-other" className="mt-1 text-sm text-red-600">
                    {errors['websites.other']}
                  </p>
                )}
              </div>
            </div>

            {/* 営業情報 */}
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                営業情報
              </h4>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">ステータス</label>
                <select
                  value={form.status}
                  onChange={(e) => setRoot('status', e.target.value as LeadStatus)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  disabled={isLoading}
                >
                  {STATUS_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">タッチポイント</label>
                <select
                  value={form.source}
                  onChange={(e) => setRoot('source', e.target.value as (typeof SOURCE_OPTIONS)[number])}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                  disabled={isLoading}
                >
                  {SOURCE_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* 担当者・備考 */}
            <div className="mb-4">
              <h4 className="text-lg font-semibold text-gray-900 border-b border-gray-200 pb-2">
                担当者・備考
              </h4>
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">担当者</label>
              <input
                type="text"
                value={form.assignedTo}
                onChange={(e) => setRoot('assignedTo', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="担当者名（空欄の場合は作成者が担当）"
                disabled={isLoading}
              />
            </div>

            {/* 備考 */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">備考</label>
              <textarea
                value={form.notes}
                onChange={(e) => setRoot('notes', e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-red-500"
                placeholder="リードに関する追加情報や注意事項"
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
                    更新中…
                  </span>
                ) : (
                  'リストを更新'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
