import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { requireAdmin } from '../../../../../packages/auth/requireAdmin'
import { addEmbeddingsToUserContexts, addEmbeddingsToAllContexts, getEmbeddingStats } from '../../../../../packages/firestore/embeddingService'

export async function POST(request: NextRequest) {
  try {
    // 管理者認証
    const decodedToken = await adminAuth.verifyIdToken(
      request.headers.get('Authorization')?.replace('Bearer ', '') || ''
    )
    
    await requireAdmin(decodedToken.uid)

    const body = await request.json()
    const { action, userId, limit } = body

    console.log('🚀 Embedding生成リクエスト:', { action, userId, limit })

    switch (action) {
      case 'user':
        if (!userId) {
          return NextResponse.json({ 
            success: false, 
            error: 'userId is required for user action' 
          }, { status: 400 })
        }
        await addEmbeddingsToUserContexts(userId)
        return NextResponse.json({ 
          success: true, 
          message: `User ${userId} embeddings generated successfully` 
        })

      case 'all':
        const processLimit = limit || 100
        await addEmbeddingsToAllContexts(processLimit)
        return NextResponse.json({ 
          success: true, 
          message: `Batch embeddings generated successfully (limit: ${processLimit})` 
        })

      case 'stats':
        const stats = await getEmbeddingStats()
        return NextResponse.json({ 
          success: true, 
          stats 
        })

      default:
        return NextResponse.json({ 
          success: false, 
          error: 'Invalid action. Use "user", "all", or "stats"' 
        }, { status: 400 })
    }

  } catch (error) {
    console.error('❌ Embedding生成エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Internal server error' 
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    // 管理者認証
    const decodedToken = await adminAuth.verifyIdToken(
      request.headers.get('Authorization')?.replace('Bearer ', '') || ''
    )
    
    await requireAdmin(decodedToken.uid)

    // 統計情報を取得
    const stats = await getEmbeddingStats()

    return NextResponse.json({ 
      success: true, 
      stats,
      message: 'Embedding statistics retrieved successfully'
    })

  } catch (error) {
    console.error('❌ Embedding統計取得エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Internal server error' 
    }, { status: 500 })
  }
}
