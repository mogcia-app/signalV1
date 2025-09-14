'use client'

import React, { forwardRef, useCallback, useRef, useEffect } from 'react'
import { accessibilityHelpers } from '@/lib/accessibility/accessibilityUtils'

interface AccessibleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  loadingText?: string
  icon?: React.ReactNode
  iconPosition?: 'left' | 'right'
  fullWidth?: boolean
  announceOnClick?: boolean
  announceText?: string
  keyboardShortcut?: string
  description?: string
}

const AccessibleButton = forwardRef<HTMLButtonElement, AccessibleButtonProps>(
  ({
    variant = 'primary',
    size = 'md',
    loading = false,
    loadingText = '読み込み中...',
    icon,
    iconPosition = 'left',
    fullWidth = false,
    announceOnClick = false,
    announceText,
    keyboardShortcut,
    description,
    children,
    className = '',
    disabled,
    onClick,
    ...props
  }, ref) => {
    const buttonRef = useRef<HTMLButtonElement>(null)
    const actualRef = (ref || buttonRef) as React.RefObject<HTMLButtonElement>

    // キーボードショートカットの処理
    useEffect(() => {
      if (!keyboardShortcut) return

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.ctrlKey && e.key === keyboardShortcut) {
          e.preventDefault()
          actualRef.current?.click()
        }
      }

      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }, [keyboardShortcut, actualRef])

    // クリックハンドラー
    const handleClick = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
      if (loading || disabled) return

      // アナウンスメント
      if (announceOnClick) {
        const message = announceText || (typeof children === 'string' ? children : 'ボタンがクリックされました')
        accessibilityHelpers.announce(message, 'polite')
      }

      onClick?.(e)
    }, [loading, disabled, announceOnClick, announceText, children, onClick])

    // キーボードイベントの処理
    const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        handleClick(e as any)
      }
    }, [handleClick])

    // スタイルクラスの生成
    const getVariantClasses = () => {
      switch (variant) {
        case 'primary':
          return 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500'
        case 'secondary':
          return 'bg-gray-200 hover:bg-gray-300 text-gray-900 focus:ring-gray-500'
        case 'danger':
          return 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500'
        case 'ghost':
          return 'bg-transparent hover:bg-gray-100 text-gray-700 focus:ring-gray-500'
        default:
          return 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500'
      }
    }

    const getSizeClasses = () => {
      switch (size) {
        case 'sm':
          return 'px-3 py-1.5 text-sm'
        case 'md':
          return 'px-4 py-2 text-sm'
        case 'lg':
          return 'px-6 py-3 text-base'
        default:
          return 'px-4 py-2 text-sm'
      }
    }

    const baseClasses = `
      inline-flex items-center justify-center
      font-medium rounded-lg
      transition-all duration-200
      focus:outline-none focus:ring-2 focus:ring-offset-2
      disabled:opacity-50 disabled:cursor-not-allowed
      ${fullWidth ? 'w-full' : ''}
      ${getVariantClasses()}
      ${getSizeClasses()}
      ${className}
    `.trim()

    // ARIA属性の設定
    const ariaAttributes = {
      'aria-disabled': loading || disabled,
      'aria-busy': loading,
      'aria-describedby': description ? `${props.id || 'button'}-description` : undefined,
      'aria-keyshortcuts': keyboardShortcut ? `Ctrl+${keyboardShortcut}` : undefined
    }

    return (
      <>
        <button
          ref={actualRef}
          type="button"
          className={baseClasses}
          disabled={loading || disabled}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          {...ariaAttributes}
          {...props}
        >
          {loading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              {loadingText}
            </>
          ) : (
            <>
              {icon && iconPosition === 'left' && (
                <span className="mr-2" aria-hidden="true">
                  {icon}
                </span>
              )}
              {children}
              {icon && iconPosition === 'right' && (
                <span className="ml-2" aria-hidden="true">
                  {icon}
                </span>
              )}
            </>
          )}
        </button>

        {/* 説明テキスト */}
        {description && (
          <div
            id={`${props.id || 'button'}-description`}
            className="sr-only"
          >
            {description}
          </div>
        )}

        {/* キーボードショートカットの説明 */}
        {keyboardShortcut && (
          <div className="sr-only">
            キーボードショートカット: Ctrl+{keyboardShortcut}
          </div>
        )}
      </>
    )
  }
)

AccessibleButton.displayName = 'AccessibleButton'

export default AccessibleButton
