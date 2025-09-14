'use client'

import React, { forwardRef, useCallback, useRef, useEffect, useState } from 'react'
import { accessibilityHelpers, ScreenReaderManager } from '@/lib/accessibility/accessibilityUtils'

interface AccessibleFormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  title: string
  description?: string
  showProgress?: boolean
  announceChanges?: boolean
  validateOnChange?: boolean
  errorAnnouncement?: boolean
}

interface FormFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  description?: string
  error?: string
  required?: boolean
  helpText?: string
  showCharacterCount?: boolean
  maxLength?: number
}

const AccessibleForm = forwardRef<HTMLFormElement, AccessibleFormProps>(
  ({
    title,
    description,
    showProgress = false,
    announceChanges = true,
    validateOnChange = true,
    errorAnnouncement = true,
    children,
    className = '',
    onSubmit,
    ...props
  }, ref) => {
    const formRef = useRef<HTMLFormElement>(null)
    const actualRef = (ref || formRef) as React.RefObject<HTMLFormElement>
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const [fieldCount, setFieldCount] = useState(0)
    const [completedFields, setCompletedFields] = useState(0)

    // フォームの状態を監視
    useEffect(() => {
      if (!actualRef.current) return

      const form = actualRef.current
      const fields = form.querySelectorAll('input, select, textarea')
      setFieldCount(fields.length)

      const updateProgress = () => {
        const completed = Array.from(fields).filter(field => {
          const input = field as HTMLInputElement
          return input.value.trim() !== '' && input.checkValidity()
        }).length
        setCompletedFields(completed)
      }

      // 初期状態の更新
      updateProgress()

      // フィールド変更時の監視
      const handleFieldChange = () => {
        updateProgress()
        
        if (announceChanges) {
          const screenReader = ScreenReaderManager.getInstance()
          screenReader.announceFormState(form)
        }
      }

      fields.forEach(field => {
        field.addEventListener('input', handleFieldChange)
        field.addEventListener('change', handleFieldChange)
        field.addEventListener('blur', handleFieldChange)
      })

      return () => {
        fields.forEach(field => {
          field.removeEventListener('input', handleFieldChange)
          field.removeEventListener('change', handleFieldChange)
          field.removeEventListener('blur', handleFieldChange)
        })
      }
    }, [announceChanges, actualRef])

    // フォーム送信の処理
    const handleSubmit = useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      setIsSubmitting(true)

      try {
        // バリデーション
        if (validateOnChange) {
          const form = e.currentTarget
          const formData = new FormData(form)
          const newErrors: Record<string, string> = {}

          // 各フィールドのバリデーション
          Array.from(form.elements).forEach((element) => {
            if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) {
              if (element.hasAttribute('required') && !element.value.trim()) {
                newErrors[element.name] = `${element.getAttribute('aria-label') || element.name}は必須です`
              }
            }
          })

          if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            if (errorAnnouncement) {
              accessibilityHelpers.announce('フォームにエラーがあります。入力内容を確認してください', 'assertive')
            }
            return
          }
        }

        await onSubmit?.(e)
        setErrors({})
        accessibilityHelpers.announce('フォームが正常に送信されました', 'polite')
      } catch (error) {
        accessibilityHelpers.announce('フォームの送信に失敗しました', 'assertive')
      } finally {
        setIsSubmitting(false)
      }
    }, [validateOnChange, errorAnnouncement, onSubmit])

    // エラーのクリア
    const clearError = useCallback((fieldName: string) => {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[fieldName]
        return newErrors
      })
    }, [])

    // 進捗率の計算
    const progressPercentage = fieldCount > 0 ? (completedFields / fieldCount) * 100 : 0

    return (
      <form
        ref={actualRef}
        className={`space-y-6 ${className}`}
        onSubmit={handleSubmit}
        aria-labelledby="form-title"
        aria-describedby={description ? "form-description" : undefined}
        {...props}
      >
        {/* フォームヘッダー */}
        <div className="space-y-2">
          <h2 id="form-title" className="text-2xl font-bold text-gray-900 dark:text-white">
            {title}
          </h2>
          {description && (
            <p id="form-description" className="text-gray-600 dark:text-gray-400">
              {description}
            </p>
          )}
        </div>

        {/* 進捗表示 */}
        {showProgress && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
              <span>進捗</span>
              <span>{completedFields}/{fieldCount} 項目完了</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-red-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
                role="progressbar"
                aria-valuenow={progressPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`フォーム進捗: ${Math.round(progressPercentage)}%`}
              />
            </div>
          </div>
        )}

        {/* エラー表示 */}
        {Object.keys(errors).length > 0 && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                  入力エラーがあります
                </h3>
                <div className="mt-2 text-sm text-red-700 dark:text-red-300">
                  <ul className="list-disc list-inside space-y-1">
                    {Object.entries(errors).map(([field, error]) => (
                      <li key={field}>{error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* フォームフィールド */}
        <div className="space-y-4">
          {React.Children.map(children, (child) => {
            if (React.isValidElement<FormFieldProps>(child)) {
              return React.cloneElement(child, {
                error: errors[child.props.name || ''],
                onErrorClear: () => clearError(child.props.name || '')
              })
            }
            return child
          })}
        </div>

        {/* 送信ボタン */}
        <div className="flex justify-end space-x-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-describedby="submit-description"
          >
            {isSubmitting ? '送信中...' : '送信'}
          </button>
          <div id="submit-description" className="sr-only">
            {isSubmitting ? 'フォームを送信中です' : 'フォームを送信します'}
          </div>
        </div>
      </form>
    )
  }
)

AccessibleForm.displayName = 'AccessibleForm'

// フォームフィールドコンポーネント
export const AccessibleFormField = forwardRef<HTMLInputElement, FormFieldProps>(
  ({
    label,
    description,
    error,
    required = false,
    helpText,
    showCharacterCount = false,
    maxLength,
    className = '',
    onErrorClear,
    ...props
  }, ref) => {
    const [characterCount, setCharacterCount] = useState(0)
    const fieldId = props.id || `field-${Math.random().toString(36).substr(2, 9)}`
    const errorId = `${fieldId}-error`
    const descriptionId = `${fieldId}-description`

    // 文字数カウント
    useEffect(() => {
      if (showCharacterCount && maxLength) {
        setCharacterCount(props.value?.toString().length || 0)
      }
    }, [props.value, showCharacterCount, maxLength])

    const handleInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      if (showCharacterCount && maxLength) {
        setCharacterCount(e.target.value.length)
      }
      props.onInput?.(e)
    }, [props.onInput, showCharacterCount, maxLength])

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      if (error && onErrorClear) {
        onErrorClear()
      }
      props.onChange?.(e)
    }, [error, onErrorClear, props.onChange])

    return (
      <div className="space-y-2">
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-gray-700 dark:text-gray-300"
        >
          {label}
          {required && <span className="text-red-500 ml-1" aria-label="必須">*</span>}
        </label>

        {description && (
          <p id={descriptionId} className="text-sm text-gray-500 dark:text-gray-400">
            {description}
          </p>
        )}

        <div className="relative">
          <input
            ref={ref}
            id={fieldId}
            className={`
              w-full px-3 py-2 border rounded-lg
              focus:ring-2 focus:ring-red-500 focus:border-red-500
              dark:bg-gray-700 dark:text-white dark:border-gray-600
              ${error ? 'border-red-500' : 'border-gray-300 dark:border-gray-600'}
              ${className}
            `.trim()}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={[
              description ? descriptionId : undefined,
              error ? errorId : undefined,
              helpText ? `${fieldId}-help` : undefined
            ].filter(Boolean).join(' ')}
            maxLength={maxLength}
            onInput={handleInput}
            onChange={handleChange}
            {...props}
          />

          {showCharacterCount && maxLength && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-500">
              {characterCount}/{maxLength}
            </div>
          )}
        </div>

        {helpText && (
          <p id={`${fieldId}-help`} className="text-sm text-gray-500 dark:text-gray-400">
            {helpText}
          </p>
        )}

        {error && (
          <p id={errorId} className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }
)

AccessibleFormField.displayName = 'AccessibleFormField'

export default AccessibleForm
