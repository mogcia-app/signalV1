// 共通AIスキーマ定義
// Instagram投稿、スケジュール、AI生成結果の型定義

// ============================================================================
// 投稿基本情報
// ============================================================================

export interface IGPostCore {
  day: number;
  type: 'feed' | 'reel' | 'story';
  title: string;
  outline: string[];
  hashtags: string[];
  kpi: {
    metric: 'saveRate' | 'playRate' | 'engagement' | 'viewRate' | 'tapRate';
    expected: number;
    reasoning: string;
  };
  timing: string;
  purpose: string;
}

// ============================================================================
// スケジュール関連
// ============================================================================

export interface IGScheduleCore {
  month: string; // '2025-09'
  brand: string;
  targetAudience: string;
  posts: IGPostUnit[];
}

export interface IGPostUnit extends IGPostCore {
  id?: string;
  status: 'planned' | 'draft' | 'published';
  aiGenerated: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// ============================================================================
// 投稿設定
// ============================================================================

export interface IGPostingSettings {
  monthlyGoal: number;
  formatDistribution: {
    feed: number; // パーセンテージ
    reel: number;
    story: number;
  };
  postsPerWeek: {
    feed: number;
    reel: number;
    story: number;
  };
  scheduleDensity: 'low' | 'medium' | 'high';
}

// ============================================================================
// AI生成結果
// ============================================================================

export interface AIGenerationResult<T> {
  success: boolean;
  data: T;
  metadata: {
    model: string;
    tokensUsed: number;
    generationTime: number;
    cacheHit: boolean;
    ragReused: boolean;
  };
  error?: string;
}

// ============================================================================
// RAG関連
// ============================================================================

export interface RAGSearchQuery {
  query: string;
  embedding: number[];
  filters: {
    postType?: 'feed' | 'reel' | 'story';
    businessType?: string;
    targetAudience?: string;
    seasonality?: string;
    minSimilarity?: number;
  };
}

export interface RAGSearchResult<T> {
  id: string;
  payload: T;
  similarity: number;
  metadata: {
    createdAt: Date;
    businessType: string;
    tags: string[];
  };
}

// ============================================================================
// プロンプト関連
// ============================================================================

export interface AIPromptContext {
  user: {
    id: string;
    businessType: string;
    targetAudience: string;
  };
  plan: {
    brandConcept: string;
    strategyValues: string[];
    postCategories: string[];
    goalName: string;
    focusProducts: string;
  };
  aiStrategy?: {
    title: string;
    overview: string;
    recommendations: string[];
  };
  postingSettings: IGPostingSettings;
}

export interface AIPromptInstruction {
  action: 'generate_schedule' | 'generate_post' | 'generate_strategy' | 'optimize_content';
  target: 'feed' | 'reel' | 'story' | 'all';
  requirements: string[];
  constraints: string[];
}

// ============================================================================
// エラー・バリデーション
// ============================================================================

export interface AIValidationError {
  field: string;
  message: string;
  code: string;
  suggestion?: string;
}

export interface AIValidationResult {
  isValid: boolean;
  errors: AIValidationError[];
  warnings: AIValidationError[];
}

// ============================================================================
// ユーティリティ型
// ============================================================================

export type PostType = 'feed' | 'reel' | 'story';
export type KPIMetric = 'saveRate' | 'playRate' | 'engagement' | 'viewRate' | 'tapRate';
export type ScheduleStatus = 'planned' | 'draft' | 'published';
export type ScheduleDensity = 'low' | 'medium' | 'high';

// ============================================================================
// 定数
// ============================================================================

export const AI_MODELS = {
  GPT_4: 'gpt-4',
  GPT_4_TURBO: 'gpt-4-turbo-preview',
  CLAUDE_3_OPUS: 'claude-3-opus-20240229',
  CLAUDE_3_SONNET: 'claude-3-sonnet-20240229',
} as const;

export const SIMILARITY_THRESHOLDS = {
  HIGH: 0.95,
  MEDIUM: 0.92,
  LOW: 0.85,
} as const;

export const MAX_TOKENS = {
  SCHEDULE_GENERATION: 2000,
  POST_GENERATION: 1000,
  STRATEGY_GENERATION: 1500,
} as const;
