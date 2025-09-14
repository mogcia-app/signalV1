import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { findRelevantContexts } from '../../../../../../packages/ai/ragService'
import { getUserMasterContexts } from '../../../../../../packages/firestore/masterContext'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  metadata?: {
    searchQuery?: string
    relevantContexts?: number
    processingTime?: number
    ragStats?: any
  }
}

interface ChatRequest {
  message: string
  conversationHistory?: ChatMessage[]
  analysisType?: 'general' | 'performance' | 'trends' | 'recommendations'
}

export async function POST(request: NextRequest) {
  const startTime = Date.now()
  
  try {
    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    const body: ChatRequest = await request.json()
    const { message, conversationHistory = [], analysisType = 'general' } = body

    if (!message || message.trim().length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Message is required' 
      }, { status: 400 })
    }

    console.log('💬 AIチャット開始:', { userId, message: message.slice(0, 50), analysisType })

    // ユーザーの戦略データを取得
    const allContexts = await getUserMasterContexts(userId, 'instagram')
    console.log('📊 ユーザーデータ:', allContexts.length, '件の戦略')

    // 関連コンテキストを検索
    let relevantContexts: any[] = []
    let ragStats = null

    try {
      const ragResult = await findRelevantContexts(userId, message, {
        topK: 5,
        minSimilarity: 0.5, // チャット用に少し緩く
        sns: 'instagram',
        includePerformanceData: true
      })
      
      relevantContexts = ragResult.relevantContexts
      ragStats = ragResult.stats
      
      console.log('🔍 関連コンテキスト:', relevantContexts.length, '件')
    } catch (error) {
      console.error('⚠️ RAG検索エラー（チャット継続）:', error)
    }

    // 統計情報を計算
    const stats = calculateUserStats(allContexts)

    // AIチャット用のプロンプトを構築
    const chatPrompt = buildChatPrompt(
      message,
      allContexts,
      relevantContexts,
      stats,
      conversationHistory,
      analysisType
    )

    // OpenAI APIに送信
    const openaiApiKey = process.env.OPENAI_API_KEY
    if (!openaiApiKey) {
      console.error('❌ OpenAI API Key not configured')
      return NextResponse.json({ 
        success: false, 
        error: 'AI機能が利用できません。管理者にお問い合わせください。',
        fallbackResponse: generateFallbackResponse(message, stats, analysisType)
      }, { status: 200 }) // 500ではなく200で返してフォールバック対応
    }

    console.log('🤖 OpenAI APIに送信中...')

    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini', // コスパ重視
        messages: [
          {
            role: 'system',
            content: chatPrompt
          },
          ...conversationHistory.map(msg => ({
            role: msg.role,
            content: msg.content
          })),
          {
            role: 'user',
            content: message
          }
        ],
        max_tokens: 1000,
        temperature: 0.7,
        presence_penalty: 0.1,
        frequency_penalty: 0.1
      })
    })

    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text()
      console.error('❌ OpenAI APIエラー:', openaiResponse.status, errorText)
      
      // OpenAI APIエラーの場合もフォールバック応答を返す
      return NextResponse.json({ 
        success: false, 
        error: 'AI応答の生成に失敗しました。',
        fallbackResponse: generateFallbackResponse(message, stats, analysisType)
      }, { status: 200 })
    }

    const openaiData = await openaiResponse.json()
    const aiResponse = openaiData.choices?.[0]?.message?.content

    if (!aiResponse) {
      throw new Error('Empty AI response')
    }

    const processingTime = Date.now() - startTime

    console.log('✅ AIチャット完了:', {
      responseLength: aiResponse.length,
      processingTime: `${processingTime}ms`,
      relevantContexts: relevantContexts.length
    })

    // レスポンスメッセージを構築
    const responseMessage: ChatMessage = {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      content: aiResponse,
      timestamp: new Date(),
      metadata: {
        searchQuery: message,
        relevantContexts: relevantContexts.length,
        processingTime,
        ragStats
      }
    }

    // チャットメッセージをFirestoreに保存
    try {
      await adminDb
        .collection('users')
        .doc(userId)
        .collection('chatHistory')
        .doc('instagram')
        .collection('messages')
        .add({
          userMessage: message,
          assistantMessage: aiResponse,
          analysisType,
          relevantContexts: relevantContexts.length,
          processingTime,
          ragStats,
          createdAt: new Date()
        })

      console.log('💾 チャットメッセージを保存しました')
    } catch (saveError) {
      console.error('⚠️ チャット保存エラー（処理は継続）:', saveError)
    }

    return NextResponse.json({
      success: true,
      message: responseMessage,
      userStats: stats,
      processingTime
    })

  } catch (error) {
    const processingTime = Date.now() - startTime
    console.error('❌ AIチャットエラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Chat failed',
      processingTime
    }, { status: 500 })
  }
}

/**
 * ユーザー統計を計算
 */
