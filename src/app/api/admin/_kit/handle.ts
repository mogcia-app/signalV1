import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '../../../../lib/auth/requireAdmin'
import { checkRateLimit } from '../../../../_utils/rateLimit'
import { AdminUser, AuthError } from '../../../../../packages/auth/types'
import { logResourceCreated, logResourceUpdated, logResourceDeleted } from '../../../../../packages/firestore/audit'

export interface AdminContext {
  user: AdminUser
  body: any
  req: NextRequest
}

export async function handleAdmin<T>(
  req: NextRequest,
  schema: z.ZodSchema<T>,
  logic: (ctx: AdminContext) => Promise<any>
) {
  try {
    // 共通レート制限
    const identifier = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
    if (!checkRateLimit(identifier, 10, 60000)) { // 10リクエスト/分
      throw new Error('RATE_LIMIT')
    }
    
    // 共通認証
    const user = await requireAdmin(req)
    
    // 共通バリデーション
    let body: T
    try {
      body = schema.parse(await req.json())
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid request body', details: error },
        { status: 400 }
      )
    }
    
    // ビジネスロジック実行
    const result = await logic({ user, body, req })
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('Admin API Error:', error)
    
    // 認証エラーの詳細ハンドリング
    if (error && typeof error === 'object' && 'code' in error) {
      const authError = error as AuthError
      
      switch (authError.code) {
        case 'UNAUTHORIZED':
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        case 'FORBIDDEN':
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        case 'TOKEN_EXPIRED':
          return NextResponse.json({ error: 'Token expired' }, { status: 401 })
        case 'INVALID_TOKEN':
          return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
        default:
          return NextResponse.json({ error: 'Authentication error' }, { status: 401 })
      }
    }
    
    // レート制限エラー
    if (error instanceof Error && error.message.includes('RATE_LIMIT')) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 })
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// 簡易版（バリデーション不要な場合）
export async function handleAdminSimple(
  req: NextRequest,
  logic: (user: AdminUser) => Promise<any>
) {
  try {
    // 共通レート制限（開発環境ではスキップ）
    if (process.env.NODE_ENV !== 'development') {
      const identifier = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown'
      if (!checkRateLimit(identifier, 10, 60000)) { // 10リクエスト/分
        throw new Error('RATE_LIMIT')
      }
    }
    
    const user = await requireAdmin(req)
    const result = await logic(user)
    return NextResponse.json(result)
  } catch (error) {
    console.error('Admin API Error:', error)
    
    // 認証エラーの詳細ハンドリング
    if (error && typeof error === 'object' && 'code' in error) {
      const authError = error as AuthError
      
      switch (authError.code) {
        case 'UNAUTHORIZED':
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        case 'FORBIDDEN':
          return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        case 'TOKEN_EXPIRED':
          return NextResponse.json({ error: 'Token expired' }, { status: 401 })
        case 'INVALID_TOKEN':
          return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
        default:
          return NextResponse.json({ error: 'Authentication error' }, { status: 401 })
      }
    }
    
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// リソース作成用のヘルパー
export async function handleAdminCreate<T>(
  req: NextRequest,
  schema: z.ZodSchema<T>,
  resourceType: string,
  createLogic: (ctx: AdminContext) => Promise<{ id: string; [key: string]: any }>
) {
  return handleAdmin(req, schema, async (ctx) => {
    const result = await createLogic(ctx)
    
    // 監査ログ記録
    await logResourceCreated(
      ctx.user,
      resourceType,
      result.id,
      { ...result, requestBody: ctx.body },
      req
    )
    
    return result
  })
}

// リソース更新用のヘルパー
export async function handleAdminUpdate<T>(
  req: NextRequest,
  schema: z.ZodSchema<T>,
  resourceType: string,
  resourceId: string,
  updateLogic: (ctx: AdminContext) => Promise<any>
) {
  return handleAdmin(req, schema, async (ctx) => {
    const result = await updateLogic(ctx)
    
    // 監査ログ記録
    await logResourceUpdated(
      ctx.user,
      resourceType,
      resourceId,
      { ...result, requestBody: ctx.body },
      req
    )
    
    return result
  })
}

// リソース削除用のヘルパー
export async function handleAdminDelete<T>(
  req: NextRequest,
  schema: z.ZodSchema<T>,
  resourceType: string,
  resourceId: string,
  deleteLogic: (ctx: AdminContext) => Promise<any>
) {
  return handleAdmin(req, schema, async (ctx) => {
    const result = await deleteLogic(ctx)
    
    // 監査ログ記録
    await logResourceDeleted(
      ctx.user,
      resourceType,
      resourceId,
      { ...result, requestBody: ctx.body },
      req
    )
    
    return result
  })
}
