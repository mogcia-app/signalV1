import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { findRelevantContexts } from '../../../../../../packages/ai/ragService'
import { getUserMasterContexts } from '../../../../../../packages/firestore/masterContext'

// フィードバック情報の型定義
interface FeedbackData {
  previousResult?: any
  issues: string[]
  preferences: string[]
  additionalHints: string
  rating: number
}

// ラボページのAI生成リクエストの型定義
interface LabAiGenerateRequest {
  postType: 'reel' | 'feed' | 'story' | 'short' | 'text'
  postCategory: string
  postDate: string
  postTime: string
  videoLength?: string
  postTitle: string
  postContent: string
  postHashtags: string
  aiHint: string
  templates?: {
    start: string[]
    end: string[]
    tags: string[]
  }
  feedback?: FeedbackData
}

// AI生成レスポンスの型定義
interface LabAiGenerateResponse {
  text: string
  tags: string
  type: string
  date: string
  reasoning: string[]
  feedback: string
  imageSuggestion: string[]
  generatedImages?: Array<{
    url: string
    prompt: string
    description: string
  }>
  metadata?: {
    ragContexts?: number
    processingTime?: number
    successRate?: number
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    console.log('🤖 ラボページAI生成開始')

    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    const body: LabAiGenerateRequest = await request.json()
    const { 
      postType, 
      postCategory, 
      postDate, 
      postTime, 
      videoLength, 
      postTitle, 
      postContent, 
      postHashtags, 
      aiHint,
      templates,
      feedback
    } = body

    console.log('📝 生成リクエスト:', {
      postType,
      postCategory,
      postDate,
      aiHint: aiHint.slice(0, 50),
      hasFeedback: !!feedback
    })

    // OpenAI APIキーの確認
    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      console.error('❌ OpenAI API Key not found')
      return NextResponse.json({ error: 'AI service not configured' }, { status: 500 })
    }

    // RAG検索: 過去の成功パターンを取得
    let ragContextPrompt = ''
    let ragStats = null
    let relevantContexts: any[] = []

    try {
      console.log('🔍 RAG検索開始...')
      
      // 検索クエリを構築
      const ragQuery = [
        postType,
        postCategory,
        postTitle,
        postContent,
        aiHint
      ].filter(Boolean).join(' ')

      if (ragQuery.trim()) {
        const ragResult = await findRelevantContexts(userId, ragQuery, {
          topK: 3,
          minSimilarity: 0.6,
          sns: 'instagram',
          includePerformanceData: true
        })
        
        relevantContexts = ragResult.relevantContexts
        ragContextPrompt = ragResult.contextPrompt
        ragStats = ragResult.stats
        
        console.log('✅ RAG検索完了:', {
          found: relevantContexts.length,
          stats: ragStats
        })
      }
    } catch (error) {
      console.error('⚠️ RAG検索エラー（処理は継続）:', error)
    }

    // 投稿タイプ別のプロンプトを構築
    const prompt = buildPostGenerationPrompt(
      postType,
      postCategory,
      postTitle,
      postContent,
      postHashtags,
      aiHint,
      templates,
      ragContextPrompt,
      relevantContexts,
      feedback
    )

    console.log('🚀 OpenAI APIリクエスト送信中...')

