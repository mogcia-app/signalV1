'use client'

import React, { memo, useMemo } from 'react'
import { validatePassword, getPasswordStrength, ADMIN_PASSWORD_POLICY } from '@/lib/security/passwordPolicy'

interface PasswordStrengthMeterProps {
  password: string
  userInfo?: { email?: string; displayName?: string }
  showSuggestions?: boolean
  className?: string
}

function PasswordStrengthMeterComponent({
  password,
  userInfo,
  showSuggestions = true,
  className = ''
}: PasswordStrengthMeterProps) {
  
  const validation = useMemo(() => {
    if (!password) return null
    return validatePassword(password, ADMIN_PASSWORD_POLICY, userInfo)
  }, [password, userInfo])

  const strength = useMemo(() => {
    if (!validation) return null
    return getPasswordStrength(validation.score)
  }, [validation])

  if (!password || !validation) {
    return null
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* 強度バー */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            パスワード強度
          </span>
          <span className={`text-sm font-semibold ${strength.color}`}>
            {strength.label}
          </span>
        </div>
        
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all duration-300 ${
              validation.score < 20 ? 'bg-red-500' :
              validation.score < 40 ? 'bg-orange-500' :
              validation.score < 60 ? 'bg-yellow-500' :
              validation.score < 80 ? 'bg-blue-500' :
              'bg-green-500'
            }`}
            style={{ width: `${Math.max(5, validation.score)}%` }}
          />
        </div>
        
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {validation.score}/100
        </div>
      </div>

      {/* エラーメッセージ */}
      {validation.errors.length > 0 && (
        <div className="space-y-1">
          {validation.errors.map((error, index) => (
            <div key={index} className="flex items-center text-sm text-red-600 dark:text-red-400">
              <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              {error}
            </div>
          ))}
        </div>
      )}

      {/* 警告メッセージ */}
      {validation.warnings.length > 0 && (
        <div className="space-y-1">
          {validation.warnings.map((warning, index) => (
            <div key={index} className="flex items-center text-sm text-yellow-600 dark:text-yellow-400">
              <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {warning}
            </div>
          ))}
        </div>
      )}

      {/* 提案メッセージ */}
      {showSuggestions && validation.suggestions.length > 0 && (
        <div className="space-y-1">
          <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
            改善提案:
          </div>
          {validation.suggestions.map((suggestion, index) => (
            <div key={index} className="flex items-center text-sm text-blue-600 dark:text-blue-400">
              <svg className="w-4 h-4 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              {suggestion}
            </div>
          ))}
        </div>
      )}

      {/* パスワード要件 */}
      <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <div>パスワード要件:</div>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>最低{ADMIN_PASSWORD_POLICY.minLength}文字以上</li>
          <li>大文字と小文字を含む</li>
          <li>数字を含む</li>
          <li>特殊文字を含む</li>
          <li>一般的なパスワードは使用不可</li>
        </ul>
      </div>
    </div>
  )
}

export const PasswordStrengthMeter = memo(PasswordStrengthMeterComponent)
