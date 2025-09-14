import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

// 画像生成リクエストの型定義
interface ImageGenerateRequest {
  prompt: string
  style?: 'vivid' | 'natural'
  size?: '1024x1024' | '1792x1024' | '1024x1792'
  quality?: 'standard' | 'hd'
}

// 画像生成レスポンスの型定義
interface ImageGenerateResponse {
  imageUrl: string
  revisedPrompt: string
  metadata?: {
    processingTime?: number
    model?: string
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    console.log('🎨 DALL-E 3画像生成開始')

    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    const body: ImageGenerateRequest = await request.json()
    const { prompt, style = 'vivid', size = '1024x1024', quality = 'standard' } = body

    if (!prompt || prompt.trim().length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Prompt is required' 
      }, { status: 400 })
    }

    console.log('📝 画像生成プロンプト:', prompt.slice(0, 100))

    // OpenAI APIキーの確認
    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      console.error('❌ OpenAI API Key not found')
      return NextResponse.json({ error: 'AI service not configured' }, { status: 500 })
    }

    // Instagram投稿用にプロンプトを最適化
    const optimizedPrompt = optimizePromptForInstagram(prompt)

    console.log('🚀 DALL-E 3 APIリクエスト送信中...')

    // DALL-E 3 API呼び出し
    const dalleResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt: optimizedPrompt,
        n: 1,
        size: size,
        quality: quality,
        style: style,
        response_format: 'url'
      })
    })

    if (!dalleResponse.ok) {
      const errorText = await dalleResponse.text()
      console.error('❌ DALL-E 3 APIエラー:', dalleResponse.status, errorText)
      return NextResponse.json(
        { error: 'Image generation failed', details: errorText },
        { status: 500 }
      )
    }

    const dalleData = await dalleResponse.json()
    const imageData = dalleData.data?.[0]

    if (!imageData || !imageData.url) {
      console.error('❌ 画像生成レスポンスが空です')
      return NextResponse.json({ error: 'Empty image response' }, { status: 500 })
    }

    const processingTime = Date.now() - startTime

    console.log('✅ DALL-E 3画像生成完了:', {
      imageUrl: imageData.url,
      processingTime: `${processingTime}ms`
    })

    return NextResponse.json({
      success: true,
      data: {
        imageUrl: imageData.url,
        revisedPrompt: imageData.revised_prompt || optimizedPrompt,
        metadata: {
          processingTime,
          model: 'dall-e-3'
        }
      }
    })

  } catch (error) {
    const processingTime = Date.now() - startTime
    console.error('❌ DALL-E 3画像生成エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Image generation failed',
      processingTime
    }, { status: 500 })
  }
}

/**
 * Instagram投稿用にプロンプトを最適化
 */
function optimizePromptForInstagram(prompt: string): string {
  // 基本的なInstagram最適化
  let optimized = prompt.trim()
  
  // Instagramに適したスタイルを追加
  const instagramStyles = [
    'high quality',
    'professional photography',
    'instagram worthy',
    'vibrant colors',
    'clean composition',
    'social media ready'
  ]
  
  // 既にスタイルが含まれていない場合のみ追加
  const hasStyle = instagramStyles.some(style => 
    optimized.toLowerCase().includes(style.toLowerCase())
  )
  
  if (!hasStyle) {
    optimized += ', high quality professional photography, instagram worthy, vibrant colors, clean composition'
  }
  
  // 日本語の場合は英語に翻訳のヒントを追加
  if (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(optimized)) {
    optimized += ', translate to English for better results'
  }
  
  return optimized
}

/**
 * 複数画像生成（バッチ処理）
 */
export async function PUT(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    console.log('🎨 DALL-E 3複数画像生成開始')

    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    const body = await request.json()
    const { prompts, style = 'vivid', size = '1024x1024', quality = 'standard' } = body

    if (!prompts || !Array.isArray(prompts) || prompts.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Prompts array is required' 
      }, { status: 400 })
    }

    // 最大3枚まで（API制限とコスト考慮）
    const maxImages = Math.min(prompts.length, 3)
    const imagePromises = prompts.slice(0, maxImages).map(async (prompt: string) => {
      try {
        const response = await fetch(`${request.nextUrl.origin}/api/tool/instagram/ai-generate-image`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader
          },
          body: JSON.stringify({ prompt, style, size, quality })
        })
        
        if (response.ok) {
          const result = await response.json()
          return result.success ? result.data : null
        }
        return null
      } catch (error) {
        console.error('個別画像生成エラー:', error)
        return null
      }
    })

    const results = await Promise.all(imagePromises)
    const successfulImages = results.filter(Boolean)

    const processingTime = Date.now() - startTime

    console.log('✅ DALL-E 3複数画像生成完了:', {
      requested: prompts.length,
      generated: successfulImages.length,
      processingTime: `${processingTime}ms`
    })

    return NextResponse.json({
      success: true,
      data: {
        images: successfulImages,
        metadata: {
          processingTime,
          requested: prompts.length,
          generated: successfulImages.length
        }
      }
    })

  } catch (error) {
    const processingTime = Date.now() - startTime
    console.error('❌ DALL-E 3複数画像生成エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Batch image generation failed',
      processingTime
    }, { status: 500 })
  }
}
