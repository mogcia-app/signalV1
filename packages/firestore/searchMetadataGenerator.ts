import { SearchMetadata, MasterPlanContext } from '../schemas/masterContext'

/**
 * マスターコンテキストから検索用メタデータを自動生成
 */
export function generateSearchMetadata(context: Omit<MasterPlanContext, 'searchMetadata' | 'performance'>): SearchMetadata {
  const keywords = new Set<string>()
  const categoryTags = new Set<string>()
  
  // プランデータからキーワード抽出
  if (context.planData) {
    const { planData } = context
    
    // ブランドコンセプトから
    if (planData.brandConcept) {
      extractKeywords(planData.brandConcept).forEach(k => keywords.add(k))
    }
    
    // ターゲット層から
    if (planData.targetAudience) {
      extractKeywords(planData.targetAudience).forEach(k => keywords.add(k))
    }
    
    // 目標カテゴリから
    if (planData.goalCategory) {
      keywords.add(planData.goalCategory)
      categoryTags.add(mapGoalCategoryToTag(planData.goalCategory))
    }
    
    // 戦略値から
    if (planData.strategyValues) {
      planData.strategyValues.forEach(strategy => {
        keywords.add(strategy)
        categoryTags.add(mapStrategyToTag(strategy))
      })
    }
    
    // フォロワー増加数による分類
    if (planData.followerGain) {
      if (planData.followerGain >= 1000) {
        categoryTags.add('aggressive-growth')
      } else if (planData.followerGain >= 500) {
        categoryTags.add('moderate-growth')
      } else {
        categoryTags.add('steady-growth')
      }
    }
    
    // 期間による分類
    if (planData.planPeriod) {
      keywords.add(planData.planPeriod)
      categoryTags.add(mapPeriodToTag(planData.planPeriod))
    }
  }
  
  // AI戦略からキーワード抽出
  if (context.aiStrategy) {
    const { aiStrategy } = context
    
    // 戦略タイトルから
    if (aiStrategy.strategy?.title) {
      extractKeywords(aiStrategy.strategy.title).forEach(k => keywords.add(k))
    }
    
    // 世界観から
    if (aiStrategy.worldView) {
      if (aiStrategy.worldView.tone) {
        keywords.add(aiStrategy.worldView.tone)
      }
      if (aiStrategy.worldView.mainColor) {
        keywords.add(aiStrategy.worldView.mainColor)
      }
    }
    
    // 投稿タイプから
    [...(aiStrategy.feedPosts || []), ...(aiStrategy.reelPosts || []), ...(aiStrategy.storyPosts || [])].forEach(post => {
      if (post.type) keywords.add(post.type)
      if (post.journeyStage) keywords.add(post.journeyStage)
    })
  }
  
  // シミュレーション結果から
  if (context.simulation) {
    const { simulation } = context
    
    if (simulation.feasibilityLevel) {
      keywords.add(simulation.feasibilityLevel)
      categoryTags.add(`feasibility-${simulation.feasibilityLevel}`)
    }
  }
  
  // 季節・時期の推測
  const now = new Date()
  const month = now.getMonth() + 1
  const seasonTag = getSeasonTag(month)
  if (seasonTag) categoryTags.add(seasonTag)
  
  // 検索用要約の生成
  const searchSummary = generateSearchSummary(context)
  
  return {
    searchKeywords: Array.from(keywords).filter(k => k.length > 1), // 1文字以下は除外
    categoryTags: Array.from(categoryTags),
    searchSummary,
    // embedding は Phase 2 で追加
  }
}

/**
 * テキストからキーワードを抽出（改良版）
 */
