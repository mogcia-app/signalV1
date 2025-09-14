// 共通エラークラス
export class AuthError extends Error {
  code: 'missing_token' | 'forbidden' | 'invalid_token' | 'token_expired' | 'insufficient_permissions'
  statusCode: number
  details?: any

  constructor(code: AuthError['code'], message?: string, details?: any) {
    super(message || getDefaultMessage(code))
    this.code = code
    this.statusCode = getStatusCode(code)
    this.details = details
    this.name = 'AuthError'
  }
}

export class ValidationError extends Error {
  statusCode: number
  field?: string
  value?: any

  constructor(message: string, statusCode: number = 400, field?: string, value?: any) {
    super(message)
    this.statusCode = statusCode
    this.field = field
    this.value = value
    this.name = 'ValidationError'
  }
}

export class BusinessError extends Error {
  statusCode: number
  operation?: string
  resource?: string

  constructor(message: string, statusCode: number = 400, operation?: string, resource?: string) {
    super(message)
    this.statusCode = statusCode
    this.operation = operation
    this.resource = resource
    this.name = 'BusinessError'
  }
}

export class DatabaseError extends Error {
  statusCode: number
  operation: string
  collection?: string
  documentId?: string

  constructor(message: string, operation: string, collection?: string, documentId?: string) {
    super(message)
    this.statusCode = 500
    this.operation = operation
    this.collection = collection
    this.documentId = documentId
    this.name = 'DatabaseError'
  }
}

export class RateLimitError extends Error {
  statusCode: number
  retryAfter: number

  constructor(message: string, retryAfter: number = 60) {
    super(message)
    this.statusCode = 429
    this.retryAfter = retryAfter
    this.name = 'RateLimitError'
  }
}

// デフォルトメッセージ
function getDefaultMessage(code: AuthError['code']): string {
  switch (code) {
    case 'missing_token':
      return '認証トークンが必要です'
    case 'forbidden':
      return '管理者権限が必要です'
    case 'invalid_token':
      return '無効な認証トークンです'
    case 'token_expired':
      return '認証トークンが期限切れです'
    case 'insufficient_permissions':
      return '権限が不足しています'
    default:
      return '認証エラーが発生しました'
  }
}

// ステータスコード
function getStatusCode(code: AuthError['code']): number {
  switch (code) {
    case 'missing_token':
    case 'invalid_token':
    case 'token_expired':
      return 401
    case 'forbidden':
    case 'insufficient_permissions':
      return 403
    default:
      return 401
  }
}

// 共通エラーハンドラ
export async function handleAdminRequest<T>(
  req: Request,
  logic: (user: AdminUser) => Promise<T>
): Promise<Response> {
  try {
    const user = await requireAdmin(req)
    const result = await logic(user)
    return NextResponse.json(result)
  } catch (error) {
    console.error('[handleAdminRequest] Error:', error)
    
    if (error instanceof AuthError) {
      return NextResponse.json(
        { 
          error: error.message,
          code: error.code,
          details: error.details 
        },
        { status: error.statusCode }
      )
    }
    if (error instanceof ValidationError) {
      return NextResponse.json(
        { 
          error: error.message,
          field: error.field,
          value: error.value 
        },
        { status: error.statusCode }
      )
    }
    if (error instanceof BusinessError) {
      return NextResponse.json(
        { 
          error: error.message,
          operation: error.operation,
          resource: error.resource 
        },
        { status: error.statusCode }
      )
    }
    if (error instanceof DatabaseError) {
      return NextResponse.json(
        { 
          error: error.message,
          operation: error.operation,
          collection: error.collection,
          documentId: error.documentId 
        },
        { status: error.statusCode }
      )
    }
    if (error instanceof RateLimitError) {
      const response = NextResponse.json(
        { 
          error: error.message,
          retryAfter: error.retryAfter 
        },
        { status: error.statusCode }
      )
      response.headers.set('Retry-After', error.retryAfter.toString())
      return response
    }
    
    // 予期しないエラー
    console.error('[handleAdminRequest] Unexpected error:', error)
    return NextResponse.json(
      { 
        error: '内部エラーが発生しました',
        timestamp: new Date().toISOString(),
        requestId: generateRequestId()
      },
      { status: 500 }
    )
  }
}

// リクエストID生成
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// NextResponse のインポート
import { NextResponse } from 'next/server'
import { requireAdmin, AdminUser } from '@/lib/auth/requireAdmin'
