import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { findRelevantContexts, findKeywordBasedContexts } from '../../../../../../packages/ai/ragService'
import { generateEmbedding } from '../../../../../../packages/ai/embeddings'

interface SearchRequest {
  query: string
  searchType?: 'semantic' | 'keyword' | 'hybrid'
  topK?: number
  minSimilarity?: number
  filters?: {
    status?: 'active' | 'archived'
    dateRange?: {
      start: string
      end: string
    }
    performanceRange?: {
      minSuccessRate?: number
      minRating?: number
    }
    categories?: string[]
  }
}

interface SearchResult {
  contexts: any[]
  searchStats: {
    totalFound: number
    searchType: string
    processingTime: number
    query: string
    semanticResults?: number
    keywordResults?: number
  }
  suggestions?: string[]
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

    const body: SearchRequest = await request.json()
    const { 
      query, 
      searchType = 'hybrid',
      topK = 10,
      minSimilarity = 0.6,
      filters = {}
    } = body

    if (!query || query.trim().length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Search query is required' 
      }, { status: 400 })
    }

    console.log('🔍 自然言語検索開始:', { userId, query: query.slice(0, 50), searchType, topK })

    let searchResults: any[] = []
    let semanticResults = 0
    let keywordResults = 0

    // ハイブリッド検索または意味検索
    if (searchType === 'semantic' || searchType === 'hybrid') {
      try {
        console.log('🧠 意味検索実行中...')
        const ragResult = await findRelevantContexts(userId, query, {
          topK: Math.ceil(topK * 0.7), // ハイブリッドの場合は70%を意味検索に
          minSimilarity,
          sns: 'instagram',
          includePerformanceData: true
        })
        
        searchResults.push(...ragResult.relevantContexts.map(rc => ({
          ...rc.context,
          searchScore: rc.similarity,
          searchType: 'semantic',
          relevanceScore: rc.relevanceScore
        })))
        
        semanticResults = ragResult.relevantContexts.length
        console.log('✅ 意味検索完了:', semanticResults, '件')
      } catch (error) {
        console.error('⚠️ 意味検索エラー:', error)
      }
    }

    // ハイブリッド検索またはキーワード検索
    if (searchType === 'keyword' || searchType === 'hybrid') {
      try {
        console.log('🏷️ キーワード検索実行中...')
        const keywords = extractSearchKeywords(query)
        const keywordContexts = await findKeywordBasedContexts(userId, keywords, {
          topK: searchType === 'hybrid' ? Math.ceil(topK * 0.3) : topK,
          sns: 'instagram'
        })
        
        // 重複除去（意味検索の結果と重複しないもの）
        const existingIds = new Set(searchResults.map(r => r.id))
        const uniqueKeywordResults = keywordContexts.filter(ctx => !existingIds.has(ctx.id))
        
        searchResults.push(...uniqueKeywordResults.map(ctx => ({
          ...ctx,
          searchScore: 0.5, // キーワード検索のデフォルトスコア
          searchType: 'keyword',
          relevanceScore: 50
        })))
        
        keywordResults = uniqueKeywordResults.length
        console.log('✅ キーワード検索完了:', keywordResults, '件')
      } catch (error) {
        console.error('⚠️ キーワード検索エラー:', error)
      }
    }

    // フィルタリング適用
    if (filters.status) {
      searchResults = searchResults.filter(ctx => ctx.status === filters.status)
    }

    if (filters.dateRange) {
      const startDate = new Date(filters.dateRange.start)
      const endDate = new Date(filters.dateRange.end)
      searchResults = searchResults.filter(ctx => {
        const createdAt = new Date(ctx.createdAt)
        return createdAt >= startDate && createdAt <= endDate
      })
    }

    if (filters.performanceRange) {
      searchResults = searchResults.filter(ctx => {
        const performance = ctx.performance
        if (!performance) return false
        
        if (filters.performanceRange!.minSuccessRate && 
            (!performance.successRate || performance.successRate < filters.performanceRange!.minSuccessRate)) {
          return false
        }
        
        if (filters.performanceRange!.minRating && 
            (!performance.userRating || performance.userRating < filters.performanceRange!.minRating)) {
          return false
        }
        
        return true
      })
    }

    if (filters.categories && filters.categories.length > 0) {
      searchResults = searchResults.filter(ctx => 
        ctx.searchMetadata?.categoryTags?.some((tag: string) => 
          filters.categories!.includes(tag)
        )
      )
    }

    // スコア順にソート
    searchResults.sort((a, b) => {
      // 意味検索結果を優先し、その後スコア順
      if (a.searchType === 'semantic' && b.searchType !== 'semantic') return -1
      if (b.searchType === 'semantic' && a.searchType !== 'semantic') return 1
      return (b.searchScore || 0) - (a.searchScore || 0)
    })

    // 上位K件に制限
    const finalResults = searchResults.slice(0, topK)

    // 検索提案の生成
    const suggestions = generateSearchSuggestions(query, finalResults)

    const processingTime = Date.now() - startTime

    console.log('✅ 自然言語検索完了:', {
      found: finalResults.length,
      semantic: semanticResults,
      keyword: keywordResults,
      processingTime: `${processingTime}ms`
    })

    const result: SearchResult = {
      contexts: finalResults,
      searchStats: {
        totalFound: finalResults.length,
        searchType,
        processingTime,
        query,
        semanticResults,
        keywordResults
      },
      suggestions
    }

    return NextResponse.json({
      success: true,
      ...result
    })

  } catch (error) {
    const processingTime = Date.now() - startTime
    console.error('❌ 自然言語検索エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Search failed',
      processingTime
    }, { status: 500 })
  }
}

