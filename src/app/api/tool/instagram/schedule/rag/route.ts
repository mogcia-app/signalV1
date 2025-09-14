import { NextRequest, NextResponse } from 'next/server'
import { findRelevantContexts } from '../../../../../../../packages/ai/ragService'

export async function POST(request: NextRequest) {
  try {
    const { userId, query, options } = await request.json()

    console.log('🔍 BFF RAG検索開始:', { 
      userId, 
      query: query.slice(0, 50), 
      options,
      hasOpenAIKey: !!process.env.OPENAI_API_KEY,
      openAIKeyLength: process.env.OPENAI_API_KEY?.length || 0
    })

    if (!userId || !query) {
      console.error('❌ 必須パラメータ不足:', { userId: !!userId, query: !!query })
      return NextResponse.json(
        { success: false, error: 'userId and query are required' },
        { status: 400 }
      )
    }

    // OpenAI APIキーの確認
    if (!process.env.OPENAI_API_KEY) {
      console.error('❌ OpenAI APIキーが設定されていません')
      return NextResponse.json(
        { success: false, error: 'OpenAI APIキーが設定されていません' },
        { status: 500 }
      )
    }

    // RAGシステムで過去の戦略データを検索
    console.log('🔍 RAG検索実行中...')
    const ragResult = await findRelevantContexts(userId, query, {
      topK: options?.topK || 3,
      minSimilarity: options?.minSimilarity || 0.6,
      sns: options?.sns || 'instagram',
      includePerformanceData: options?.includePerformanceData || true
    })

    console.log('✅ BFF RAG検索完了:', {
      found: ragResult.relevantContexts.length,
      stats: ragResult.stats
    })

    return NextResponse.json({
      success: true,
      data: ragResult
    })

  } catch (error) {
    console.error('❌ BFF RAG検索エラー詳細:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      userId,
      query: query?.slice(0, 50)
    })
    
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'RAG検索に失敗しました',
        details: error instanceof Error ? error.stack : String(error)
      },
      { status: 500 }
    )
  }
}
