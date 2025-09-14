// レポートシステムの型定義

export interface ReportConfig {
  id: string
  name: string
  description: string
  type: 'pdca' | 'sales' | 'performance' | 'user' | 'custom'
  parameters: ReportParameter[]
  schedule?: ReportSchedule
  enabled: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ReportParameter {
  name: string
  type: 'string' | 'number' | 'date' | 'select' | 'boolean'
  required: boolean
  defaultValue?: any
  options?: string[]
  description: string
}

export interface ReportSchedule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
  dayOfWeek?: number // 0-6 (Sunday-Saturday)
  dayOfMonth?: number // 1-31
  time: string // HH:mm
  recipients: string[]
  format: 'pdf' | 'excel' | 'csv' | 'json'
}

export interface ReportResult {
  id: string
  configId: string
  parameters: Record<string, any>
  data: any
  generatedAt: Date
  generatedBy: string
  status: 'success' | 'failed' | 'partial'
  error?: string
  executionTime: number
  recordCount: number
}

export interface PDCAReportData {
  summary: {
    totalCycles: number
    byStatus: Record<string, number>
    byTeam: Record<string, number>
    completionRate: number
    averageCycleTime: number
    topPerformers: any[]
  }
  details?: any[]
}

export interface SalesReportData {
  summary: {
    totalLeads: number
    byStatus: Record<string, number>
    bySource: Record<string, number>
    conversionRate: number
    totalValue: number
    averageValue: number
  }
  details?: any[]
}

export interface UserPerformanceReportData {
  summary: {
    totalUsers: number
    userMetrics: any[]
    topPerformers: any[]
  }
  details?: any[]
}