function calculateUserStats(contexts: any[]) {
  const stats = {
    totalStrategies: contexts.length,
    activeStrategies: contexts.filter(c => c.status === 'active').length,
    averageSuccessRate: 0,
    totalFollowerGain: 0,
    highPerformanceStrategies: 0,
    recentStrategies: 0,
    topCategories: [] as string[],
    performanceTrend: 'stable' as 'improving' | 'stable' | 'declining'
  }

  if (contexts.length > 0) {
    // 成功率の平均
    const successRates = contexts
      .map(c => c.performance?.successRate)
      .filter(rate => typeof rate === 'number')
    
    if (successRates.length > 0) {
      stats.averageSuccessRate = Math.round(
        successRates.reduce((sum, rate) => sum + rate, 0) / successRates.length
      )
    }

    // フォロワー増加数の合計
    stats.totalFollowerGain = contexts.reduce((sum, c) => 
      sum + (c.planData?.followerGain || 0), 0
    )

    // 高パフォーマンス戦略数（成功率80%以上）
    stats.highPerformanceStrategies = contexts.filter(c => 
      c.performance?.successRate && c.performance.successRate >= 80
    ).length

    // 最近3ヶ月の戦略数
    const threeMonthsAgo = new Date()
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
    stats.recentStrategies = contexts.filter(c => 
      new Date(c.createdAt) > threeMonthsAgo
    ).length

    // 上位カテゴリ
    const categoryCounts: Record<string, number> = {}
    contexts.forEach(c => {
      if (c.planData?.goalCategory) {
        categoryCounts[c.planData.goalCategory] = (categoryCounts[c.planData.goalCategory] || 0) + 1
      }
    })
    
    stats.topCategories = Object.entries(categoryCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([category]) => category)

    // パフォーマンストレンド（簡易版）
    if (successRates.length >= 3) {
      const recent = successRates.slice(-3)
      const earlier = successRates.slice(0, -3)
      
      if (earlier.length > 0) {
        const recentAvg = recent.reduce((sum, rate) => sum + rate, 0) / recent.length
        const earlierAvg = earlier.reduce((sum, rate) => sum + rate, 0) / earlier.length
        
        if (recentAvg > earlierAvg + 5) {
          stats.performanceTrend = 'improving'
        } else if (recentAvg < earlierAvg - 5) {
          stats.performanceTrend = 'declining'
        }
      }
    }
  }

  return stats
}

/**
 * AIチャット用のプロンプトを構築
 */
function buildChatPrompt(
  userMessage: string,
  allContexts: any[],
  relevantContexts: any[],
  stats: any,
  conversationHistory: ChatMessage[],
  analysisType: string
): string {
  const prompt = `あなたはInstagramマーケティングの専門AIアシスタントです。
ユーザーの過去の戦略実行データを分析して、パーソナライズされたアドバイスを提供してください。

【ユーザーの戦略実績データ】
- 総戦略実行数: ${stats.totalStrategies}件
- アクティブ戦略: ${stats.activeStrategies}件
- 平均成功率: ${stats.averageSuccessRate}%
- 総フォロワー増加目標: ${stats.totalFollowerGain}人
- 高パフォーマンス戦略: ${stats.highPerformanceStrategies}件（成功率80%以上）
- 最近3ヶ月の戦略: ${stats.recentStrategies}件
- 主要カテゴリ: ${stats.topCategories.join('、') || 'なし'}
- パフォーマンストレンド: ${stats.performanceTrend === 'improving' ? '向上中' : stats.performanceTrend === 'declining' ? '低下傾向' : '安定'}

${relevantContexts.length > 0 ? `
【関連する過去戦略（上位${relevantContexts.length}件）】
${relevantContexts.map((rc, index) => {
  const context = rc.context
  return `
## 戦略${index + 1} (類似度: ${Math.round(rc.similarity * 100)}%)
- 目標: ${context.planData?.goalName || 'Instagram戦略'}
- 期間: ${context.planData?.planPeriod} | 目標: +${context.planData?.followerGain}人
- ブランド: ${context.planData?.brandConcept || '未設定'}
- ターゲット: ${context.planData?.targetAudience || '未設定'}
- 戦略: ${context.planData?.strategyValues?.join('、') || '未設定'}
${context.performance ? `- 実績: 成功率${context.performance.successRate || 'N/A'}% | 実際の増加+${context.performance.actualFollowerGain || 'N/A'}人 | 満足度${context.performance.userRating ? '★'.repeat(context.performance.userRating) : 'N/A'}` : '- 実績: 未入力'}
${context.aiStrategy?.strategy?.title ? `- AI提案: ${context.aiStrategy.strategy.title}` : ''}
`}).join('\n')}
` : ''}

【分析タイプ】
${analysisType === 'performance' ? 'パフォーマンス分析に重点を置いて回答してください。' :
  analysisType === 'trends' ? 'トレンド分析と今後の方向性について回答してください。' :
  analysisType === 'recommendations' ? '具体的な改善提案と次のアクションを提案してください。' :
  '総合的な分析とアドバイスを提供してください。'}

【回答ガイドライン】
1. ユーザーの過去データを具体的に参照して回答してください
2. 成功パターンと改善点を明確に指摘してください
3. 実行可能な具体的アドバイスを提供してください
4. データに基づいた客観的な分析を心がけてください
5. 親しみやすく、励ましの気持ちを込めて回答してください
6. 必要に応じて絵文字を使用して親近感を演出してください

【会話履歴】
${conversationHistory.length > 0 ? 
  conversationHistory.slice(-3).map(msg => 
    `${msg.role === 'user' ? 'ユーザー' : 'AI'}: ${msg.content}`
  ).join('\n') : 
  '（初回の質問です）'
}

上記の情報を踏まえて、ユーザーの質問に対してパーソナライズされた有用なアドバイスを提供してください。`

  return prompt
}

