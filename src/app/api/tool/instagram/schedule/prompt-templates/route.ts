import { NextRequest, NextResponse } from 'next/server'
import { db } from '../../../../../../lib/firebase'
import { collection, doc, setDoc, getDocs, query, where, orderBy, limit } from 'firebase/firestore'

// 成功部分=テンプレ化、失敗部分=AIに投げ直しの統合処理
export async function POST(request: NextRequest) {
  try {
    const { userId, ragContexts, planData } = await request.json()

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId is required' },
        { status: 400 }
      )
    }

    console.log('🎯 プロンプトテンプレート統合処理開始:', { userId })

    // 1. RAG成功パターンを抽出してプロンプトテンプレート化
    const successfulTemplates = await generateSuccessfulPromptTemplates(userId, ragContexts || [])
    
    // 2. 失敗部分をAIに投げ直し
    const aiGeneratedTemplates = await generateAITemplates(userId, planData, {
      exclude: successfulTemplates
    })

    // 3. 成功部分とAI生成部分を統合
    const integratedTemplates = {
      story: {
        successful: successfulTemplates.story,
        aiGenerated: aiGeneratedTemplates.story,
        total: successfulTemplates.story.length + aiGeneratedTemplates.story.length
      },
      feed: {
        successful: successfulTemplates.feed,
        aiGenerated: aiGeneratedTemplates.feed,
        total: successfulTemplates.feed.length + aiGeneratedTemplates.feed.length
      },
      reel: {
        successful: successfulTemplates.reel,
        aiGenerated: aiGeneratedTemplates.reel,
        total: successfulTemplates.reel.length + aiGeneratedTemplates.reel.length
      }
    }

    // 4. Firestoreに保存（オプション）
    await savePromptTemplatesToFirestore(userId, integratedTemplates)

    console.log('✅ プロンプトテンプレート統合完了:', {
      story: integratedTemplates.story.total,
      feed: integratedTemplates.feed.total,
      reel: integratedTemplates.reel.total
    })

    return NextResponse.json({
      success: true,
      data: integratedTemplates
    })

  } catch (error) {
    console.error('❌ プロンプトテンプレート統合エラー:', error)
    return NextResponse.json(
      { success: false, error: 'プロンプトテンプレート統合に失敗しました' },
      { status: 500 }
    )
  }
}

// RAG成功パターンからプロンプトテンプレートを生成
async function generateSuccessfulPromptTemplates(userId: string, ragContexts: any[]) {
  if (!ragContexts || ragContexts.length === 0) {
    return { story: [], feed: [], reel: [] }
  }

  const successfulPosts = extractSuccessfulPosts(ragContexts)
  
  return {
    story: generatePromptTemplates(successfulPosts.filter(p => p.type === 'story'), 'story'),
    feed: generatePromptTemplates(successfulPosts.filter(p => p.type === 'feed'), 'feed'),
    reel: generatePromptTemplates(successfulPosts.filter(p => p.type === 'reel'), 'reel')
  }
}

// AI生成テンプレート（失敗部分の補完）
async function generateAITemplates(userId: string, planData: any, options: { exclude: any }) {
  // 実際の実装では、AI APIを呼び出してテンプレートを生成
  // ここでは簡易版としてデフォルトテンプレートを返す
  
  const defaultTemplates = getDefaultPromptTemplates()
  
  return {
    story: defaultTemplates.story.map(template => ({
      ...template,
      source: 'ai_generated',
      prompt: `[AI生成] ${template.prompt}`
    })),
    feed: defaultTemplates.feed.map(template => ({
      ...template,
      source: 'ai_generated',
      prompt: `[AI生成] ${template.prompt}`
    })),
    reel: defaultTemplates.reel.map(template => ({
      ...template,
      source: 'ai_generated',
      prompt: `[AI生成] ${template.prompt}`
    }))
  }
}

