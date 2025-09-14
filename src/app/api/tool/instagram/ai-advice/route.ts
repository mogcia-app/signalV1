import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { findRelevantContexts } from '../../../../../../packages/ai/ragService'

// AI診断リクエストの型定義
interface AiAdviceRequest {
  brandConcept: string
  targetAudience: string
  goalName: string
  goalCategory: string
  planPeriod: string
  currentFollowers: number
  followerGain: number
  strategyValues: string[]
  aiHelpRequest: string
  pastLearnings: string
  aiProfile?: {
    businessType: string
    targetAudience: string
    contentStrategy: string
    painPoints: string
    teamStructure: string
    goals: string
  }
  simulationSummary?: {
    monthlyPostCount: number
    feasibilityLevel: string
    feasibilityBadge: string
    weeklyTarget: number
    workloadMessage: string
  }
}

// AI診断レスポンスの型定義
interface AiAdviceResponse {
  strategy: {
    title: string
    content: string
    note: string
  }
  structureIntro: string
  journeyMap: {
    [key: string]: {
      目的: string
      投稿例: string[]
    }
  }
  precaution: {
    do: string[]
    dont: string[]
  }
  worldView: {
    brandConcept: string
    mainColor: string
    subColors: string[]
    mainColorReason: string
    font: string
    fontReason: string
    tone: string
    toneReason: string
  }
  feedPosts: Array<{
    type: string
    journeyStage: string
    goal: string
    reason: string
  }>
  reelPosts: Array<{
    type: string
    journeyStage: string
    goal: string
    reason: string
  }>
  storyPosts: Array<{
    type: string
    journeyStage: string
    goal: string
    reason: string
  }>
}

