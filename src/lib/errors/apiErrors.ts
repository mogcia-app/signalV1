import { NextResponse } from 'next/server'

export interface ApiError {
  error: string
  message: string
  details?: any
}

export interface ApiSuccess<T = any> {
  success: true
  data?: T
  message?: string
}

/**
 * 統一されたAPIエラーレスポンス作成関数
 */
export function createErrorResponse(
  error: string,
  message: string,
  status: number,
  details?: any
): NextResponse {
  const errorResponse: ApiError = {
    error,
    message,
    ...(details && { details })
  }

  return NextResponse.json(errorResponse, { status })
}

/**
 * 統一されたAPI成功レスポンス作成関数
 */
export function createSuccessResponse<T>(
  data?: T,
  message?: string,
  status: number = 200
): NextResponse {
  const successResponse: ApiSuccess<T> = {
    success: true,
    ...(data && { data }),
    ...(message && { message })
  }

  return NextResponse.json(successResponse, { status })
}

/**
 * よく使用されるエラーレスポンスの定数
 */
export const API_ERRORS = {
  UNAUTHORIZED: (message = '認証が必要です') => 
    createErrorResponse('unauthorized', message, 401),
  
  FORBIDDEN: (message = 'アクセス権限がありません') => 
    createErrorResponse('forbidden', message, 403),
  
  NOT_FOUND: (message = 'リソースが見つかりません') => 
    createErrorResponse('not_found', message, 404),
  
  BAD_REQUEST: (message = 'リクエストが無効です', details?: any) => 
    createErrorResponse('bad_request', message, 400, details),
  
  INTERNAL_ERROR: (message = 'サーバーエラーが発生しました') => 
    createErrorResponse('internal_error', message, 500),
  
  VALIDATION_ERROR: (message = '入力データが無効です', details?: any) => 
    createErrorResponse('validation_error', message, 400, details)
} as const

/**
 * よく使用される成功レスポンスの定数
 */
export const API_SUCCESS = {
  OK: (data?: any, message?: string) => 
    createSuccessResponse(data, message, 200),
  
  CREATED: (data?: any, message = 'リソースが作成されました') => 
    createSuccessResponse(data, message, 201),
  
  UPDATED: (data?: any, message = 'リソースが更新されました') => 
    createSuccessResponse(data, message, 200),
  
  DELETED: (message = 'リソースが削除されました') => 
    createSuccessResponse(undefined, message, 200)
} as const