    // OpenAI API呼び出し
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini', // コスパ重視
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 1500
      })
    })

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text()
      console.error('❌ OpenAI APIエラー:', openaiResponse.status, errorText)
      return NextResponse.json(
        { error: 'AI service error', details: errorText },
        { status: 500 }
      )
    }

    const openaiData = await openaiResponse.json()
    const aiContent = openaiData.choices?.[0]?.message?.content

    if (!aiContent) {
      console.error('❌ AI応答が空です')
      return NextResponse.json({ error: 'Empty AI response' }, { status: 500 })
    }

    console.log('✅ OpenAI応答受信:', aiContent.length, '文字')

    // JSONパース
    let cleanContent = aiContent.replace(/[\u0000-\u001F\u007F]/g, ' ')
    cleanContent = cleanContent.replace(/```json\s*/g, '').replace(/```\s*$/g, '')
    
    const aiResult: LabAiGenerateResponse = JSON.parse(cleanContent)

    // 画像生成を実行（画像提案がある場合）
    let generatedImages: Array<{url: string, prompt: string, description: string}> = []
    
    if (aiResult.imageSuggestion && aiResult.imageSuggestion.length > 0) {
      try {
        console.log('🎨 画像生成開始...')
        
        // 画像生成用のプロンプトを準備（最大3枚）
        const imagePrompts = aiResult.imageSuggestion.slice(0, 3).map(suggestion => {
          // 提案文から画像生成用のプロンプトを抽出
          return suggestion.replace(/^\d+枚目：/, '').replace(/（理由：.*）$/, '').trim()
        })

        // 画像生成APIを呼び出し
        const imageResponse = await fetch(`${request.nextUrl.origin}/api/tool/instagram/ai-generate-image`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader
          },
          body: JSON.stringify({
            prompts: imagePrompts,
            style: 'vivid',
            size: '1024x1024',
            quality: 'standard'
          })
        })

        if (imageResponse.ok) {
          const imageResult = await imageResponse.json()
          if (imageResult.success && imageResult.data.images) {
            generatedImages = imageResult.data.images.map((img: any, index: number) => ({
              url: img.imageUrl,
              prompt: img.revisedPrompt || imagePrompts[index],
              description: aiResult.imageSuggestion[index] || `Generated image ${index + 1}`
            }))
            console.log('✅ 画像生成完了:', generatedImages.length, '枚')
          }
        } else {
          console.error('⚠️ 画像生成失敗（テキスト生成は継続）:', imageResponse.status)
        }
      } catch (error) {
        console.error('⚠️ 画像生成エラー（テキスト生成は継続）:', error)
      }
    }

    const processingTime = Date.now() - startTime

    console.log('✅ ラボページAI生成完了:', {
      postType: aiResult.type,
      textLength: aiResult.text.length,
      processingTime: `${processingTime}ms`,
      ragContexts: relevantContexts.length,
      generatedImages: generatedImages.length
    })

    return NextResponse.json({
      success: true,
      data: {
        ...aiResult,
        generatedImages: generatedImages.length > 0 ? generatedImages : undefined,
        metadata: {
          ragContexts: relevantContexts.length,
          processingTime,
          successRate: ragStats?.averageSimilarity || 0
        }
      }
    })

  } catch (error) {
    const processingTime = Date.now() - startTime
    console.error('❌ ラボページAI生成エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'AI generation failed',
      processingTime
    }, { status: 500 })
  }
}

/**
 * 投稿タイプ別のプロンプトを構築
 */
function buildPostGenerationPrompt(
  postType: string,
  postCategory: string,
  postTitle: string,
  postContent: string,
  postHashtags: string,
  aiHint: string,
  templates: any,
  ragContextPrompt: string,
  relevantContexts: any[],
  feedback?: FeedbackData
): string {
  
  const postTypeInfo = getPostTypeInfo(postType)
  const categoryInfo = getCategoryInfo(postCategory)
  
  // 現在の日付情報を取得
  const now = new Date()
  const currentDate = now.toLocaleDateString('ja-JP', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    weekday: 'long'
  })
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  const dayAfterTomorrow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)
  
  return `あなたはInstagram投稿の専門AIアシスタントです。
ユーザーの入力情報と過去の成功パターンを参考に、効果的な投稿文を生成してください。

【現在の日付情報】
- 今日: ${currentDate}
- 明日: ${tomorrow.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' })}
- 明後日: ${dayAfterTomorrow.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'long' })}

【推奨投稿日のルール】
- 必ず明日以降の日付を推奨してください
- 過去の日付は絶対に推奨しないでください
- 曜日形式で表現してください（例：明日、明後日、来週月曜日）

【投稿タイプ】
${postTypeInfo.description}
${postTypeInfo.constraints}

【投稿カテゴリ】
${categoryInfo.description}
${categoryInfo.goals}

【ユーザー入力情報】
- 投稿タイトル: ${postTitle || '未入力'}
- 投稿本文: ${postContent || '未入力'}
- ハッシュタグ: ${postHashtags || '未入力'}
- AI生成ヒント: ${aiHint || '未入力'}

【ユーザーテンプレート】
${templates ? `
- 冒頭文テンプレート: ${templates.start?.join('、') || 'なし'}
- 末尾文テンプレート: ${templates.end?.join('、') || 'なし'}
- 定番ハッシュタグ: ${templates.tags?.join('、') || 'なし'}
` : '- テンプレート: 未設定'}

${ragContextPrompt ? `
【過去の成功パターン（RAG検索結果）】
${ragContextPrompt}
` : ''}

${feedback ? `
【ユーザーフィードバック（前回の結果に対する改善要望）】
- 評価: ${feedback.rating}/5点
- 気に入らなかった点: ${feedback.issues.join('、')}
- 希望する要素: ${feedback.preferences.join('、')}
- 追加のヒント: ${feedback.additionalHints}