/**
 * クエリからキーワードを抽出
 */
function extractSearchKeywords(query: string): string[] {
  const keywords: string[] = []
  
  // 日本語キーワード抽出
  const japaneseMatches = query.match(/[ァ-ヶー]+|[あ-ん]+|[一-龯]+/g)
  if (japaneseMatches) {
    keywords.push(...japaneseMatches.filter(m => m.length >= 2))
  }
  
  // 英数字キーワード抽出
  const englishMatches = query.match(/[a-zA-Z0-9]+/g)
  if (englishMatches) {
    keywords.push(...englishMatches.filter(m => m.length >= 2))
  }
  
  // よくある検索パターンのマッピング
  const commonPatterns = [
    { pattern: /フォロワー.*増加|増加.*フォロワー|フォロワー.*伸ば/i, keyword: 'フォロワー増加' },
    { pattern: /エンゲージメント|いいね.*増|保存.*増/i, keyword: 'エンゲージメント' },
    { pattern: /リール|reels?/i, keyword: 'リール' },
    { pattern: /ストーリー|story|stories/i, keyword: 'ストーリー' },
    { pattern: /ブランディング|ブランド.*構築/i, keyword: 'ブランディング' },
    { pattern: /キャンペーン|campaign/i, keyword: 'キャンペーン' },
    { pattern: /UGC|ユーザー.*生成/i, keyword: 'UGC' },
    { pattern: /ハッシュタグ|hashtag/i, keyword: 'ハッシュタグ' }
  ]
  
  for (const { pattern, keyword } of commonPatterns) {
    if (pattern.test(query)) {
      keywords.push(keyword)
    }
  }
  
  return [...new Set(keywords)] // 重複除去
}

/**
 * 検索提案を生成
 */
function generateSearchSuggestions(query: string, results: any[]): string[] {
  const suggestions: string[] = []
  
  // 検索結果から共通キーワードを抽出
  const allKeywords: string[] = []
  results.forEach(result => {
    if (result.searchMetadata?.searchKeywords) {
      allKeywords.push(...result.searchMetadata.searchKeywords)
    }
  })
  
  // 頻出キーワードを提案に
  const keywordCounts = allKeywords.reduce((acc, keyword) => {
    acc[keyword] = (acc[keyword] || 0) + 1
    return acc
  }, {} as Record<string, number>)
  
  const topKeywords = Object.entries(keywordCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3)
    .map(([keyword]) => keyword)
  
  // 関連検索提案を生成
  if (topKeywords.length > 0) {
    suggestions.push(`${topKeywords[0]}の成功事例`)
    if (topKeywords[1]) {
      suggestions.push(`${topKeywords[1]}で高評価の戦略`)
    }
  }
  
  // 一般的な検索提案
  if (results.length > 0) {
    const hasHighPerformance = results.some(r => r.performance?.successRate >= 80)
    if (hasHighPerformance) {
      suggestions.push('成功率80%以上の戦略')
    }
    
    const hasRecentResults = results.some(r => {
      const threeMonthsAgo = new Date()
      threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)
      return new Date(r.createdAt) > threeMonthsAgo
    })
    
    if (hasRecentResults) {
      suggestions.push('最近3ヶ月の戦略')
    }
  }
  
  // デフォルト提案
  if (suggestions.length === 0) {
    suggestions.push(
      'フォロワー増加に成功した戦略',
      'エンゲージメント向上の事例',
      '最近の高評価戦略'
    )
  }
  
  return suggestions.slice(0, 5) // 最大5件
}

export async function GET(request: NextRequest) {
  try {
    // 検索履歴や人気検索クエリを返すことも可能
    return NextResponse.json({
      success: true,
      popularQueries: [
        'フォロワー増加に成功した戦略',
        'リール投稿で効果があった事例',
        'エンゲージメント率が高い戦略',
        'ブランディングに成功した投稿',
        '最近の高評価戦略'
      ],
      searchTips: [
        '具体的なキーワードで検索すると精度が上がります',
        '「成功した」「効果があった」などの結果を含めて検索してみてください',
        '期間や成功率でフィルタリングも可能です'
      ]
    })
  } catch (error) {
    console.error('❌ 検索情報取得エラー:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Failed to get search info' 
    }, { status: 500 })
  }
}
