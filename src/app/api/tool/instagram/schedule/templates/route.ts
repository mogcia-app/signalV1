import { NextRequest, NextResponse } from 'next/server'

// ユーザー固有のプロンプトテンプレートを動的生成
function generateUserSpecificTemplates(userId: string, ragContexts: any[]) {
  if (!ragContexts || ragContexts.length === 0) {
    return getDefaultPromptTemplates()
  }

  // 成功した投稿パターンを分析
  const successfulPosts = extractSuccessfulPosts(ragContexts)
  
  // 投稿タイプ別に成功パターンを分類
  const storyPatterns = successfulPosts.filter(p => p.type === 'story')
  const feedPatterns = successfulPosts.filter(p => p.type === 'feed')
  const reelPatterns = successfulPosts.filter(p => p.type === 'reel')

  return {
    story: generatePromptTemplates(storyPatterns, 'story'),
    feed: generatePromptTemplates(feedPatterns, 'feed'),
    reel: generatePromptTemplates(reelPatterns, 'reel')
  }
}

// 成功した投稿パターンを抽出
function extractSuccessfulPosts(ragContexts: any[]) {
  const successfulPosts: any[] = []
  
  ragContexts.forEach(ragContext => {
    const { context } = ragContext
    
    // パフォーマンスデータから成功した投稿を抽出
    if (context.performance?.successRate >= 70) {
      // AI戦略から投稿パターンを抽出
      if (context.aiStrategy?.strategy?.content) {
        const content = context.aiStrategy.strategy.content
        
        // 投稿タイプを推定
        const postType = inferPostType(content)
        
        successfulPosts.push({
          type: postType,
          content: extractContentPattern(content),
          hashtags: extractHashtagPattern(content),
          timing: extractTimingPattern(content),
          kpi: context.performance.actualFollowerGain || 0
        })
      }
    }
  })
  
  return successfulPosts
}

// 投稿タイプを推定
function inferPostType(content: string): 'story' | 'feed' | 'reel' {
  const contentLower = content.toLowerCase()
  
  if (contentLower.includes('ストーリー') || contentLower.includes('story')) return 'story'
  if (contentLower.includes('リール') || contentLower.includes('reel')) return 'reel'
  if (contentLower.includes('フィード') || contentLower.includes('feed')) return 'feed'
  
  // デフォルトはフィード
  return 'feed'
}

// コンテンツパターンを抽出
function extractContentPattern(content: string): string {
  // 実際の実装では、より詳細なパターン抽出が必要
  // ここでは簡易版として、キーワードベースで抽出
  const keywords = content.split(' ').filter(word => word.length > 2)
  return keywords.slice(0, 3).join(' ')
}

// ハッシュタグパターンを抽出
function extractHashtagPattern(content: string): string[] {
  const hashtagRegex = /#[\w\u3040-\u309F\u30A0-\u30FF]+/g
  return content.match(hashtagRegex) || []
}

// タイミングパターンを抽出
function extractTimingPattern(content: string): string {
  const timeRegex = /(\d{1,2}):(\d{2})/
  const match = content.match(timeRegex)
  return match ? match[0] : '09:00'
}

// プロンプトテンプレートを生成（成功パターンから）
function generatePromptTemplates(patterns: any[], postType: string): any[] {
  if (patterns.length === 0) {
    return getDefaultPromptTemplates()[postType as keyof ReturnType<typeof getDefaultPromptTemplates>]
  }

  // 成功パターンからプロンプトテンプレートを生成
  const promptTemplates = patterns
    .sort((a, b) => b.kpi - a.kpi) // KPI順でソート
    .slice(0, 5) // 上位5パターンを採用
    .map(pattern => ({
      type: pattern.type,
      prompt: generatePromptFromPattern(pattern, postType),
      source: 'rag_success', // RAG成功パターンから生成
      kpi: pattern.kpi,
      createdAt: new Date().toISOString()
    }))
    .filter((template, index, array) => 
      array.findIndex(t => t.prompt === template.prompt) === index
    ) // 重複除去

  // デフォルトプロンプトテンプレートとマージ
  const defaultTemplates = getDefaultPromptTemplates()[postType as keyof ReturnType<typeof getDefaultPromptTemplates>]
  return [...promptTemplates, ...defaultTemplates].slice(0, 8) // 最大8パターン
}

// 成功パターンからプロンプトを生成
function generatePromptFromPattern(pattern: any, postType: string): string {
  const { content, hashtags, timing, kpi } = pattern
  
  return `過去に効果が高かった${postType}投稿の特徴:
- コンテンツ: ${content}
- ハッシュタグ: ${hashtags.join(', ')}
- 投稿日時: ${timing}
- 実績KPI: ${kpi}

この特徴を活かしつつ、新しい${postType}のアイデアを3つ提案してください。`
}

// デフォルトプロンプトテンプレート
function getDefaultPromptTemplates() {
  return {
    story: [
      {
        type: 'story',
        prompt: 'ストーリー投稿で人気のコンテンツパターンを参考に、新しいストーリーアイデアを3つ提案してください。',
        source: 'default',
        kpi: 0,
        createdAt: new Date().toISOString()
      },
      {
        type: 'story',
        prompt: '日常の小さな発見やハイライトを魅力的に伝えるストーリーアイデアを3つ提案してください。',
        source: 'default',
        kpi: 0,
        createdAt: new Date().toISOString()
      }
    ],
    feed: [
      {
        type: 'feed',
        prompt: 'フィード投稿でエンゲージメントが高いコンテンツパターンを参考に、新しいフィードアイデアを3つ提案してください。',
        source: 'default',
        kpi: 0,
        createdAt: new Date().toISOString()
      },
      {
        type: 'feed',
        prompt: '商品紹介やハウツー記事など、価値提供型のフィードアイデアを3つ提案してください。',
        source: 'default',
        kpi: 0,
        createdAt: new Date().toISOString()
      }
    ],
    reel: [
      {
        type: 'reel',
        prompt: 'リール投稿でバズりやすいコンテンツパターンを参考に、新しいリールアイデアを3つ提案してください。',
        source: 'default',
        kpi: 0,
        createdAt: new Date().toISOString()
      },
      {
        type: 'reel',
        prompt: 'ハウツー動画やトレンドを活用したリールアイデアを3つ提案してください。',
        source: 'default',
        kpi: 0,
        createdAt: new Date().toISOString()
      }
    ]
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, ragContexts } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId is required' },
        { status: 400 }
      )
    }

    console.log('🎨 BFF テンプレート生成開始:', { userId })

    // ユーザー固有のテンプレートを生成
    const personalTemplates = generateUserSpecificTemplates(userId, ragContexts || [])

    console.log('✅ BFF テンプレート生成完了:', {
      story: personalTemplates.story.length,
      feed: personalTemplates.feed.length,
      reel: personalTemplates.reel.length
    })

    return NextResponse.json({
      success: true,
      data: personalTemplates
    })

  } catch (error) {
    console.error('❌ BFF テンプレート生成エラー:', error)
    return NextResponse.json(
      { success: false, error: 'テンプレート生成に失敗しました' },
      { status: 500 }
    )
  }
}