【前回の結果】
${feedback.previousResult ? `
- 投稿文: ${feedback.previousResult.text?.substring(0, 100)}...
- ハッシュタグ: ${feedback.previousResult.tags}
- 投稿タイプ: ${feedback.previousResult.type}
` : ''}

【重要な指示】
上記のフィードバックを必ず反映して、より良い投稿文を生成してください。
特に「気に入らなかった点」は避け、「希望する要素」を積極的に取り入れてください。
` : ''}

【出力ルール】
1. 必ず下記JSONフォーマットのみで返答してください
2. 説明文や余分な文字列は一切不要です
3. 空文字やnullは禁止。必ず理由も含め文字列で返してください
4. すべてのプロパティを必ず埋めてください

【出力フォーマット（JSON）】
{
  "text": "生成された投稿本文（改行含む）",
  "tags": "生成されたハッシュタグ（スペース区切り）",
  "type": "投稿タイプ（例：フィード投稿、リール投稿）",
  "date": "推奨投稿日（曜日形式、例：明日、明後日、来週月曜日）",
  "reasoning": [
    "なぜこの投稿文にしたかの理由1",
    "なぜこの投稿文にしたかの理由2",
    "なぜこの投稿文にしたかの理由3"
  ],
  "feedback": "この投稿をさらに良くするための改善提案",
  "imageSuggestion": [
    "1枚目：○○の写真（理由：○○）",
    "2枚目：○○の写真（理由：○○）",
    "3枚目：○○の写真（理由：○○）"
  ]
}`
}

/**
 * 投稿タイプ別の情報を取得
 */
function getPostTypeInfo(postType: string) {
  const types: Record<string, { description: string; constraints: string }> = {
    'reel': {
      description: 'リール投稿 - 短尺動画コンテンツ',
      constraints: '- 15-90秒の動画に適した内容\n- エンゲージメント重視\n- トレンドを意識した内容'
    },
    'feed': {
      description: 'フィード投稿 - メインの投稿コンテンツ',
      constraints: '- 詳細な情報を伝える\n- ブランドイメージを重視\n- 保存・シェアを促す内容'
    },
    'story': {
      description: 'ストーリー投稿 - 24時間で消える一時的なコンテンツ',
      constraints: '- リアルタイム感を重視\n- カジュアルな内容\n- フィード誘導を意識'
    },
    'short': {
      description: 'ショート動画 - YouTube Shorts等の短尺動画',
      constraints: '- 縦型動画に適した内容\n- 最初の3秒で注意を引く\n- 完結性のある内容'
    },
    'text': {
      description: 'テキスト投稿 - X（Twitter）等のテキスト中心SNS',
      constraints: '- 140文字以内\n- 簡潔でインパクトのある内容\n- ハッシュタグを効果的に使用'
    }
  }
  
  return types[postType] || types['feed']
}

/**
 * カテゴリ別の情報を取得
 */
function getCategoryInfo(category: string) {
  const categories: Record<string, { description: string; goals: string }> = {
    'promotion': {
      description: 'キャンペーン・セール告知',
      goals: '- 緊急性を演出\n- 限定感を強調\n- 行動を促す'
    },
    'new_product': {
      description: '新商品・サービス紹介',
      goals: '- 新しさをアピール\n- ベネフィットを明確化\n- 興味を引く'
    },
    'behind_scene': {
      description: '制作の裏側・こだわり',
      goals: '- リアリティを演出\n- ブランドの価値を伝える\n- 親近感を生む'
    },
    'my_story': {
      description: '創業ストーリー・想い',
      goals: '- 感情に訴える\n- ブランドの背景を伝える\n- 共感を生む'
    },
    'how_to': {
      description: '使い方・解説ハウツー',
      goals: '- 分かりやすく説明\n- 実用性をアピール\n- 保存したくなる内容'
    },
    'review': {
      description: 'レビュー・お客様の声',
      goals: '- 信頼性を高める\n- 社会証明を活用\n- 購入意欲を促進'
    },
    'compare': {
      description: '比較・選び方',
      goals: '- 客観的な比較\n- 選択肢を整理\n- 判断材料を提供'
    },
    'event': {
      description: 'イベント告知・参加報告',
      goals: '- 参加意欲を高める\n- 臨場感を演出\n- コミュニティ感を醸成'
    },
    'routine': {
      description: 'ルーティン・定番投稿',
      goals: '- 継続性をアピール\n- 日常感を演出\n- 親しみやすさを表現'
    }
  }
  
  return categories[category] || {
    description: 'その他の投稿',
    goals: '- 目的に応じた内容\n- ターゲットに響く内容\n- エンゲージメントを高める'
  }
}
