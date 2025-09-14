// 共通エラーハンドリングユーティリティ

export interface AppError {
  code: string
  message: string
  details?: any
  statusCode: number
}

export class ValidationError extends Error implements AppError {
  public code: string
  public statusCode: number
  public details?: any

  constructor(message: string, details?: any) {
    super(message)
    this.name = 'ValidationError'
    this.code = 'VALIDATION_ERROR'
    this.statusCode = 400
    this.details = details
  }
}

export class AuthenticationError extends Error implements AppError {
  public code: string
  public statusCode: number

  constructor(message: string = '認証が必要です') {
    super(message)
    this.name = 'AuthenticationError'
    this.code = 'AUTHENTICATION_ERROR'
    this.statusCode = 401
  }
}

export class AuthorizationError extends Error implements AppError {
  public code: string
  public statusCode: number

  constructor(message: string = '権限が不足しています') {
    super(message)
    this.name = 'AuthorizationError'
    this.code = 'AUTHORIZATION_ERROR'
    this.statusCode = 403
  }
}

export class NotFoundError extends Error implements AppError {
  public code: string
  public statusCode: number

  constructor(resource: string = 'リソース') {
    super(`${resource}が見つかりません`)
    this.name = 'NotFoundError'
    this.code = 'NOT_FOUND'
    this.statusCode = 404
  }
}

export class ConflictError extends Error implements AppError {
  public code: string
  public statusCode: number

  constructor(message: string = 'リソースが競合しています') {
    super(message)
    this.name = 'ConflictError'
    this.code = 'CONFLICT'
    this.statusCode = 409
  }
}

export class RateLimitError extends Error implements AppError {
  public code: string
  public statusCode: number

  constructor(message: string = 'リクエストが多すぎます') {
    super(message)
    this.name = 'RateLimitError'
    this.code = 'RATE_LIMIT_EXCEEDED'
    this.statusCode = 429
  }
}

export class InternalServerError extends Error implements AppError {
  public code: string
  public statusCode: number

  constructor(message: string = '内部サーバーエラーが発生しました') {
    super(message)
    this.name = 'InternalServerError'
    this.code = 'INTERNAL_SERVER_ERROR'
    this.statusCode = 500
  }
}

// エラーレスポンスの作成
export function createErrorResponse(error: AppError | Error) {
  if ('code' in error && 'statusCode' in error) {
    const appError = error as AppError
    return {
      error: {
        code: appError.code,
        message: appError.message,
        details: appError.details,
      },
      statusCode: appError.statusCode,
    }
  }

  // 一般的なErrorオブジェクトの場合
  return {
    error: {
      code: 'UNKNOWN_ERROR',
      message: error.message || '予期しないエラーが発生しました',
    },
    statusCode: 500,
  }
}

// エラーログの記録
export function logError(error: AppError | Error, context?: string) {
  const timestamp = new Date().toISOString()
  const errorInfo = {
    timestamp,
    name: error.name,
    message: error.message,
    stack: error.stack,
    context,
  }

  if ('code' in error && 'statusCode' in error) {
    const appError = error as AppError
    errorInfo['code'] = appError.code
    errorInfo['statusCode'] = appError.statusCode
    errorInfo['details'] = appError.details
  }

  console.error('Application Error:', errorInfo)
  return errorInfo
}

// エラーハンドラーの作成
export function createErrorHandler() {
  return function handleError(error: unknown): AppError {
    if (error instanceof Error) {
      // 既知のエラータイプ
      if (error instanceof ValidationError ||
          error instanceof AuthenticationError ||
          error instanceof AuthorizationError ||
          error instanceof NotFoundError ||
          error instanceof ConflictError ||
          error instanceof RateLimitError ||
          error instanceof InternalServerError) {
        return error
      }

      // 一般的なErrorオブジェクト
      return new InternalServerError(error.message)
    }

    // 未知のエラー
    if (typeof error === 'string') {
      return new InternalServerError(error)
    }

    if (error && typeof error === 'object' && 'message' in error) {
      return new InternalServerError(String(error.message))
    }

    return new InternalServerError('予期しないエラーが発生しました')
  }
}

// エラーレスポンスの作成（Next.js用）
export function createNextErrorResponse(error: AppError | Error) {
  const errorResponse = createErrorResponse(error)
  const { statusCode, ...responseBody } = errorResponse

  return {
    status: statusCode,
    body: responseBody,
  }
}

// エラーメッセージの多言語対応
export const ErrorMessages = {
  ja: {
    VALIDATION_ERROR: '入力データが無効です',
    AUTHENTICATION_ERROR: '認証が必要です',
    AUTHORIZATION_ERROR: '権限が不足しています',
    NOT_FOUND: 'リソースが見つかりません',
    CONFLICT: 'リソースが競合しています',
    RATE_LIMIT_EXCEEDED: 'リクエストが多すぎます',
    INTERNAL_SERVER_ERROR: '内部サーバーエラーが発生しました',
    UNKNOWN_ERROR: '予期しないエラーが発生しました',
  },
  en: {
    VALIDATION_ERROR: 'Invalid input data',
    AUTHENTICATION_ERROR: 'Authentication required',
    AUTHORIZATION_ERROR: 'Insufficient permissions',
    NOT_FOUND: 'Resource not found',
    CONFLICT: 'Resource conflict',
    RATE_LIMIT_EXCEEDED: 'Too many requests',
    INTERNAL_SERVER_ERROR: 'Internal server error',
    UNKNOWN_ERROR: 'Unexpected error occurred',
  },
}

// 言語別エラーメッセージの取得
export function getErrorMessage(code: string, language: 'ja' | 'en' = 'ja'): string {
  return ErrorMessages[language][code as keyof typeof ErrorMessages[typeof language]] || 
         ErrorMessages[language].UNKNOWN_ERROR
}