// 成功した投稿パターンを抽出
function extractSuccessfulPosts(ragContexts: any[]) {
  const successfulPosts: any[] = []
  
  ragContexts.forEach(ragContext => {
    const { context } = ragContext
    
    // パフォーマンスデータから成功した投稿を抽出
    if (context.performance?.successRate >= 70) {
      if (context.aiStrategy?.strategy?.content) {
        const content = context.aiStrategy.strategy.content
        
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
  
  return 'feed'
}

// コンテンツパターンを抽出
function extractContentPattern(content: string): string {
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

// プロンプトテンプレートを生成
function generatePromptTemplates(patterns: any[], postType: string): any[] {
  if (patterns.length === 0) {
    return []
  }

  return patterns
    .sort((a, b) => b.kpi - a.kpi)
    .slice(0, 5)
    .map(pattern => ({
      type: pattern.type,
      prompt: generatePromptFromPattern(pattern, postType),
      source: 'rag_success',
      kpi: pattern.kpi,
      createdAt: new Date().toISOString()
    }))
    .filter((template, index, array) => 
      array.findIndex(t => t.prompt === template.prompt) === index
    )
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
      }
    ],
    feed: [
      {
        type: 'feed',
        prompt: 'フィード投稿でエンゲージメントが高いコンテンツパターンを参考に、新しいフィードアイデアを3つ提案してください。',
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
      }
    ]
  }
}

// Firestoreにプロンプトテンプレートを保存
async function savePromptTemplatesToFirestore(userId: string, templates: any) {
  try {
    console.log('💾 Firestoreにプロンプトテンプレートを保存開始:', { userId })
    
    const userRef = doc(db, 'users', userId)
    const promptTemplatesRef = collection(userRef, 'promptTemplates')
    
    // 各投稿タイプのテンプレートを保存
    for (const [postType, typeTemplates] of Object.entries(templates)) {
      if (typeTemplates && typeof typeTemplates === 'object') {
        // 成功パターンとAI生成パターンを分けて保存
        const successfulTemplates = typeTemplates.successful || []
        const aiGeneratedTemplates = typeTemplates.aiGenerated || []
        
        // 成功パターンを保存
        for (const template of successfulTemplates) {
          const templateRef = doc(promptTemplatesRef, `${postType}_success_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
          await setDoc(templateRef, {
            ...template,
            postType,
            category: 'successful',
            savedAt: new Date().toISOString()
          })
        }
        
        // AI生成パターンを保存
        for (const template of aiGeneratedTemplates) {
          const templateRef = doc(promptTemplatesRef, `${postType}_ai_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`)
          await setDoc(templateRef, {
            ...template,
            postType,
            category: 'ai_generated',
            savedAt: new Date().toISOString()
          })
        }
      }
    }
    
    console.log('✅ Firestore保存完了')
    
  } catch (error) {
    console.error('❌ Firestore保存エラー:', error)
    // エラーが発生しても処理は継続
  }
}

// Firestoreからプロンプトテンプレートを取得
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const postType = searchParams.get('postType') // 'story', 'feed', 'reel', or 'all'
    
    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId is required' },
        { status: 400 }
      )
    }

    console.log('📖 Firestoreからプロンプトテンプレートを取得:', { userId, postType })
    
    const userRef = doc(db, 'users', userId)
    const promptTemplatesRef = collection(userRef, 'promptTemplates')
    
    let q = query(promptTemplatesRef, orderBy('savedAt', 'desc'), limit(50))
    
    if (postType && postType !== 'all') {
      q = query(promptTemplatesRef, where('postType', '==', postType), orderBy('savedAt', 'desc'), limit(50))
    }
    
    const snapshot = await getDocs(q)
    const templates = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }))
    
    // 投稿タイプ別に整理
    const organizedTemplates = {
      story: templates.filter(t => t.postType === 'story'),
      feed: templates.filter(t => t.postType === 'feed'),
      reel: templates.filter(t => t.postType === 'reel')
    }
    
    console.log('✅ Firestore取得完了:', {
      total: templates.length,
      story: organizedTemplates.story.length,
      feed: organizedTemplates.feed.length,
      reel: organizedTemplates.reel.length
    })
    
    return NextResponse.json({
      success: true,
      data: organizedTemplates
    })
    
  } catch (error) {
    console.error('❌ Firestore取得エラー:', error)
    return NextResponse.json(
      { success: false, error: 'プロンプトテンプレートの取得に失敗しました' },
      { status: 500 }
    )
  }
}
