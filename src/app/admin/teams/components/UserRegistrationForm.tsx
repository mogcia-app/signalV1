'use client'

import React, { useState } from 'react'
import { UserRegistration } from '../types'
import { SNS_OPTIONS, PLAN_LABELS, USAGE_LABELS } from '../constants'

interface UserRegistrationFormProps {
  formData: UserRegistration
  setFormData: (data: UserRegistration) => void
  isLoading: boolean
  error: string
  success: string
  onSubmit: (e: React.FormEvent) => void
  onGeneratePassword: () => void
}

export default function UserRegistrationForm({
  formData,
  setFormData,
  isLoading,
  error,
  success,
  onSubmit,
  onGeneratePassword
}: UserRegistrationFormProps) {
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  const handleSNSChange = (sns: 'instagram' | 'x' | 'tiktok' | 'youtube', checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      sns: checked 
        ? [...prev.sns, sns]
        : prev.sns.filter(s => s !== sns)
    }))
  }

  const handleTeamInfoChange = (field: string, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      teamInfo: {
        ...prev.teamInfo,
        [field]: value
      } as any
    }))
  }

  const handleAIProfileChange = (sns: 'instagram' | 'x' | 'tiktok' | 'youtube', field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      aiProfiles: {
        ...prev.aiProfiles,
        [sns]: {
          ...prev.aiProfiles[sns],
          [field]: value
        }
      }
    }))
  }

  return (
    <div className="space-y-8">
      {/* 基本情報 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          基本情報
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              メールアドレス <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
              placeholder="user@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              表示名 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="displayName"
              value={formData.displayName}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
              placeholder="山田太郎"
            />
          </div>
        </div>
      </div>

      {/* 利用形態 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          利用形態
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              プラン <span className="text-red-500">*</span>
            </label>
            <select
              name="plan"
              value={formData.plan}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
            >
              <option value="trial">{PLAN_LABELS.trial}</option>
              <option value="annual">{PLAN_LABELS.annual}</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              利用形態 <span className="text-red-500">*</span>
            </label>
            <select
              name="usage"
              value={formData.usage}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
            >
              <option value="solo">{USAGE_LABELS.solo}</option>
              <option value="team">{USAGE_LABELS.team}</option>
            </select>
          </div>
        </div>
      </div>

      {/* SNS選択 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          SNS契約 <span className="text-red-500">*</span>
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {SNS_OPTIONS.map((option) => (
            <label key={option.value} className="flex items-center space-x-3 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.sns.includes(option.value as any)}
                onChange={(e) => handleSNSChange(option.value as any, e.target.checked)}
                className="w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500 dark:focus:ring-red-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* チーム情報（チーム利用の場合） */}
      {formData.usage === 'team' && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            チーム情報
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                チーム名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.teamInfo?.teamName || ''}
                onChange={(e) => handleTeamInfoChange('teamName', e.target.value)}
                required
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                placeholder="株式会社サンプル"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                チームサイズ <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={formData.teamInfo?.teamSize || ''}
                onChange={(e) => handleTeamInfoChange('teamSize', parseInt(e.target.value))}
                required
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                placeholder="5"
              />
            </div>
          </div>
        </div>
      )}

      {/* AI設定 */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          AI基本情報
        </h3>
        <div className="space-y-6">
          {formData.sns.map((sns) => (
            <div key={sns} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 dark:text-white mb-4">
                {SNS_OPTIONS.find(opt => opt.value === sns)?.label} 設定
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    事業タイプ
                  </label>
                  <input
                    type="text"
                    value={formData.aiProfiles[sns]?.businessType || ''}
                    onChange={(e) => handleAIProfileChange(sns, 'businessType', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    placeholder="ECサイト、サービス業など"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    ターゲット層
                  </label>
                  <input
                    type="text"
                    value={formData.aiProfiles[sns]?.targetAudience || ''}
                    onChange={(e) => handleAIProfileChange(sns, 'targetAudience', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    placeholder="20-30代女性、ビジネスパーソンなど"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    コンテンツ戦略
                  </label>
                  <textarea
                    value={formData.aiProfiles[sns]?.contentStrategy || ''}
                    onChange={(e) => handleAIProfileChange(sns, 'contentStrategy', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    placeholder="どのようなコンテンツを投稿したいか"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    課題・悩み
                  </label>
                  <textarea
                    value={formData.aiProfiles[sns]?.painPoints || ''}
                    onChange={(e) => handleAIProfileChange(sns, 'painPoints', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    placeholder="現在抱えている課題や悩み"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    チーム構成
                  </label>
                  <input
                    type="text"
                    value={formData.aiProfiles[sns]?.teamStructure || ''}
                    onChange={(e) => handleAIProfileChange(sns, 'teamStructure', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    placeholder="マーケター1名、デザイナー1名など"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    目標
                  </label>
                  <textarea
                    value={formData.aiProfiles[sns]?.goals || ''}
                    onChange={(e) => handleAIProfileChange(sns, 'goals', e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    placeholder="フォロワー数増加、売上向上など"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* エラー・成功メッセージ */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-800 dark:text-red-200">{error}</p>
            </div>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-green-800 dark:text-green-200 whitespace-pre-line">{success}</p>
            </div>
          </div>
        </div>
      )}

      {/* 送信ボタン */}
      <div className="flex justify-end space-x-4">
        <button
          type="button"
          onClick={onGeneratePassword}
          className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium transition-colors duration-200"
        >
          パスワード生成
        </button>
        <button
          type="submit"
          disabled={isLoading}
          className="px-8 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? '登録中...' : '利用者を登録'}
        </button>
      </div>
    </div>
  )
}
