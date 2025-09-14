import { AdminUser, Permission } from './types'

/**
 * 権限チェックユーティリティ
 */
export class PermissionChecker {
  constructor(private user: AdminUser) {}

  /**
   * 指定された権限を持っているかチェック
   */
  hasPermission(permission: Permission): boolean {
    // admin:all を持っている場合は全ての権限を許可
    if (this.user.permissions?.includes('admin:all')) {
      return true
    }

    // 特定の権限をチェック
    return this.user.permissions?.includes(permission) || false
  }

  /**
   * 指定された権限を全て持っているかチェック
   */
  hasAllPermissions(permissions: Permission[]): boolean {
    return permissions.every(permission => this.hasPermission(permission))
  }

  /**
   * 指定された権限のいずれかを持っているかチェック
   */
  hasAnyPermission(permissions: Permission[]): boolean {
    return permissions.some(permission => this.hasPermission(permission))
  }

  /**
   * 指定されたロールを持っているかチェック
   */
  hasRole(role: string): boolean {
    return this.user.roles?.includes(role) || false
  }

  /**
   * 管理者かどうかチェック
   */
  isAdmin(): boolean {
    return this.user.admin || this.hasRole('admin')
  }

  /**
   * チームメンバーかどうかチェック
   */
  isTeamMember(teamId: string): boolean {
    return this.user.teamId === teamId
  }

  /**
   * 指定されたチームのリソースにアクセスできるかチェック
   */
  canAccessTeamResource(teamId: string): boolean {
    // 管理者は全チームのリソースにアクセス可能
    if (this.isAdmin()) {
      return true
    }

    // 一般ユーザーは自分のチームのリソースのみアクセス可能
    return this.isTeamMember(teamId)
  }
}

/**
 * 権限チェッカーのファクトリ関数
 */
export function createPermissionChecker(user: AdminUser): PermissionChecker {
  return new PermissionChecker(user)
}

/**
 * 権限チェックのヘルパー関数
 */
export function checkPermission(user: AdminUser, permission: Permission): boolean {
  return createPermissionChecker(user).hasPermission(permission)
}

export function checkRole(user: AdminUser, role: string): boolean {
  return createPermissionChecker(user).hasRole(role)
}

export function isAdmin(user: AdminUser): boolean {
  return createPermissionChecker(user).isAdmin()
}

