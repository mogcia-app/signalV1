// 投稿実行・結果追跡のための基本スキーマ
export interface PostExecutionData {
  // 基本情報
  id: string
  userId: string
  masterContextId: string // どの戦略で作った投稿か
  
  // 投稿情報
  platform: 'instagram'
  contentType: 'feed' | 'reel' | 'story'
  caption: string
  hashtags: string[]
  postedAt: Date
  
  // 結果データ（ユーザーが後から入力）
  results?: {
    // 24時間後の数値
    likes24h: number
    comments24h: number
    saves24h: number
    reach24h: number
    
    // 1週間後の数値
    likesWeek?: number
    commentsWeek?: number
    savesWeek?: number
    reachWeek?: number
    
    // 主観評価
    userSatisfaction: 1 | 2 | 3 | 4 | 5 // 満足度
    audienceReaction: 'great' | 'good' | 'normal' | 'poor' // 反応
    
    // 学習メモ
    whatWorked?: string // うまくいったこと
    whatDidnt?: string // うまくいかなかったこと
    nextTime?: string // 次回への改善点
    
    // 入力日時
    recordedAt: Date
  }
  
  // AI分析結果（自動生成）
  aiAnalysis?: {
    performanceScore: number // 0-100
    successFactors: string[]
    improvementAreas: string[]
    similarSuccesses: string[] // 類似の成功事例ID
    generatedAt: Date
  }
}