export async function POST(request: NextRequest) {
  try {
    console.log('🤖 AI診断リクエスト開始')

    // Firebase ID Token検証
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Authorization header required' }, { status: 401 })
    }

    const idToken = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid
    console.log('✅ ユーザー認証成功:', userId)

    // リクエストボディの解析
    const requestData: AiAdviceRequest = await request.json()
    console.log('📝 AI診断データ:', {
      brandConcept: requestData.brandConcept,
      targetAudience: requestData.targetAudience,
      goalCategory: requestData.goalCategory,
      followerGain: requestData.followerGain
    })

    // OpenAI APIキーの確認
    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      console.error('❌ OpenAI API Key not found')
      return NextResponse.json({ error: 'AI service not configured' }, { status: 500 })
    }

    // AI設定情報の活用
    const aiProfile = requestData.aiProfile
    const brandConcept = requestData.brandConcept || aiProfile?.businessType || "未入力"
    const targetAudience = requestData.targetAudience || aiProfile?.targetAudience || "未入力"
    
    // RAG機能: 過去の関連戦略を検索
    let ragContextPrompt = ''
    let ragStats = null
    
    try {
      console.log('🔍 RAG検索開始...')
      
      // 検索クエリを構築
      const ragQuery = [
        brandConcept !== "未入力" ? brandConcept : '',
        targetAudience !== "未入力" ? targetAudience : '',
        requestData.goalName,
        requestData.goalCategory,
        requestData.aiHelpRequest || aiProfile?.painPoints || ''
      ].filter(Boolean).join(' ')
      
      if (ragQuery.trim()) {
        const ragResult = await findRelevantContexts(userId, ragQuery, {
          topK: 3,
          minSimilarity: 0.65, // 少し緩めに設定
          sns: 'instagram',
          includePerformanceData: true
        })
        
        ragContextPrompt = ragResult.contextPrompt
        ragStats = ragResult.stats
        
        console.log('✅ RAG検索完了:', {
          found: ragResult.relevantContexts.length,
          stats: ragStats
        })
      } else {
        console.log('⏭️ RAG検索スキップ: クエリが空')
      }
    } catch (error) {
      console.error('⚠️ RAG検索エラー（処理は継続）:', error)
      // RAG失敗でもAI診断は継続
    }
    
    // AIプロンプトの構築
    const prompt = `
あなたはInstagramに特化したSNSマーケティングのプロです。

以下のユーザー情報をもとに、Instagramの1ヶ月投稿戦略を立案してください。
さらに投稿戦略だけでなく、根拠を示してください。

【重要視する背景】
このブランドは
- 何を売るか: ${brandConcept}
- 誰に届けたいか: ${targetAudience}
を踏まえ、そのターゲットが魅力を感じる
「トーン（明度・彩度）」「カルチャー（和風・北欧・モダンなど）」「購入心理（高級感・親しみやすさなど）」
を十分に考慮して提案してください。

【基本設定情報（AI設定より）】
${aiProfile ? `
- 事業種別: ${aiProfile.businessType}
- ターゲット層: ${aiProfile.targetAudience}
- コンテンツ戦略: ${aiProfile.contentStrategy}
- 課題・痛み: ${aiProfile.painPoints}
- チーム体制: ${aiProfile.teamStructure}
- 目標: ${aiProfile.goals}
` : '- AI設定情報: 未設定'}

【その他の入力情報】
- 目標名: ${requestData.goalName || "未設定"}
- KPIカテゴリ: ${requestData.goalCategory || "未設定"}
- 計画期間: ${requestData.planPeriod || "未設定"}
- 現在のフォロワー数: ${requestData.currentFollowers || 0}人
- フォロワー目標増加数: +${requestData.followerGain || 0}人
- 施策: ${requestData.strategyValues?.join(", ") || "未選択"}
- 相談内容: ${requestData.aiHelpRequest || aiProfile?.painPoints || "未入力"}
- 過去の学び・反省: ${requestData.pastLearnings || "未入力"}

【シミュレーション結果】
${requestData.simulationSummary ? `
- 月間投稿数: ${requestData.simulationSummary.monthlyPostCount}投稿/月
- 実現可能性: ${requestData.simulationSummary.feasibilityBadge}（${requestData.simulationSummary.feasibilityLevel}）
- 週間目標: ${requestData.simulationSummary.weeklyTarget}人/週
- 負荷評価: ${requestData.simulationSummary.workloadMessage}
` : '- シミュレーション結果: 未実行'}

${ragContextPrompt ? ragContextPrompt : ''}

【出力ルール】
- 必ず下記JSONフォーマットのみで返答し、説明文や余分な文字列は一切不要です。
- 空文字やnullは禁止。必ず理由も含め文字列で返してください。
- すべてのプロパティを必ず埋めてください。

【出力フォーマット（JSON）】
{
  "strategy": {
    "title": "戦略タイトル",
    "content": "投稿戦略の全体方針（番号付き箇条書き）",
    "note": "補足アドバイス（任意）"
  },
  "structureIntro": "投稿の構成や演出方針（例：親しみやすさ重視）",
  "journeyMap": {
    "認知": {
      "目的": "このフェーズでの狙い",
      "投稿例": ["投稿例1", "投稿例2"]
    },
    "興味": {
      "目的": "期待感を持たせる",
      "投稿例": ["投稿例3", "投稿例4"]
    },
    "比較・検討": {
      "目的": "他との違いを提示",
      "投稿例": ["投稿例5", "投稿例6"]
    },
    "行動": {
      "目的": "CV促進・保存誘導",
      "投稿例": ["投稿例7", "投稿例8"]
    }
  },
  "precaution": {
    "do": ["やるべきこと1", "やるべきこと2"],
    "dont": ["注意点1", "避けるべきこと2"]
  },
  "worldView": {
    "brandConcept": "ブランドコンセプトを一言で",
    "mainColor": "#カラーコード",
    "subColors": ["#カラーコード1", "#カラーコード2"],
    "mainColorReason": "なぜこの色か",
    "font": "フォント名",
    "fontReason": "なぜそのフォントか",
    "tone": "文章トーン",
    "toneReason": "なぜそのトーンか"
  },
  "feedPosts": [
    {
      "type": "課題提起型",
      "journeyStage": "興味",
      "goal": "保存率30%",
      "reason": "ターゲットの悩みを直接突いて共感を生む"
    }
  ],
  "reelPosts": [
    {
      "type": "プロセス見せ型",
      "journeyStage": "認知",
      "goal": "リーチ増加",
      "reason": "短尺で変化を見せ新規フォロワーを獲得"
    }
  ],
  "storyPosts": [
    {
      "type": "NEW POST告知型",
      "journeyStage": "比較・検討",
      "goal": "フィード誘導",
      "reason": "新しいフィード投稿を見せることで比較検討を促す"
    }
  ]
}`.trim()

    console.log('🚀 OpenAI APIリクエスト送信中...')

    // OpenAI API呼び出し
    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.8,
        max_tokens: 3000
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

    // JSONパース（制御文字を削除、コードブロックを除去）
    let cleanContent = aiContent.replace(/[\u0000-\u001F\u007F]/g, ' ')
    
    // ```json と ``` を削除
    cleanContent = cleanContent.replace(/```json\s*/g, '').replace(/```\s*$/g, '')
    
    console.log('🔍 パース前のコンテンツ（最初の200文字）:', cleanContent.substring(0, 200))
    
    const aiResult: AiAdviceResponse = JSON.parse(cleanContent)

    console.log('✅ AI診断完了:', {
      strategyTitle: aiResult.strategy?.title,
      journeyMapKeys: Object.keys(aiResult.journeyMap || {}),
      feedPostsCount: aiResult.feedPosts?.length || 0
    })

    return NextResponse.json({
      success: true,
      aiAdvice: aiResult,
      timestamp: new Date().toISOString(),
      // RAG統計情報を追加
      ragStats: ragStats ? {
        ...ragStats,
        ragEnabled: true,
        contextUsed: ragContextPrompt.length > 0
      } : {
        ragEnabled: false,
        contextUsed: false,
        message: 'RAG context not available'
      }
    })

  } catch (error) {
    console.error('❌ AI診断エラー:', error)
    return NextResponse.json(
      { 
        error: 'AI diagnosis failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
