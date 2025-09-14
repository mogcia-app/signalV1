// マスターコンテキストの型定義
export type SNSType = 'instagram' | 'x' | 'youtube' | 'tiktok'
export type ContextStatus = 'active' | 'archived'

// AI設定（admin/teamsから）
export interface AISettings {
  businessType?: string
  targetAudience?: string
  contentStrategy?: string
  challenges?: string
  teamStructure?: string
  goals?: string
}

// プラン詳細（plan/pageから）
export interface PlanData {
  goalName: string
  planPeriod: string
  currentFollowers: number
  followerGain: number
  goalCategory: string
  brandConcept: string
  targetAudience: string
  aiHelpRequest: string
  pastLearnings: string
  strategyValues: string[]
  postCategories: string[]
  hashtagStrategy: string
  referenceAccounts: string
}

// シミュレーション結果
export interface SimulationResult {
  totalTarget: number
  monthlyTarget: number
  weeklyTarget: number
  monthlyPostCount: number
  weeklyBreakdown: {
    feed: number
    reel: number
    story: number
  }
  feasibilityLevel: string
  feasibilityBadge: string
  mainAdvice: string
}

// パフォーマンス追跡データ
export interface PerformanceData {
  // 実績データ（ユーザーが後から入力）
  actualFollowerGain?: number
  actualEngagementRate?: number
  actualReachIncrease?: number
  
  // 成功指標
  successRate?: number // 0-100の成功度
  completionRate?: number // 計画の実行完了率
  
  // 評価（ユーザーの主観評価）
  userRating?: number // 1-5の満足度
  userFeedback?: string // ユーザーのコメント
  
  // 実行期間
  startDate?: Date
  endDate?: Date
  
  // 最後の更新日
  lastUpdated?: Date
}

// RAG検索用データ
export interface SearchMetadata {
  // 自動生成キーワード
  searchKeywords: string[] // ['夏', 'ギフト', 'コーヒー', 'フォロワー増加']
  
  // カテゴリタグ
  categoryTags: string[] // ['seasonal', 'product-launch', 'growth-focused']
  
  // ベクトル検索用（Phase 2で実装）
  embedding?: number[] // OpenAI Embeddings
  embeddingModel?: string // 'text-embedding-3-small'
  searchText?: string // Embedding生成に使用したテキスト
  embeddingGeneratedAt?: Date // Embedding生成日時
  
  // 検索用の要約テキスト
  searchSummary: string // AI戦略の要約
  
  // 関連性スコア（類似検索で使用）
  similarityScores?: Record<string, number>
}

// AI戦略結果
export interface AIStrategy {
  strategy: {
    title: string
    content: string
    note: string
  }
  structureIntro: string
  journeyMap: Record<string, {
    目的: string
    投稿例: string[]
  }>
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

// メインのマスターコンテキスト型
export interface MasterPlanContext {
  id: string
  userId: string
  sns: SNSType
  status: ContextStatus
  version: number
  createdAt: Date
  updatedAt: Date
  
  // コア情報
  aiSettings: AISettings
  planData: PlanData
  simulation: SimulationResult
  aiStrategy: AIStrategy
  
  // 新機能: RAG検索とパフォーマンス追跡
  searchMetadata?: SearchMetadata
  performance?: PerformanceData
  
  // 拡張用
  extras?: Record<string, unknown>
}

// コンテキスト参照情報（生成物に埋め込み用）
export interface ContextRef {
  ctxId: string
  version: number
}

// 生成物の基本型
export interface GeneratedContent {
  id: string
  userId: string
  sns: SNSType
  type: 'post' | 'caption' | 'schedule'
  content: string
  createdAt: Date
  
  // 重要：どの戦略で作られたかの追跡
  contextRef: ContextRef
}

// API レスポンス型
export interface ActivePlanResponse {
  activePlan: MasterPlanContext | null
}

export interface GenerateContentRequest {
  postType: string
  additionalPrompt?: string
}

export interface GenerateContentResponse {
  success: boolean
  result: string
  contextRef: ContextRef
}

