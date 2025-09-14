import { NextRequest, NextResponse } from 'next/server'

// 個人化された成功パターンを分析
function analyzePersonalSuccessPatterns(ragContexts: any[]) {
  if (!ragContexts || ragContexts.length === 0) {
    return {
      storyKPI: '-',
      feedKPI: '-',
      reelKPI: '-',
      storyTiming: '09:00',
      feedTiming: '12:00',
      reelTiming: '18:00'
    }
  }

  // 成功した戦略からパターンを抽出
  const successfulContexts = ragContexts.filter(ctx => 
    ctx.context.performance?.successRate >= 70
  )

  if (successfulContexts.length === 0) {
    return {
      storyKPI: '-',
      feedKPI: '-',
      reelKPI: '-',
      storyTiming: '09:00',
      feedTiming: '12:00',
      reelTiming: '18:00'
    }
  }

  // ユーザー個人の成功パターンを分析
  const personalPatterns = analyzeUserPersonalPatterns(successfulContexts)
  
  return {
    storyKPI: personalPatterns.storyKPI || '-',
    feedKPI: personalPatterns.feedKPI || '-',
    reelKPI: personalPatterns.reelKPI || '-',
    storyTiming: personalPatterns.storyTiming || '09:00',
    feedTiming: personalPatterns.feedTiming || '12:00',
    reelTiming: personalPatterns.reelTiming || '18:00'
  }
}

// ユーザー個人のパターンを詳細分析
function analyzeUserPersonalPatterns(successfulContexts: any[]) {
  const patterns = {
    storyKPI: '-',
    feedKPI: '-',
    reelKPI: '-',
    storyTiming: '09:00',
    feedTiming: '12:00',
    reelTiming: '18:00'
  }

  // 各投稿タイプの成功パターンを分析
  const storyContexts = successfulContexts.filter(ctx => 
    ctx.context.aiStrategy?.strategy?.content?.toLowerCase().includes('story')
  )
  const feedContexts = successfulContexts.filter(ctx => 
    ctx.context.aiStrategy?.strategy?.content?.toLowerCase().includes('feed')
  )
  const reelContexts = successfulContexts.filter(ctx => 
    ctx.context.aiStrategy?.strategy?.content?.toLowerCase().includes('reel')
  )

  // ストーリーの成功パターン
  if (storyContexts.length > 0) {
    const avgSuccessRate = storyContexts.reduce((sum, ctx) => 
      sum + (ctx.context.performance?.successRate || 0), 0) / storyContexts.length
    patterns.storyKPI = `保存率: ${Math.round(avgSuccessRate)}%`
    
    // 最適なタイミングを分析
    const timings = storyContexts.map(ctx => extractTimingPattern(ctx.context.aiStrategy?.strategy?.content || ''))
    patterns.storyTiming = findMostCommonTiming(timings) || '09:00'
  }

  // フィードの成功パターン
  if (feedContexts.length > 0) {
    const avgSuccessRate = feedContexts.reduce((sum, ctx) => 
      sum + (ctx.context.performance?.successRate || 0), 0) / feedContexts.length
    patterns.feedKPI = `保存率: ${Math.round(avgSuccessRate)}%`
    
    const timings = feedContexts.map(ctx => extractTimingPattern(ctx.context.aiStrategy?.strategy?.content || ''))
    patterns.feedTiming = findMostCommonTiming(timings) || '12:00'
  }

  // リールの成功パターン
  if (reelContexts.length > 0) {
    const avgSuccessRate = reelContexts.reduce((sum, ctx) => 
      sum + (ctx.context.performance?.successRate || 0), 0) / reelContexts.length
    patterns.reelKPI = `再生率: ${Math.round(avgSuccessRate)}%`
    
    const timings = reelContexts.map(ctx => extractTimingPattern(ctx.context.aiStrategy?.strategy?.content || ''))
    patterns.reelTiming = findMostCommonTiming(timings) || '18:00'
  }

  return patterns
}

// タイミングパターンを抽出
function extractTimingPattern(content: string): string {
  const timeRegex = /(\d{1,2}):(\d{2})/
  const match = content.match(timeRegex)
  return match ? match[0] : '09:00'
}

// 最も多いタイミングを取得
function findMostCommonTiming(timings: string[]): string {
  if (timings.length === 0) return '09:00'
  
  const frequency: { [key: string]: number } = {}
  timings.forEach(timing => {
    frequency[timing] = (frequency[timing] || 0) + 1
  })
  
  return Object.keys(frequency).reduce((a, b) => 
    frequency[a] > frequency[b] ? a : b
  )
}