/**
 * チャット履歴の取得
 */
export async function GET(request: NextRequest) {
  try {
    // ユーザー認証
    const authHeader = request.headers.get('Authorization')
    if (!authHeader) {
      return NextResponse.json({ success: false, error: 'Authorization required' }, { status: 401 })
    }

    const decodedToken = await adminAuth.verifyIdToken(authHeader.replace('Bearer ', ''))
    const userId = decodedToken.uid

    // チャット履歴を取得（最新20件）
    let chatHistory: any[] = []
    try {
      const historySnapshot = await adminDb
        .collection('users')
        .doc(userId)
        .collection('chatHistory')
        .doc('instagram')
        .collection('messages')
        .orderBy('createdAt', 'desc')
        .limit(20)
        .get()

      chatHistory = historySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.() || new Date()
      }))
    } catch (historyError) {
      console.error('⚠️ チャット履歴取得エラー:', historyError)
    }

    return NextResponse.json({
      success: true,
      chatHistory,
      chatTips: [
        '「最近の戦略の成果はどう？」- パフォーマンス分析',
        '「フォロワー増加のコツを教えて」- 成功パターン分析', 
        '「次に何をすべき？」- 改善提案',
        '「過去の失敗から学べることは？」- 失敗パターン分析',
        '「トレンドに合わせた戦略は？」- トレンド分析'
      ],
      analysisTypes: [
        { value: 'general', label: '総合分析', description: '全体的な戦略の振り返りとアドバイス' },
        { value: 'performance', label: 'パフォーマンス分析', description: '成功率や実績データの詳細分析' },
        { value: 'trends', label: 'トレンド分析', description: '時系列での変化と今後の方向性' },
        { value: 'recommendations', label: '改善提案', description: '具体的な次のアクションプラン' }
      ]
    })
  } catch (error) {
    console.error('❌ チャット情報取得エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to get chat info' 
    }, { status: 500 })
  }
}

/**
 * AI APIが利用できない場合のフォールバック応答を生成
 */
function generateFallbackResponse(message: string, stats: any, analysisType: string): string {
  const lowerMessage = message.toLowerCase()
  
  // 基本的な統計情報
  const statsText = `
📊 あなたの戦略データ:
• 総戦略数: ${stats.totalStrategies}件
• アクティブ戦略: ${stats.activeStrategies}件
• 平均成功率: ${stats.averageSuccessRate}%
• 総フォロワー増加: ${stats.totalFollowerGain}人
`

  // メッセージの内容に基づいて応答を生成
  if (lowerMessage.includes('成果') || lowerMessage.includes('パフォーマンス')) {
    return `${statsText}

📈 パフォーマンス分析:
現在のデータから、${stats.averageSuccessRate}%の成功率を維持されています。
${stats.performanceTrend === 'improving' ? '📈 改善傾向' : stats.performanceTrend === 'declining' ? '📉 要改善' : '➡️ 安定推移'}が見られます。

詳細な分析には時間がかかる場合があります。しばらく後に再度お試しください。`
  }
  
  if (lowerMessage.includes('フォロワー') || lowerMessage.includes('増加')) {
    return `${statsText}

👥 フォロワー増加について:
これまでに${stats.totalFollowerGain}人のフォロワー増加を達成されています。
成功率${stats.averageSuccessRate}%の戦略を${stats.totalStrategies}件実行中です。

具体的な改善提案については、詳細分析機能をお試しください。`
  }
  
  if (lowerMessage.includes('次') || lowerMessage.includes('何をすべき')) {
    return `${statsText}

🎯 次のアクション提案:
• 現在${stats.activeStrategies}件のアクティブ戦略があります
• ${stats.highPerformanceStrategies}件の高パフォーマンス戦略を参考にしましょう
• トップカテゴリー: ${stats.topCategories.slice(0, 3).join(', ')}

より具体的な提案については、AI分析機能が復旧後にお試しください。`
  }
  
  // デフォルト応答
  return `${statsText}

こんにちは！現在AI機能に一時的な問題が発生していますが、基本的な統計情報をお見せできます。

💡 利用可能な質問例:
• 「最近の成果はどう？」
• 「フォロワー増加のコツは？」
• 「次に何をすべき？」
• 「パフォーマンスを教えて」

詳細な分析については、しばらく後に再度お試しください。`
}
