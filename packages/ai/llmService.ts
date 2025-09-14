/**
 * LLM (Large Language Model) サービス
 * OpenAI GPT-4を使用した高度なAI分析
 */

export interface LLMRequest {
  prompt: string
  maxTokens?: number
  temperature?: number
  model?: string
}

export interface LLMResponse {
  content: string
  model: string
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
  finish_reason: string
}

export interface InstagramAnalysisContext {
  posts: any[]
  engagementAnalysis: any
  performanceAnalysis: any
  timeAnalysis: any
  hashtagAnalysis: any
  contentAnalysis: any
  ragContext?: string
  userProfile?: {
    businessType: string
    targetAudience: string
    contentStrategy: string
    goals: string
  }
}

/**
 * OpenAI GPT-4でテキスト生成
 */
export async function generateWithLLM(request: LLMRequest): Promise<LLMResponse> {
  const openaiApiKey = process.env.OPENAI_API_KEY
  if (!openaiApiKey) {
    throw new Error('OpenAI API Key not found')
  }

  try {
    console.log('🤖 LLM生成開始:', request.prompt.slice(0, 100) + '...')
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: request.model || 'gpt-4o-mini', // コスパ重視
        messages: [
          {
            role: 'system',
            content: 'あなたはInstagramマーケティングの専門家です。データに基づいた具体的で実用的なアドバイスを提供してください。'
          },
          {
            role: 'user',
            content: request.prompt
          }
        ],
        max_tokens: request.maxTokens || 2000,
        temperature: request.temperature || 0.7,
        top_p: 1,
        frequency_penalty: 0,
        presence_penalty: 0
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('❌ OpenAI APIエラー:', response.status, errorText)
      throw new Error(`OpenAI API error: ${response.status}`)
    }

    const data = await response.json()
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      throw new Error('Invalid LLM response format')
    }

    const result: LLMResponse = {
      content: data.choices[0].message.content,
      model: data.model,
      usage: data.usage,
      finish_reason: data.choices[0].finish_reason
    }

    console.log('✅ LLM生成完了:', result.usage.total_tokens, 'tokens使用')
    return result

  } catch (error) {
    console.error('❌ LLM生成エラー:', error)
    throw error
  }
}

/**
 * Instagram分析用のAI分析を実行
 */
export async function performInstagramAIAnalysis(context: InstagramAnalysisContext): Promise<any> {
  try {
    // プロンプトを構築
    const prompt = buildInstagramAnalysisPrompt(context)
    
    // LLMで分析実行
    const llmResponse = await generateWithLLM({
      prompt,
      maxTokens: 3000,
      temperature: 0.7
    })

    // レスポンスをパース
    return parseInstagramAnalysisResponse(llmResponse.content, context)

  } catch (error) {
    console.error('❌ Instagram AI分析エラー:', error)
    // フォールバック: 基本的な分析結果を返す
    return generateFallbackAnalysis(context)
  }
}

/**
 * Instagram分析用のプロンプトを構築
 */