// 個人化されたハッシュタグ生成
function generatePersonalizedHashtags(userId: string, postType: string, content: string, ragContexts: any[]) {
  if (!ragContexts || ragContexts.length === 0) {
    return generateDefaultHashtags(postType)
  }

  // ユーザーの過去成功パターンからハッシュタグを抽出
  const successfulHashtags = extractSuccessfulHashtags(ragContexts, postType)
  
  if (successfulHashtags.length > 0) {
    // 成功したハッシュタグを優先的に使用
    const personalizedHashtags = successfulHashtags
      .slice(0, 4) // 上位4つを採用
      .concat(generateDefaultHashtags(postType).slice(0, 2)) // デフォルトも追加
      .filter((hashtag, index, array) => array.indexOf(hashtag) === index) // 重複除去
      .slice(0, 6) // 最大6つ
    
    return personalizedHashtags.join(' ')
  }

  return generateDefaultHashtags(postType).join(' ')
}

// 成功したハッシュタグを抽出
function extractSuccessfulHashtags(ragContexts: any[], postType: string): string[] {
  const hashtagFrequency: { [key: string]: number } = {}
  
  ragContexts.forEach(ragContext => {
    const { context } = ragContext
    
    // 成功した戦略のみを対象
    if (context.performance?.successRate >= 70) {
      const content = context.aiStrategy?.strategy?.content || ''
      
      // 投稿タイプが一致する場合のみ
      if (inferPostType(content) === postType) {
        const hashtags = extractHashtagPattern(content)
        hashtags.forEach(hashtag => {
          hashtagFrequency[hashtag] = (hashtagFrequency[hashtag] || 0) + 1
        })
      }
    }
  })
  
  // 頻度順でソートして返す
  return Object.entries(hashtagFrequency)
    .sort(([, a], [, b]) => b - a)
    .map(([hashtag]) => hashtag)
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

// ハッシュタグパターンを抽出
function extractHashtagPattern(content: string): string[] {
  const hashtagRegex = /#[\w\u3040-\u309F\u30A0-\u30FF]+/g
  return content.match(hashtagRegex) || []
}

// デフォルトハッシュタグ生成
function generateDefaultHashtags(postType: string): string[] {
  const defaultHashtags = {
    story: ['#Signal', '#日常', '#ライフスタイル'],
    feed: ['#Signal', '#情報発信', '#ハウツー'],
    reel: ['#Signal', '#リール', '#トレンド']
  }
  
  return defaultHashtags[postType as keyof typeof defaultHashtags] || defaultHashtags.feed
}

// 個人化されたコンテンツ目的を取得
function getPersonalizedContentPurpose(content: string, ragContexts: any[]) {
  if (!ragContexts || ragContexts.length === 0) {
    return getDefaultContentPurpose(content)
  }

  // ユーザーの過去成功パターンから目的を分析
  const successfulPurposes = analyzeSuccessfulPurposes(ragContexts, content)
  
  if (successfulPurposes.length > 0) {
    // 最も成功した目的を返す
    return successfulPurposes[0]
  }

  return getDefaultContentPurpose(content)
}

// 成功した目的を分析
function analyzeSuccessfulPurposes(ragContexts: any[], content: string): string[] {
  const purposeFrequency: { [key: string]: number } = {}
  
  ragContexts.forEach(ragContext => {
    const { context } = ragContext
    
    // 成功した戦略のみを対象
    if (context.performance?.successRate >= 70) {
      const strategyContent = context.aiStrategy?.strategy?.content || ''
      
      // コンテンツの類似性をチェック
      if (isContentSimilar(content, strategyContent)) {
        const purpose = inferContentPurpose(strategyContent)
        purposeFrequency[purpose] = (purposeFrequency[purpose] || 0) + 1
      }
    }
  })
  
  // 頻度順でソートして返す
  return Object.entries(purposeFrequency)
    .sort(([, a], [, b]) => b - a)
    .map(([purpose]) => purpose)
}

// コンテンツの類似性をチェック
function isContentSimilar(content1: string, content2: string): boolean {
  const keywords1 = content1.toLowerCase().split(' ').filter(word => word.length > 2)
  const keywords2 = content2.toLowerCase().split(' ').filter(word => word.length > 2)
  
  const commonKeywords = keywords1.filter(keyword => keywords2.includes(keyword))
  return commonKeywords.length >= 2 // 2つ以上の共通キーワードがあれば類似と判定
}

// コンテンツの目的を推定
function inferContentPurpose(content: string): string {
  const contentLower = content.toLowerCase()
  
  if (contentLower.includes('商品') || contentLower.includes('新商品') || contentLower.includes('販売')) {
    return '商品紹介'
  }
  if (contentLower.includes('ハウツー') || contentLower.includes('淹れ方') || contentLower.includes('方法') || contentLower.includes('やり方')) {
    return '教育コンテンツ'
  }
  if (contentLower.includes('お客様') || contentLower.includes('レビュー') || contentLower.includes('声') || contentLower.includes('体験')) {
    return '信頼構築'
  }
  if (contentLower.includes('キャンペーン') || contentLower.includes('告知') || contentLower.includes('イベント') || contentLower.includes('セール')) {
    return 'プロモーション'
  }
  if (contentLower.includes('日常') || contentLower.includes('ライフスタイル') || contentLower.includes('生活')) {
    return 'ライフスタイル'
  }
  
  return 'エンゲージメント'
}

// デフォルトのコンテンツ目的を取得
function getDefaultContentPurpose(content: string) {
  if (content.includes('商品') || content.includes('新商品')) return '商品紹介'
  if (content.includes('ハウツー') || content.includes('淹れ方')) return '教育コンテンツ'
  if (content.includes('お客様') || content.includes('レビュー')) return '信頼構築'
  if (content.includes('キャンペーン') || content.includes('告知')) return 'プロモーション'
  return 'エンゲージメント'
}

// ユーザー個人の成功パターンを学習したスケジュール生成
function generatePersonalizedSchedule(userId: string, ragContexts: any[], personalTemplates: any) {
  const totalDays = 31
  
  // 過去の成功パターンを分析
  const successPatterns = analyzePersonalSuccessPatterns(ragContexts)
  
  // プロンプトテンプレートからコンテンツを抽出
  const extractContentFromTemplates = (templates: any[]) => {
    if (!templates || !Array.isArray(templates)) return ['デフォルトコンテンツ']
    return templates.map(template => {
      if (typeof template === 'string') return template
      if (template.prompt) {
        // プロンプトからコンテンツを抽出（簡易版）
        return template.prompt.split('を3つ提案してください')[0].split('新しい')[1] || 'コンテンツ'
      }
      return 'コンテンツ'
    })
  }
  
  return {
    story: Array.from({ length: totalDays }, (_, i) => {
      const storyTemplates = personalTemplates.story || []
      const storyContents = extractContentFromTemplates(storyTemplates)
      const contentIndex = i % storyContents.length
      const content = storyContents[contentIndex]
      return {
        day: i + 1,
        content,
        hashtags: generatePersonalizedHashtags(userId, 'story', content, ragContexts),
        expectedKPI: successPatterns.storyKPI || '-',
        status: 'planned',
        timing: successPatterns.storyTiming || '09:00',
        purpose: getPersonalizedContentPurpose(content, ragContexts)
      }
    }),
    feed: Array.from({ length: totalDays }, (_, i) => {
      const feedTemplates = personalTemplates.feed || []
      const feedContents = extractContentFromTemplates(feedTemplates)
      const contentIndex = i % feedContents.length
      const content = feedContents[contentIndex]
      return {
        day: i + 1,
        content,
        hashtags: generatePersonalizedHashtags(userId, 'feed', content, ragContexts),
        expectedKPI: successPatterns.feedKPI || '-',
        status: 'planned',
        timing: successPatterns.feedTiming || '12:00',
        purpose: getPersonalizedContentPurpose(content, ragContexts)
      }
    }),
    reel: Array.from({ length: totalDays }, (_, i) => {
      const reelTemplates = personalTemplates.reel || []
      const reelContents = extractContentFromTemplates(reelTemplates)
      const contentIndex = i % reelContents.length
      const content = reelContents[contentIndex]
      return {
        day: i + 1,
        content,
        hashtags: generatePersonalizedHashtags(userId, 'reel', content, ragContexts),
        expectedKPI: successPatterns.reelKPI || '-',
        status: 'planned',
        timing: successPatterns.reelTiming || '18:00',
        purpose: getPersonalizedContentPurpose(content, ragContexts)
      }
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, ragContexts, personalTemplates } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId is required' },
        { status: 400 }
      )
    }

    console.log('🎯 BFF 個人化スケジュール生成開始:', { userId })

    // 個人化されたスケジュールを生成
    const personalizedSchedule = generatePersonalizedSchedule(userId, ragContexts || [], personalTemplates || {})

    console.log('✅ BFF 個人化スケジュール生成完了:', {
      story: personalizedSchedule.story.length,
      feed: personalizedSchedule.feed.length,
      reel: personalizedSchedule.reel.length
    })

    return NextResponse.json({
      success: true,
      data: personalizedSchedule
    })

  } catch (error) {
    console.error('❌ BFF 個人化スケジュール生成エラー:', error)
    return NextResponse.json(
      { success: false, error: '個人化スケジュール生成に失敗しました' },
      { status: 500 }
    )
  }
}
