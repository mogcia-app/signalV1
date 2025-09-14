import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { SuccessResponses, ErrorResponses } from '@/lib/api/responseBuilder'
import { logger } from '@/lib/logger'

// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"

const CheckAdminSchema = z.object({
  idToken: z.string().min(1, 'ID token is required')
})

export async function POST(req: NextRequest) {
  try {
    logger.debug('管理者認証チェック開始')

    // バリデーション
    const { idToken } = CheckAdminSchema.parse(await req.json())
    
    // 統一された認証処理
    const authResult = await requireAdmin(req)
    
    if ('error' in authResult) {
      logger.authError('check-admin', new Error(authResult.message), {
        action: 'admin_check_failed'
      })
      return ErrorResponses.forbidden(authResult.message)
    }

    logger.authSuccess('check-admin', authResult.uid, {
      action: 'admin_check_success'
    })

    return SuccessResponses.ok({ 
      isAdmin: true, 
      uid: authResult.uid,
      email: authResult.email 
    }, '管理者認証が成功しました')
  } catch (error: any) {
    logger.apiError('check-admin', error, {
      action: 'admin_check_error'
    })
    
    if (error.name === 'ZodError') {
      return ErrorResponses.badRequest('Invalid request data', error.errors)
    }
    
    return ErrorResponses.internalError('Failed to verify admin status')
  }
}
