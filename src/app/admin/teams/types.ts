export interface UserRegistration {
  // 基本情報
  email: string
  displayName: string
  
  // 利用形態
  plan: 'trial' | 'annual'
  usage: 'solo' | 'team'
  
  // SNS契約（最大4つまで）
  sns: Array<'instagram' | 'x' | 'tiktok' | 'youtube'>
  
  // チーム情報（チーム利用の場合）
  teamInfo?: {
    teamName: string
    teamSize: number
    // 将来的な拡張用（コメントアウト）
    // members: Array<{
    //   email: string
    //   displayName: string
    //   role: string
    // }>
  }
  
  // AI基本情報（SNS別）
  aiProfiles: {
    [key in 'instagram' | 'x' | 'tiktok' | 'youtube']?: {
      businessType: string
      targetAudience: string
      contentStrategy: string
      painPoints: string
      teamStructure: string
      goals: string
    }
  }
}

export interface User {
  uid: string
  email: string
  displayName: string
  plan: 'trial' | 'annual'
  usage: 'solo' | 'team'
  sns: Array<'instagram' | 'x' | 'tiktok' | 'youtube'>
  status: 'active' | 'inactive' | 'suspended'
  addedAt: Date
  lastLoginAt?: Date
  teamInfo?: {
    teamName: string
    teamSize: number
  }
  aiProfiles: {
    [key in 'instagram' | 'x' | 'tiktok' | 'youtube']?: {
      businessType: string
      targetAudience: string
      contentStrategy: string
      painPoints: string
      teamStructure: string
      goals: string
    }
  }
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface Filters {
  status: 'all' | 'active' | 'inactive' | 'suspended'
  plan: 'all' | 'trial' | 'annual'
  usage: 'all' | 'solo' | 'team'
}

export type TabType = 'register' | 'list' | 'detail' | 'teams'
