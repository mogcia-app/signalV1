// 共通の型定義
export interface User {
  uid: string
  email: string
  displayName: string
  role: 'admin' | 'user'
}

export interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'warning' | 'error' | 'success'
  createdAt: Date
  read: boolean
}

export interface Guide {
  id: string
  title: string
  content: string
  thumbnail?: string
  published: boolean
  createdAt: Date
  updatedAt: Date
  createdBy: string
}

export interface MaintenanceMode {
  enabled: boolean
  message?: string
  estimatedEndTime?: Date
  updatedAt: Date
  updatedBy: string
}

export interface AuditLog {
  id: string
  action: string
  performedBy: string
  timestamp: Date
  details: any
  resourceType?: string
  resourceId?: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  source: 'admin' | 'tool'
}
