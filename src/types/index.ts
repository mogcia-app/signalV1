/**
 * 型定義の統一エクスポート
 * すべての型定義を一元管理
 */

// Admin関連の型定義
export * from './admin'

// API関連の型定義
export * from './api'

// 共通の型定義
export type {
  // ユーティリティ型
  DeepPartial,
  RequiredFields,
  OptionalFields
} from './admin'

// 型ガード関数
export {
  isAdminUser,
  isRegularUser,
  isValidSNSType,
  isValidUserStatus,
  isValidUserPlan,
  isValidUserUsage
} from './admin'

export {
  isApiErrorResponse,
  isApiSuccessResponse
} from './api'
