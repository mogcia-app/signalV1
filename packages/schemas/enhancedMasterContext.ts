// 拡張版マスターコンテキスト - PDCAサイクル完全対応
import { MasterPlanContext } from './masterContext'

// 投稿実行データ
export interface PostExecution {
  id: string
  contentId: string // labで生成されたコンテンツのID
  platform: 'instagram' | 'x' | 'youtube' | 'tiktok'
  
  // 投稿情報
  postedAt: Date
  contentType: 'feed' | 'reel' | 'story' | 'carousel'
  caption: string
  hashtags: string[]
  mediaUrl?: string
  
  // 投稿時の状況
  postingContext: {
    timeOfDay: string      // '09:00', '21:30'
    dayOfWeek: string      // 'Monday', 'Friday'
    season: string         // 'spring', 'summer'
    trendingTopics?: string[] // 投稿時のトレンド
  }
}

// 投稿結果データ
export interface PostAnalysis {
  postId: string
  
  // パフォーマンス指標
  metrics: {
    likes: number
    comments: number
    saves: number
    shares: number
    reach: number
    impressions: number
    engagementRate: number
    
    // 時系列データ
    hourlyMetrics?: Array<{
      hour: number
      likes: number
      comments: number
      reach: number
    }>
  }
  
  // 質的分析
  qualitativeAnalysis: {
    commentSentiment: 'positive' | 'neutral' | 'negative'
    topCommentKeywords: string[]
    audienceReaction: string // 'enthusiastic', 'confused', 'indifferent'
    unexpectedOutcomes?: string[] // 予想外の反応
  }
  
  // 学習ポイント
  learningInsights: {
    whatWorked: string[]    // 成功要因
    whatDidnt: string[]     // 失敗要因
    surprises: string[]     // 予想外の結果
    hypotheses: string[]    // 次への仮説
  }
  
  // 分析日時
  analyzedAt: Date
  analysisConfidence: number // 0-1の分析信頼度
}

// 改善提案
export interface ImprovementSuggestion {
  id: string
  basedOnFailures: string[] // 失敗パターンのID
  basedOnSuccesses: string[] // 成功パターンのID
  
  suggestion: {
    title: string
    description: string
    reasoning: string
    expectedImpact: string
    confidenceLevel: number // 0-1
  }
  
  actionItems: Array<{
    action: string
    priority: 'high' | 'medium' | 'low'
    effort: 'easy' | 'medium' | 'hard'
    timeline: string
  }>
  
  generatedAt: Date
  appliedAt?: Date
  results?: string // 適用後の結果
}

// 失敗パターン分析
export interface FailurePattern {
  id: string
  patternType: 'content' | 'timing' | 'audience' | 'frequency' | 'hashtag'
  
  commonFactors: {
    contentCharacteristics: string[]
    timingFactors: string[]
    audienceFactors: string[]
    contextFactors: string[]
  }
  
  impactLevel: 'high' | 'medium' | 'low'
  frequency: number // この失敗パターンの出現頻度
  
  learningValue: {
    keyLessons: string[]
    avoidanceStrategies: string[]
    alternativeApproaches: string[]
  }
  
  relatedSuccesses?: string[] // 同じ条件で成功した事例
}

// 成功パターン分析
export interface SuccessPattern {
  id: string
  patternType: 'viral' | 'engagement' | 'conversion' | 'growth'
  
  successFactors: {
    contentElements: string[]
    timingElements: string[]
    audienceElements: string[]
    contextElements: string[]
  }
  
  reproducibility: number // 0-1の再現可能性
  scalability: number // 0-1のスケーラビリティ
  
  replicationGuide: {
    essentialElements: string[] // 必須要素
    optionalElements: string[] // あると良い要素
    avoidElements: string[]    // 避けるべき要素
  }
}

// 拡張版マスターコンテキスト
export interface EnhancedMasterContext extends MasterPlanContext {
  // PDCAサイクルデータ
  postExecutions: PostExecution[]
  postAnalyses: PostAnalysis[]
  
  // 学習データ
  failurePatterns: FailurePattern[]
  successPatterns: SuccessPattern[]
  improvementSuggestions: ImprovementSuggestion[]
  
  // AI学習メトリクス
  aiLearningMetrics: {
    totalDataPoints: number
    successRate: number
    improvementRate: number
    predictionAccuracy: number
    
    // 学習の質
    learningQuality: {
      dataRichness: number // データの豊富さ
      patternClarity: number // パターンの明確さ
      actionability: number // 実行可能性
    }
    
    // 専門性
    expertiseAreas: Array<{
      domain: string // 'fashion', 'food', 'tech'
      proficiency: number // 0-1
      dataPoints: number
    }>
  }
  
  // メタ学習（学習の学習）
  metaLearning: {
    learningSpeed: number // 学習の速さ
    adaptability: number // 適応性
    creativityIndex: number // 創造性指数
    
    // 学習の進化
    evolutionHistory: Array<{
      date: Date
      milestone: string
      improvement: string
    }>
  }
}

// AI資産価値計算
export interface AIAssetValue {
  // 定量的価値
  quantitativeValue: {
    timesSaved: number // 節約した時間（時間）
    costsSaved: number // 節約したコスト（円）
    performanceGain: number // パフォーマンス向上（%）
  }
  
  // 定性的価値
  qualitativeValue: {
    knowledgeDepth: number // 知識の深さ
    strategicInsight: number // 戦略的洞察
    creativePotential: number // 創造的可能性
  }
  
  // 総合価値
  totalValue: {
    score: number // 0-1000のスコア
    level: 'beginner' | 'intermediate' | 'advanced' | 'expert'
    marketValue: number // 市場価値（円換算）
  }
}









