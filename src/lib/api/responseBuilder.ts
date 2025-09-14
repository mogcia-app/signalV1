import { NextResponse } from 'next/server'

/**
 * 統一されたAPIレスポンスビルダー
 * すべてのAPIエンドポイントで一貫したレスポンス形式を提供
 */

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  pagination?: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
  metadata?: {
    timestamp: string
    version: string
    requestId?: string
  }
}

export interface ApiErrorResponse {
  success: false
  error: string
  message: string
  details?: any
  code?: string
  timestamp: string
}

/**
 * 成功レスポンスの作成
 */
export function createSuccessResponse<T>(
  data?: T,
  message?: string,
  status: number = 200,
  pagination?: ApiResponse<T>['pagination'],
  metadata?: Partial<ApiResponse<T>['metadata']>
): NextResponse<ApiResponse<T>> {
  const response: ApiResponse<T> = {
    success: true,
    ...(data !== undefined && { data }),
    ...(message && { message }),
    ...(pagination && { pagination }),
    metadata: {
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      ...metadata
    }
  }

  return NextResponse.json(response, { status })
}

/**
 * エラーレスポンスの作成
 */
export function createErrorResponse(
  error: string,
  message: string,
  status: number = 500,
  details?: any,
  code?: string
): NextResponse<ApiErrorResponse> {
  const response: ApiErrorResponse = {
    success: false,
    error,
    message,
    ...(details && { details }),
    ...(code && { code }),
    timestamp: new Date().toISOString()
  }

  return NextResponse.json(response, { status })
}

/**
 * よく使用される成功レスポンスのヘルパー関数
 */
export const SuccessResponses = {
  // データ取得成功
  ok: <T>(data: T, message?: string) => 
    createSuccessResponse(data, message, 200),

  // リソース作成成功
  created: <T>(data: T, message = 'リソースが作成されました') => 
    createSuccessResponse(data, message, 201),

  // リソース更新成功
  updated: <T>(data: T, message = 'リソースが更新されました') => 
    createSuccessResponse(data, message, 200),

  // リソース削除成功
  deleted: (message = 'リソースが削除されました') => 
    createSuccessResponse(undefined, message, 200),

  // ページネーション付きデータ取得
  paginated: <T>(
    data: T[], 
    pagination: ApiResponse<T>['pagination'],
    message?: string
  ) => 
    createSuccessResponse(data, message, 200, pagination),

  // 空のデータ
  empty: (message = 'データがありません') => 
    createSuccessResponse([], message, 200)
}

/**
 * よく使用されるエラーレスポンスのヘルパー関数
 */
export const ErrorResponses = {
  // 認証エラー
  unauthorized: (message = '認証が必要です') => 
    createErrorResponse('unauthorized', message, 401),

  // 権限エラー
  forbidden: (message = 'アクセス権限がありません') => 
    createErrorResponse('forbidden', message, 403),

  // リソースが見つからない
  notFound: (message = 'リソースが見つかりません') => 
    createErrorResponse('not_found', message, 404),

  // バリデーションエラー
  badRequest: (message = 'リクエストが無効です', details?: any) => 
    createErrorResponse('bad_request', message, 400, details),

  // サーバーエラー
  internalError: (message = 'サーバーエラーが発生しました') => 
    createErrorResponse('internal_error', message, 500),

  // レート制限エラー
  tooManyRequests: (message = 'リクエストが多すぎます') => 
    createErrorResponse('too_many_requests', message, 429),

  // サービス利用不可
  serviceUnavailable: (message = 'サービスが利用できません') => 
    createErrorResponse('service_unavailable', message, 503)
}

/**
 * レスポンスの検証ヘルパー
 */
export function isValidApiResponse(response: any): response is ApiResponse {
  return (
    typeof response === 'object' &&
    response !== null &&
    typeof response.success === 'boolean' &&
    response.timestamp
  )
}

/**
 * エラーレスポンスの検証ヘルパー
 */
export function isErrorResponse(response: any): response is ApiErrorResponse {
  return (
    typeof response === 'object' &&
    response !== null &&
    response.success === false &&
    typeof response.error === 'string' &&
    typeof response.message === 'string'
  )
}
