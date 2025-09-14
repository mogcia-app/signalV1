/**
 * API関連の厳密な型定義
 * すべてのAPIエンドポイントのリクエスト・レスポンス型を定義
 */

import { User, AdminUser, RegularUser, UserRegistrationForm, AdminRegistrationForm, PaginationParams, UserFilters, AdminFilters, AIProfiles, TeamInfo } from './admin'

// ===== 共通API型 =====

export interface BaseApiRequest {
  idToken: string
}

export interface BaseApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
  timestamp: string
}

// ===== 認証API =====

export interface CheckAdminRequest {
  idToken: string
}

export interface CheckAdminResponse {
  isAdmin: boolean
  uid: string
  email: string
}

// ===== ユーザー管理API =====

export interface GetUsersRequest extends PaginationParams {
  filters?: UserFilters
}

export interface GetUsersResponse {
  users: RegularUser[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateUserRequest extends BaseApiRequest {
  userData: UserRegistrationForm
}

export interface CreateUserResponse {
  uid: string
  email: string
  displayName: string
  loginInfo: {
    email: string
    temporaryPassword: string
    loginUrl: string
  }
}

export interface UpdateUserRequest extends BaseApiRequest {
  userId: string
  updates: Partial<RegularUser>
}

export interface UpdateUserResponse {
  uid: string
  message: string
}

export interface DeleteUserRequest extends BaseApiRequest {
  userId: string
}

export interface DeleteUserResponse {
  message: string
}

// ===== 管理者管理API =====

export interface GetAdminsResponse {
  admins: AdminUser[]
  total: number
}

export interface CreateAdminRequest extends BaseApiRequest {
  newAdminData: AdminRegistrationForm
}

export interface CreateAdminResponse {
  uid: string
  email: string
  displayName: string
  message: string
}

export interface UpdateAdminRequest extends BaseApiRequest {
  adminUid: string
  updates: Partial<AdminUser>
}

export interface UpdateAdminResponse {
  message: string
}

export interface ResetAdminPasswordRequest extends BaseApiRequest {
  adminUid: string
}

export interface ResetAdminPasswordResponse {
  newPassword: string
  message: string
}

// ===== AI設定API =====

export interface UpdateUserAIRequest extends BaseApiRequest {
  userId: string
  aiProfiles: AIProfiles
}

export interface UpdateUserAIResponse {
  message: string
}

// ===== ダッシュボードAPI =====

export interface GetDashboardStatsResponse {
  stats: {
    totalUsers: number
    totalTeams: number
    newUsersThisMonth: number
    newTeamsThisMonth: number
    activeUsers: number
    toolActivity: number
    adminActivity: number
  }
  recentActivity: Array<{
    action: string
    timestamp: string
    source: string
  }>
}

export interface GetRealtimeStatsResponse {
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

export interface GetChartDataResponse {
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

// ===== チーム管理API =====

export interface GetTeamsResponse {
  teams: Array<{
    id: string
    name: string
    size: number
    owner: string
    members: Array<{
      uid: string
      email: string
      displayName: string
      role: 'owner' | 'member'
    }>
    createdAt: Date
  }>
  total: number
}

export interface CreateTeamRequest extends BaseApiRequest {
  teamData: {
    name: string
    size: number
    members: Array<{
      email: string
      displayName: string
    }>
  }
}

export interface CreateTeamResponse {
  teamId: string
  message: string
}

// ===== システム管理API =====

export interface GetSystemHealthResponse {
  status: 'healthy' | 'warning' | 'critical'
  services: Array<{
    name: string
    status: 'up' | 'down' | 'degraded'
    responseTime: number
    lastCheck: string
  }>
  uptime: number
  memory: {
    used: number
    total: number
    percentage: number
  }
  disk: {
    used: number
    total: number
    percentage: number
  }
}

export interface GetAuditLogsRequest extends PaginationParams {
  filters?: {
    action?: string
    performedBy?: string
    dateFrom?: Date
    dateTo?: Date
  }
}

export interface GetAuditLogsResponse {
  logs: Array<{
    id: string
    action: string
    performedBy: string
    targetUser?: string
    timestamp: string
    details: Record<string, any>
    ipAddress?: string
  }>
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// ===== エラーレスポンス型 =====

export interface ApiErrorResponse {
  success: false
  error: 'unauthorized' | 'forbidden' | 'not_found' | 'bad_request' | 'validation_error' | 'internal_error' | 'too_many_requests' | 'service_unavailable'
  message: string
  details?: any
  code?: string
  timestamp: string
}

// ===== 型ガード関数 =====

export function isApiErrorResponse(response: any): response is ApiErrorResponse {
  return (
    typeof response === 'object' &&
    response !== null &&
    response.success === false &&
    typeof response.error === 'string' &&
    typeof response.message === 'string'
  )
}

export function isApiSuccessResponse<T>(response: any): response is BaseApiResponse<T> {
  return (
    typeof response === 'object' &&
    response !== null &&
    response.success === true &&
    typeof response.timestamp === 'string'
  )
}

// ===== リクエスト検証用の型 =====

export interface ValidationError {
  field: string
  message: string
  value?: any
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
}

// ===== ページネーション関連の型 =====

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: PaginationMeta
}
