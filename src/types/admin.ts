/**
 * Adminシステム用の厳密な型定義
 * すべてのadmin関連の型を一元管理
 */

// ===== 基本型定義 =====

export type UserRole = 'admin' | 'user'
export type UserStatus = 'active' | 'inactive' | 'suspended'
export type UserPlan = 'trial' | 'annual'
export type UserUsage = 'solo' | 'team'
export type SNSType = 'instagram' | 'x' | 'tiktok' | 'youtube'

// ===== ユーザー関連型 =====

export interface BaseUser {
  uid: string
  email: string
  displayName: string
  role: UserRole
  status: UserStatus
  createdAt: Date
  updatedAt: Date
}

export interface AdminUser extends BaseUser {
  role: 'admin'
  lastLoginAt?: Date
  addedBy?: string
}

export interface RegularUser extends BaseUser {
  role: 'user'
  plan: UserPlan
  usage: UserUsage
  sns: SNSType[]
  teamInfo?: TeamInfo
  aiProfiles: AIProfiles
  addedAt: Date
  lastLoginAt?: Date
  addedBy: string
  isFirstLogin?: boolean
  lastPasswordChange?: Date
}

export type User = AdminUser | RegularUser

// ===== チーム関連型 =====

export interface TeamInfo {
  teamName: string
  teamSize: number
  members?: TeamMember[]
}

export interface TeamMember {
  uid: string
  email: string
  displayName: string
  role: 'owner' | 'member'
  joinedAt: Date
}

// ===== AI関連型 =====

export interface AIProfile {
  businessType: string
  targetAudience: string
  contentStrategy: string
  painPoints: string
  teamStructure: string
  goals: string
}

export type AIProfiles = {
  [K in SNSType]?: AIProfile
}

// ===== ページネーション型 =====

export interface PaginationParams {
  page: number
  limit: number
}

export interface PaginationResult {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

// ===== フィルター型 =====

export interface UserFilters {
  status?: UserStatus | 'all'
  plan?: UserPlan | 'all'
  usage?: UserUsage | 'all'
  search?: string
  sns?: SNSType[]
  dateFrom?: Date
  dateTo?: Date
}

export interface AdminFilters {
  status?: UserStatus | 'all'
  search?: string
  dateFrom?: Date
  dateTo?: Date
}

// ===== API関連型 =====

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  pagination?: PaginationResult
  metadata?: {
    timestamp: string
    version: string
    requestId?: string
  }
}

export interface ApiError {
  success: false
  error: string
  message: string
  details?: any
  code?: string
  timestamp: string
}

// ===== ダッシュボード関連型 =====

export interface DashboardStats {
  totalUsers: number
  totalTeams: number
  newUsersThisMonth: number
  newTeamsThisMonth: number
  activeUsers: number
  toolActivity: number
  adminActivity: number
}

export interface RealtimeStats {
  activeUsers: {
    current: number
    trend: 'up' | 'down'
    change: number
  }
  systemLoad: {
    cpu: number
    memory: number
    disk: number
    status: 'normal' | 'warning' | 'critical'
  }
  errorRate: {
    current: string
    trend: 'up' | 'down'
    change: string
  }
  responseTime: {
    average: number
    p95: number
    status: 'fast' | 'normal' | 'slow'
  }
  lastUpdated: string
}

export interface ChartData {
  userGrowth: Array<{
    month: string
    users: number
    growth: number
  }>
  activityData: Array<{
    date: string
    activities: number
    users: number
  }>
  systemUsage: {
    database: number
    logs: number
    backups: number
    cache: number
  }
}

// ===== 認証関連型 =====

export interface AuthContextType {
  user: User | null
  userInfo: UserInfo | null
  loading: boolean
  isReloading: boolean
  signIn: (email: string, password: string) => Promise<boolean>
  signOut: () => Promise<void>
  refreshUserInfo: () => Promise<void>
}

export interface UserInfo {
  uid: string
  email: string
  displayName: string
  sns: SNSType[]
  plan: UserPlan
  planStartDate?: Date | null
  planEndDate?: Date | null
  usage: UserUsage
  status: UserStatus
  role?: UserRole
  teamInfo?: TeamInfo | null
  aiProfiles?: AIProfiles
}

// ===== フォーム関連型 =====

export interface UserRegistrationForm {
  email: string
  displayName: string
  plan: UserPlan
  usage: UserUsage
  sns: SNSType[]
  teamInfo?: TeamInfo
  aiProfiles: AIProfiles
}

export interface AdminRegistrationForm {
  email: string
  displayName: string
  temporaryPassword: string
  confirmPassword: string
}

// ===== イベント・ログ関連型 =====

export interface ActivityLog {
  id: string
  action: string
  performedBy: string
  targetUser?: string
  timestamp: Date
  details: Record<string, any>
  ipAddress?: string
  userAgent?: string
}

export interface SystemAlert {
  id: string
  type: 'system' | 'task' | 'maintenance'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  title: string
  message: string
  status: 'active' | 'resolved' | 'dismissed'
  createdAt: Date
  resolvedAt?: Date
  resolvedBy?: string
}

// ===== 設定関連型 =====

export interface SystemSettings {
  maintenanceMode: boolean
  maxUsers: number
  maxTeams: number
  allowedSNS: SNSType[]
  features: {
    aiChat: boolean
    teamManagement: boolean
    analytics: boolean
    terminal: boolean
  }
}

// ===== ユーティリティ型 =====

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>

// ===== 型ガード関数 =====

export function isAdminUser(user: User): user is AdminUser {
  return user.role === 'admin'
}

export function isRegularUser(user: User): user is RegularUser {
  return user.role === 'user'
}

export function isValidSNSType(value: string): value is SNSType {
  return ['instagram', 'x', 'tiktok', 'youtube'].includes(value)
}

export function isValidUserStatus(value: string): value is UserStatus {
  return ['active', 'inactive', 'suspended'].includes(value)
}

export function isValidUserPlan(value: string): value is UserPlan {
  return ['trial', 'annual'].includes(value)
}

export function isValidUserUsage(value: string): value is UserUsage {
  return ['solo', 'team'].includes(value)
}
