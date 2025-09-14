'use client'

import React, { useState } from 'react'

interface FeedbackModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (feedback: FeedbackData) => void
  previousResult?: any
}

interface FeedbackData {
  previousResult?: any
  issues: string[]
  preferences: string[]
  additionalHints: string
  rating: number
}

const ISSUE_OPTIONS = [
  '投稿文が長すぎる',
  '投稿文が短すぎる',
  'ハッシュタグが適切でない',
  'トーンが合わない',
  '内容が具体的でない',
  '感情に訴えかける力が弱い',
  '商品・サービスの魅力が伝わらない',
  'ターゲットに刺さる内容でない',
  '投稿タイプに合っていない',
  'その他'
]

const PREFERENCE_OPTIONS = [
  'もっと親しみやすいトーン',
  'もっと具体的な内容',
  'もっと感情に訴えかける',
  'もっと商品の魅力を強調',
  'もっと短く簡潔に',
  'もっと詳しく説明',
  'もっとトレンドを取り入れる',
  'もっと個人的な体験を入れる',
  'もっと行動を促す内容',
  'その他'
]

export default function FeedbackModal({ isOpen, onClose, onSubmit, previousResult }: FeedbackModalProps) {
  const [feedback, setFeedback] = useState<FeedbackData>({
    previousResult,
    issues: [],
    preferences: [],
    additionalHints: '',
    rating: 3
  })

  const handleIssueChange = (issue: string) => {
    setFeedback(prev => ({
      ...prev,
      issues: prev.issues.includes(issue)
        ? prev.issues.filter(i => i !== issue)
        : [...prev.issues, issue]
    }))
  }

  const handlePreferenceChange = (preference: string) => {
    setFeedback(prev => ({
      ...prev,
      preferences: prev.preferences.includes(preference)
        ? prev.preferences.filter(p => p !== preference)
        : [...prev.preferences, preference]
    }))
  }

  const handleSubmit = () => {
    if (feedback.issues.length === 0 && feedback.preferences.length === 0 && !feedback.additionalHints.trim()) {
      alert('フィードバックを入力してください')
      return
    }
    onSubmit(feedback)
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* ヘッダー */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">
              🤔 フィードバックを教えてください
            </h2>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-100"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* 前回の結果プレビュー */}
          {previousResult && (
            <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
              <h3 className="font-medium text-slate-700 dark:text-slate-300 mb-2">前回の結果</h3>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                <p className="mb-2">{previousResult.text?.substring(0, 100)}...</p>
                <p className="text-xs text-slate-500">{previousResult.tags}</p>
              </div>
            </div>
          )}

          {/* 評価 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              全体的な評価（1-5点）
            </label>
            <div className="flex space-x-2">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  onClick={() => setFeedback(prev => ({ ...prev, rating }))}
                  className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                    feedback.rating >= rating
                      ? 'bg-[#ff8a15] text-white'
                      : 'bg-slate-200 dark:bg-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-500'
                  }`}
                >
                  {rating}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {feedback.rating === 1 && 'とても不満'}
              {feedback.rating === 2 && '不満'}
              {feedback.rating === 3 && '普通'}
              {feedback.rating === 4 && '満足'}
              {feedback.rating === 5 && 'とても満足'}
            </p>
          </div>

          {/* 気に入らなかった点 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              気に入らなかった点（複数選択可）
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ISSUE_OPTIONS.map((issue) => (
                <label key={issue} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={feedback.issues.includes(issue)}
                    onChange={() => handleIssueChange(issue)}
                    className="w-4 h-4 text-[#ff8a15] border-slate-300 rounded focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm text-slate-600 dark:text-slate-300">{issue}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 希望する要素 */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              希望する要素（複数選択可）
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PREFERENCE_OPTIONS.map((preference) => (
                <label key={preference} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={feedback.preferences.includes(preference)}
                    onChange={() => handlePreferenceChange(preference)}
                    className="w-4 h-4 text-[#ff8a15] border-slate-300 rounded focus:ring-[#ff8a15]"
                  />
                  <span className="text-sm text-slate-600 dark:text-slate-300">{preference}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 追加のヒント */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              追加のヒントや要望
            </label>
            <textarea
              value={feedback.additionalHints}
              onChange={(e) => setFeedback(prev => ({ ...prev, additionalHints: e.target.value }))}
              placeholder="例：もっと若い世代向けに、もっとビジネス向けに、など"
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              rows={3}
            />
          </div>

          {/* ボタン */}
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
            >
              キャンセル
            </button>
            <button
              onClick={handleSubmit}
              className="px-6 py-2 bg-[#ff8a15] hover:bg-orange-600 text-white rounded-md transition-colors flex items-center space-x-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>再生成する</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
