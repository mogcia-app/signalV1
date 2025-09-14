import { Timestamp } from 'firebase-admin/firestore'

// Firestore共通型定義

export interface FirestoreDocument {
  id: string
  createdAt: Timestamp | Date
  updatedAt: Timestamp | Date
  createdBy: string
  updatedBy?: string
}

export interface FirestoreQueryOptions {
  limit?: number
  offset?: number
  orderBy?: {
    field: string
    direction: 'asc' | 'desc'
  }
  where?: Array<{
    field: string
    operator: '==' | '!=' | '<' | '<=' | '>' | '>=' | 'in' | 'not-in' | 'array-contains' | 'array-contains-any'
    value: any
  }>
}

export interface FirestorePagination {
  page: number
  limit: number
  total: number
  hasNext: boolean
  hasPrev: boolean
}

export interface FirestoreResult<T> {
  data: T[]
  pagination: FirestorePagination
}

export interface FirestoreError {
  code: string
  message: string
  details?: any
}

// コレクション名の定数
export const COLLECTIONS = {
  USERS: 'users',
  ADMIN_USERS: 'admin_users',
  TEAMS: 'teams',
  PDCA_CYCLES: 'pdca-cycles',
  PDCA_ACTIONS: 'actions',
  PDCA_CHECKS: 'checks',
  PDCA_EXECUTIONS: 'executions',
  PDCA_PLANS: 'plans',
  SALES_LEADS: 'leads',
  SALES_ANALYTICS: 'analytics',
  SCHEDULE: 'schedule',
  AUDIT_LOGS: 'audit_logs',
} as const

export type CollectionName = typeof COLLECTIONS[keyof typeof COLLECTIONS]