function extractKeywords(text: string): string[] {
  const keywords: string[] = []
  
  // よく使われる単語パターンを定義
  const commonPatterns = [
    // 年齢層
    /\d+代/g,
    /\d+歳/g,
    /[0-9０-９]+代/g,
    
    // 場所・地域
    /都内|東京|大阪|名古屋|福岡|札幌|仙台/g,
    /関東|関西|九州|北海道|東北|中部|四国|中国地方/g,
    
    // 職業・属性
    /会社員|学生|主婦|フリーランス|経営者|医師|看護師|教師|デザイナー|エンジニア/g,
    /サラリーマン|OL|大学生|高校生|専業主婦|パート/g,
    
    // ライフスタイル
    /一人暮らし|家族|夫婦|子育て|共働き|在宅ワーク|テレワーク/g,
    /ミニマリスト|節約|投資|副業|起業/g,
    
    // 興味・趣味
    /料理|グルメ|旅行|ファッション|美容|健康|フィットネス|読書|映画|音楽/g,
    /カフェ|コーヒー|スイーツ|お酒|ワイン|ビール/g,
    /アウトドア|キャンプ|登山|海|山|自然/g,
    
    // 業界・分野
    /IT|tech|テック|スタートアップ|ベンチャー|金融|保険|不動産|教育|医療|介護/g,
    /飲食|小売|EC|通販|マーケティング|広告|デザイン|クリエイティブ/g,
    
    // SNS関連
    /インフルエンサー|フォロワー|いいね|保存|シェア|拡散|バズ|トレンド/g,
    /リール|ストーリー|フィード|IGTV|ライブ配信/g
  ]
  
  // パターンマッチングでキーワード抽出
  commonPatterns.forEach(pattern => {
    const matches = text.match(pattern)
    if (matches) {
      matches.forEach(match => {
        keywords.push(match)
      })
    }
  })
  
  // 区切り文字で分割して意味のある単語を抽出
  const separators = /[、。！？\s\n\r・\/｜\|]/
  const words = text.split(separators).filter(word => {
    const trimmed = word.trim()
    return trimmed.length >= 2 && trimmed.length <= 15
  })
  
  // より意味のある単語を優先的に抽出
  words.forEach(word => {
    const trimmed = word.trim()
    
    // 明らかに意味のない断片を除外
    const meaninglessPatterns = [
      /^[ぁ-んァ-ン]{1,2}$/,  // 1-2文字のひらがな・カタカナのみ
      /^[、。！？\s]+$/,       // 記号のみ
      /^[0-9]+$/,              // 数字のみ
      /^[a-zA-Z]{1}$/          // 1文字の英字
    ]
    
    const isMeaningless = meaninglessPatterns.some(pattern => pattern.test(trimmed))
    if (!isMeaningless) {
      keywords.push(trimmed)
    }
  })
  
  // 英数字の単語も抽出（改良版）
  const alphaMatches = text.match(/[a-zA-Z0-9]+/g)
  if (alphaMatches) {
    alphaMatches.forEach(match => {
      if (match.length >= 2 && match.length <= 10) {
        keywords.push(match.toLowerCase())
      }
    })
  }
  
  // 重複を除去して返す
  return Array.from(new Set(keywords)).filter(k => k.length >= 2)
}

/**
 * 目標カテゴリをタグにマッピング
 */
function mapGoalCategoryToTag(category: string): string {
  const mapping: Record<string, string> = {
    'follower': 'growth-focused',
    'engagement': 'engagement-focused',
    'like': 'like-focused',
    'save': 'save-focused',
    'reach': 'reach-focused',
    'impressions': 'awareness-focused',
    'branding': 'brand-focused',
    'profile': 'traffic-focused'
  }
  
  return mapping[category] || 'general-goal'
}

/**
 * 戦略をタグにマッピング
 */
function mapStrategyToTag(strategy: string): string {
  const mapping: Record<string, string> = {
    'フィード投稿強化': 'feed-focused',
    'リール中心運用': 'reel-focused',
    'ストーリーで交流を深める': 'story-focused',
    'UGC活用': 'ugc-strategy',
    'キャンペーン実施': 'campaign-strategy',
    '広告実施': 'paid-strategy',
    'コメント促進': 'engagement-strategy',
    'カルーセル導線設計': 'carousel-strategy',
    'ハッシュタグ見直し': 'hashtag-strategy'
  }
  
  return mapping[strategy] || 'general-strategy'
}

/**
 * 期間をタグにマッピング
 */
function mapPeriodToTag(period: string): string {
  const mapping: Record<string, string> = {
    '1ヶ月': 'short-term',
    '3ヶ月': 'medium-term',
    '6ヶ月': 'long-term',
    '1年': 'yearly-plan'
  }
  
  return mapping[period] || 'custom-period'
}

/**
 * 月から季節タグを取得
 */
function getSeasonTag(month: number): string | null {
  if (month >= 3 && month <= 5) return 'spring'
  if (month >= 6 && month <= 8) return 'summer'
  if (month >= 9 && month <= 11) return 'autumn'
  if (month === 12 || month <= 2) return 'winter'
  return null
}

/**
 * 検索用要約を生成
 */
function generateSearchSummary(context: Omit<MasterPlanContext, 'searchMetadata' | 'performance'>): string {
  const parts: string[] = []
  
  if (context.planData?.brandConcept) {
    parts.push(`${context.planData.brandConcept}`)
  }
  
  if (context.planData?.targetAudience) {
    parts.push(`ターゲット: ${context.planData.targetAudience}`)
  }
  
  if (context.planData?.followerGain && context.planData?.planPeriod) {
    parts.push(`目標: ${context.planData.followerGain}人増加/${context.planData.planPeriod}`)
  }
  
  if (context.planData?.strategyValues && context.planData.strategyValues.length > 0) {
    parts.push(`戦略: ${context.planData.strategyValues.slice(0, 3).join('、')}`)
  }
  
  if (context.aiStrategy?.strategy?.title) {
    parts.push(`AI提案: ${context.aiStrategy.strategy.title}`)
  }
  
  return parts.join(' | ')
}
