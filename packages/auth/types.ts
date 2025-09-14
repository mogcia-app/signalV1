// 認証関連の共通型定義

export interface AdminUser {
  uid: string
  email: string
  admin: boolean
  roles?: string[]
  teamId?: string
  permissions?: Permission[]
}

export interface UserClaims {
  uid: string
  email: string
  admin?: boolean
  roles?: string[]
  teamId?: string
  permissions?: Permission[]
}

export type Permission = 
  | 'read:users'
  | 'write:users'
  | 'delete:users'
  | 'read:pdca'
  | 'write:pdca'
  | 'delete:pdca'
  | 'read:sales'
  | 'write:sales'
  | 'delete:sales'
  | 'read:analytics'
  | 'admin:all'

export interface AuthContext {
  user: AdminUser
  isAuthenticated: boolean
  hasPermission: (permission: Permission) => boolean
  hasRole: (role: string) => boolean
}

export interface AuthError {
  code: 'UNAUTHORIZED' | 'FORBIDDEN' | 'TOKEN_EXPIRED' | 'INVALID_TOKEN'
  message: string
  details?: any
}

