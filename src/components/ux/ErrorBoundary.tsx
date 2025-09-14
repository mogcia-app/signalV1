'use client'

import React, { Component, ErrorInfo, ReactNode } from 'react'
import { errorTracker } from '@/lib/monitoring/errorTracker'

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
  errorInfo: ErrorInfo | null
  errorId: string | null
}

interface ErrorBoundaryProps {
  children: ReactNode
  fallback?: ReactNode
  onError?: (error: Error, errorInfo: ErrorInfo) => void
  showDetails?: boolean
  className?: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null
    }
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      error
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const errorId = errorTracker.trackCustomError(
      error.message,
      'javascript',
      'high',
      {
        componentStack: errorInfo.componentStack,
        errorBoundary: true
      }
    )

    this.setState({
      error,
      errorInfo,
      errorId
    })

    // カスタムエラーハンドラーを呼び出し
    this.props.onError?.(error, errorInfo)
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null
    })
  }

  handleReportError = () => {
    if (this.state.errorId) {
      // エラーレポートを送信
      console.log('Error reported:', this.state.errorId)
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className={`min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 ${this.props.className || ''}`}>
          <div className="max-w-md w-full bg-white dark:bg-gray-800 shadow-lg rounded-lg p-6">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                <svg className="h-8 w-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.732-.833-2.5 0L4.268 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  エラーが発生しました
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  申し訳ございません。予期しないエラーが発生しました。
                </p>
              </div>
            </div>

            {this.props.showDetails && this.state.error && (
              <div className="mb-4 p-3 bg-gray-100 dark:bg-gray-700 rounded-md">
                <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                  エラー詳細
                </h4>
                <pre className="text-xs text-gray-600 dark:text-gray-400 overflow-auto">
                  {this.state.error.message}
                  {this.state.error.stack && `\n\n${this.state.error.stack}`}
                </pre>
              </div>
            )}

            <div className="flex space-x-3">
              <button
                onClick={this.handleRetry}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              >
                再試行
              </button>
              <button
                onClick={this.handleReportError}
                className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-300 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                エラーを報告
              </button>
            </div>

            {this.state.errorId && (
              <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 text-center">
                エラーID: {this.state.errorId}
              </p>
            )}
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

// エラーハンドリング用のフック
export function useErrorHandler() {
  const handleError = React.useCallback((error: Error, context?: string) => {
    errorTracker.trackCustomError(
      error.message,
      'javascript',
      'high',
      {
        context,
        stack: error.stack
      }
    )
  }, [])

  const handleAsyncError = React.useCallback((error: Error, context?: string) => {
    errorTracker.trackCustomError(
      error.message,
      'javascript',
      'high',
      {
        context,
        stack: error.stack,
        async: true
      }
    )
  }, [])

  return {
    handleError,
    handleAsyncError
  }
}

// エラーメッセージコンポーネント
interface ErrorMessageProps {
  error: Error | string
  context?: string
  className?: string
  showDetails?: boolean
  onRetry?: () => void
}

export function ErrorMessage({
  error,
  context,
  className = '',
  showDetails = false,
  onRetry
}: ErrorMessageProps) {
  const errorMessage = typeof error === 'string' ? error : error.message
  const errorStack = typeof error === 'object' ? error.stack : undefined

  return (
    <div className={`bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 ${className}`}>
      <div className="flex">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
            {context ? `${context}: ${errorMessage}` : errorMessage}
          </h3>
          {showDetails && errorStack && (
            <div className="mt-2 text-sm text-red-700 dark:text-red-300">
              <details>
                <summary className="cursor-pointer hover:text-red-900 dark:hover:text-red-100">
                  詳細を表示
                </summary>
                <pre className="mt-2 whitespace-pre-wrap text-xs">
                  {errorStack}
                </pre>
              </details>
            </div>
          )}
          {onRetry && (
            <div className="mt-3">
              <button
                onClick={onRetry}
                className="text-sm font-medium text-red-800 dark:text-red-200 hover:text-red-900 dark:hover:text-red-100"
              >
                再試行
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ネットワークエラーハンドリング
export function useNetworkErrorHandler() {
  const handleNetworkError = React.useCallback((error: Error, endpoint: string) => {
    errorTracker.trackApiError(
      endpoint,
      0,
      error.message,
      {
        networkError: true,
        endpoint
      }
    )
  }, [])

  const handleApiError = React.useCallback((status: number, message: string, endpoint: string) => {
    errorTracker.trackApiError(endpoint, status, message)
  }, [])

  return {
    handleNetworkError,
    handleApiError
  }
}

// バリデーションエラーハンドリング
export function useValidationErrorHandler() {
  const handleValidationError = React.useCallback((field: string, value: any, rule: string) => {
    errorTracker.trackValidationError(field, value, rule)
  }, [])

  return {
    handleValidationError
  }
}
