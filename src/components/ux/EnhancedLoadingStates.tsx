'use client'

import React, { useState, useEffect } from 'react'

export interface LoadingState {
  isLoading: boolean
  progress?: number
  message?: string
  subMessage?: string
  showSpinner?: boolean
  showProgress?: boolean
  showMessage?: boolean
  showSubMessage?: boolean
}

interface EnhancedLoadingProps {
  state: LoadingState
  className?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'default' | 'overlay' | 'inline' | 'skeleton'
  animated?: boolean
}

export function EnhancedLoading({
  state,
  className = '',
  size = 'md',
  variant = 'default',
  animated = true
}: EnhancedLoadingProps) {
  const [displayProgress, setDisplayProgress] = useState(0)

  // プログレスバーのアニメーション
  useEffect(() => {
    if (state.progress !== undefined) {
      const timer = setTimeout(() => {
        setDisplayProgress(state.progress!)
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [state.progress])

  const getSizeClasses = () => {
    switch (size) {
      case 'sm': return 'w-4 h-4'
      case 'md': return 'w-6 h-6'
      case 'lg': return 'w-8 h-8'
      case 'xl': return 'w-12 h-12'
      default: return 'w-6 h-6'
    }
  }

  const getContainerClasses = () => {
    const baseClasses = 'flex flex-col items-center justify-center space-y-3'
    
    switch (variant) {
      case 'overlay':
        return `${baseClasses} fixed inset-0 bg-black bg-opacity-50 z-50`
      case 'inline':
        return `${baseClasses} p-4`
      case 'skeleton':
        return `${baseClasses} p-4 bg-gray-100 dark:bg-gray-800 rounded-lg`
      default:
        return `${baseClasses} p-8`
    }
  }

  if (!state.isLoading) return null

  return (
    <div className={`${getContainerClasses()} ${className}`}>
      {/* スピナー */}
      {state.showSpinner !== false && (
        <div className="relative">
          <div className={`${getSizeClasses()} border-4 border-gray-200 dark:border-gray-700 rounded-full animate-spin`}>
            <div className="absolute top-0 left-0 w-full h-full border-4 border-transparent border-t-red-600 rounded-full"></div>
          </div>
        </div>
      )}

      {/* プログレスバー */}
      {state.showProgress && state.progress !== undefined && (
        <div className="w-full max-w-xs">
          <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-1">
            <span>読み込み中</span>
            <span>{Math.round(displayProgress)}%</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
            <div
              className="bg-red-600 h-2 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${displayProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* メインメッセージ */}
      {state.showMessage !== false && state.message && (
        <div className="text-center">
          <p className="text-lg font-medium text-gray-900 dark:text-white">
            {state.message}
          </p>
        </div>
      )}

      {/* サブメッセージ */}
      {state.showSubMessage && state.subMessage && (
        <div className="text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {state.subMessage}
          </p>
        </div>
      )}

      {/* アニメーション効果 */}
      {animated && (
        <div className="flex space-x-1">
          <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce"></div>
          <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
          <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
        </div>
      )}
    </div>
  )
}

// スケルトンローディング
interface SkeletonLoadingProps {
  lines?: number
  className?: string
  animated?: boolean
}

export function SkeletonLoading({ lines = 3, className = '', animated = true }: SkeletonLoadingProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({ length: lines }).map((_, index) => (
        <div
          key={index}
          className={`h-4 bg-gray-200 dark:bg-gray-700 rounded ${
            animated ? 'animate-pulse' : ''
          }`}
          style={{
            width: `${Math.random() * 40 + 60}%`
          }}
        />
      ))}
    </div>
  )
}

// テーブルスケルトン
interface TableSkeletonProps {
  rows?: number
  columns?: number
  className?: string
}

export function TableSkeleton({ rows = 5, columns = 4, className = '' }: TableSkeletonProps) {
  return (
    <div className={`space-y-3 ${className}`}>
      {/* ヘッダー */}
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
        {Array.from({ length: columns }).map((_, index) => (
          <div key={index} className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
        ))}
      </div>
      
      {/* 行 */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div key={rowIndex} className="grid gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 1fr)` }}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <div
              key={colIndex}
              className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"
              style={{
                width: `${Math.random() * 30 + 70}%`
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

// カードスケルトン
interface CardSkeletonProps {
  className?: string
  showImage?: boolean
  showActions?: boolean
}

export function CardSkeleton({ className = '', showImage = true, showActions = true }: CardSkeletonProps) {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 ${className}`}>
      {showImage && (
        <div className="w-full h-48 bg-gray-200 dark:bg-gray-700 rounded-lg mb-4 animate-pulse" />
      )}
      
      <div className="space-y-3">
        <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-3/4" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-full" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-2/3" />
      </div>
      
      {showActions && (
        <div className="flex justify-end space-x-2 mt-4">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16" />
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-16" />
        </div>
      )}
    </div>
  )
}

// プログレッシブローディング
interface ProgressiveLoadingProps {
  steps: Array<{
    id: string
    label: string
    completed: boolean
    current: boolean
  }>
  className?: string
}

export function ProgressiveLoading({ steps, className = '' }: ProgressiveLoadingProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center space-x-3">
          {/* ステップインジケーター */}
          <div className="flex-shrink-0">
            {step.completed ? (
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </div>
            ) : step.current ? (
              <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <div className="w-8 h-8 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {index + 1}
                </span>
              </div>
            )}
          </div>
          
          {/* ステップラベル */}
          <div className="flex-1">
            <p className={`text-sm font-medium ${
              step.completed 
                ? 'text-green-600 dark:text-green-400' 
                : step.current 
                  ? 'text-red-600 dark:text-red-400' 
                  : 'text-gray-500 dark:text-gray-400'
            }`}>
              {step.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ローディング状態の管理フック
export function useLoadingState(initialState: LoadingState = { isLoading: false }) {
  const [state, setState] = useState<LoadingState>(initialState)

  const setLoading = useCallback((isLoading: boolean, options?: Partial<LoadingState>) => {
    setState(prev => ({
      ...prev,
      isLoading,
      ...options
    }))
  }, [])

  const setProgress = useCallback((progress: number, message?: string) => {
    setState(prev => ({
      ...prev,
      progress,
      message: message || prev.message
    }))
  }, [])

  const setMessage = useCallback((message: string, subMessage?: string) => {
    setState(prev => ({
      ...prev,
      message,
      subMessage: subMessage || prev.subMessage
    }))
  }, [])

  const reset = useCallback(() => {
    setState({ isLoading: false })
  }, [])

  return {
    state,
    setLoading,
    setProgress,
    setMessage,
    reset
  }
}