function buildInstagramAnalysisPrompt(context: InstagramAnalysisContext): string {
  const { posts, engagementAnalysis, performanceAnalysis, timeAnalysis, hashtagAnalysis, contentAnalysis, ragContext, userProfile } = context

  let prompt = `# Instagram投稿分析レポート

## 基本データ
- 分析対象投稿数: ${posts.length}件
- エンゲージメント率: ${engagementAnalysis.engagementRate.toFixed(2)}%
- 平均いいね数: ${Math.round(performanceAnalysis.averageLikes)}
- 平均リーチ数: ${Math.round(performanceAnalysis.averageReach)}

## 詳細分析結果
### エンゲージメント分析
- 総エンゲージメント: ${engagementAnalysis.totalEngagement}
- エンゲージメント率: ${engagementAnalysis.engagementRate.toFixed(2)}%
- いいね率: ${engagementAnalysis.likeRate.toFixed(2)}%
- コメント率: ${engagementAnalysis.commentRate.toFixed(2)}%
- 保存率: ${engagementAnalysis.saveRate.toFixed(2)}%

### パフォーマンス分析
- 平均リーチ: ${Math.round(performanceAnalysis.averageReach)}
- 平均いいね: ${Math.round(performanceAnalysis.averageLikes)}
- 平均保存: ${Math.round(performanceAnalysis.averageSaves)}
- 最高パフォーマンス投稿: ${performanceAnalysis.topPerformingPost?.title || 'N/A'}

### 時間分析
- 最適投稿時間: ${timeAnalysis.bestPostingTime || 'N/A'}
- 最適曜日: ${timeAnalysis.bestPostingDay || 'N/A'}
- 投稿頻度: ${timeAnalysis.postingFrequency || 'N/A'}

### ハッシュタグ分析
- 使用ハッシュタグ数: ${hashtagAnalysis.totalHashtags}
- 効果的ハッシュタグ: ${hashtagAnalysis.effectiveHashtags?.join(', ') || 'N/A'}
- ハッシュタグ戦略: ${hashtagAnalysis.strategy || 'N/A'}

### コンテンツ分析
- コンテンツタイプ分布: ${Object.entries(contentAnalysis.typeDistribution).map(([type, count]) => `${type}: ${count}件`).join(', ')}
- 感情分析: ${contentAnalysis.emotionAnalysis || 'N/A'}
- コンテンツ品質スコア: ${contentAnalysis.qualityScore || 'N/A'}

`

  // RAGコンテキストを追加
  if (ragContext) {
    prompt += `\n## 過去の成功戦略データ\n${ragContext}\n`
  }

  // ユーザープロファイルを追加
  if (userProfile) {
    prompt += `\n## ユーザープロファイル
- ビジネスタイプ: ${userProfile.businessType}
- ターゲットオーディエンス: ${userProfile.targetAudience}
- コンテンツ戦略: ${userProfile.contentStrategy}
- 目標: ${userProfile.goals}
`
  }

  prompt += `\n## 分析依頼
上記のデータを基に、以下の形式で詳細な分析レポートを生成してください：

### 1. 総合評価 (100点満点)
- スコア: [数値]
- 理由: [簡潔な説明]

### 2. 強みと改善点
**強み:**
- [具体的な強み1]
- [具体的な強み2]

**改善点:**
- [具体的な改善点1]
- [具体的な改善点2]

### 3. 具体的なアドバイス
**即座に実行できる改善策:**
- [具体的なアクション1]
- [具体的なアクション2]

**中長期的な戦略:**
- [戦略1]
- [戦略2]

### 4. 次回の投稿に向けた提案
- [具体的な提案1]
- [具体的な提案2]

### 5. 業界ベンチマークとの比較
- [比較結果と改善の方向性]

データに基づいた具体的で実用的なアドバイスを提供してください。`

  return prompt
}

/**
 * LLMレスポンスをパース
 */
function parseInstagramAnalysisResponse(content: string, context: InstagramAnalysisContext): any {
  try {
    // 基本的なパース（実際の実装ではより高度なパースが必要）
    const insights = []
    const recommendations = []
    const nextSteps = []

    // スコア抽出
    const scoreMatch = content.match(/スコア:\s*(\d+)/)
    const overallScore = scoreMatch ? parseInt(scoreMatch[1]) : 75

    // 強みと改善点の抽出
    const strengths = extractSection(content, '強み:', '改善点:')
    const improvements = extractSection(content, '改善点:', '具体的なアドバイス')

    // アドバイスの抽出
    const advice = extractSection(content, '即座に実行できる改善策:', '中長期的な戦略')

    // インサイト生成
    if (strengths) {
      insights.push({
        type: 'positive',
        category: 'strengths',
        title: '強み',
        description: strengths,
        confidence: 85
      })
    }

    if (improvements) {
      insights.push({
        type: 'suggestion',
        category: 'improvements',
        title: '改善点',
        description: improvements,
        confidence: 80
      })
    }

    return {
      overallScore,
      insights,
      recommendations: advice ? [advice] : [],
      nextSteps: nextSteps,
      aiAnalysis: content,
      confidence: 85
    }

  } catch (error) {
    console.error('❌ レスポンスパースエラー:', error)
    return generateFallbackAnalysis(context)
  }
}

/**
 * セクション抽出ヘルパー
 */
function extractSection(content: string, startMarker: string, endMarker?: string): string | null {
  const startIndex = content.indexOf(startMarker)
  if (startIndex === -1) return null

  const start = startIndex + startMarker.length
  const end = endMarker ? content.indexOf(endMarker, start) : content.length
  
  if (end === -1) return content.slice(start).trim()
  
  return content.slice(start, end).trim()
}

/**
 * フォールバック分析（LLMが失敗した場合）
 */
function generateFallbackAnalysis(context: InstagramAnalysisContext): any {
  const { engagementAnalysis, performanceAnalysis } = context

  return {
    overallScore: Math.min(95, Math.max(30, engagementAnalysis.engagementRate * 10)),
    insights: [
      {
        type: 'info',
        category: 'fallback',
        title: '基本分析結果',
        description: 'AI分析が利用できないため、基本的な分析結果を表示しています。',
        confidence: 60
      }
    ],
    recommendations: [
      'エンゲージメント率の向上を目指しましょう',
      '投稿の一貫性を保ちましょう',
      'ターゲットオーディエンスに合わせたコンテンツを作成しましょう'
    ],
    nextSteps: [
      '定期的な投稿スケジュールを設定する',
      'ハッシュタグ戦略を見直す',
      'コンテンツの多様性を増やす'
    ],
    aiAnalysis: 'AI分析サービスが一時的に利用できません。基本的な分析結果を表示しています。',
    confidence: 60
  }
}
