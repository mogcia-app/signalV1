// データエクスポート機能
import { adminDb } from '@/lib/firebase/admin'
import { AdminUser } from '../auth/types'

export interface ExportConfig {
  id: string
  name: string
  description: string
  dataType: 'pdca' | 'sales' | 'users' | 'audit_logs' | 'custom'
  format: 'csv' | 'excel' | 'json' | 'xml'
  filters: ExportFilter[]
  schedule?: ExportSchedule
  enabled: boolean
  createdAt: Date
  updatedAt: Date
}

export interface ExportFilter {
  field: string
  operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in' | 'not-in' | 'array-contains'
  value: any
}

export interface ExportSchedule {
  frequency: 'daily' | 'weekly' | 'monthly'
  time: string // HH:mm
  recipients: string[]
  autoExport: boolean
}

export interface ExportJob {
  id: string
  configId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  progress: number
  startedAt?: Date
  completedAt?: Date
  error?: string
  resultUrl?: string
  recordCount: number
  fileSize?: number
  requestedBy: string
}

/**
 * データエクスポート管理クラス
 */
export class ExportManager {
  private static instance: ExportManager

  private constructor() {}

  static getInstance(): ExportManager {
    if (!ExportManager.instance) {
      ExportManager.instance = new ExportManager()
    }
    return ExportManager.instance
  }

  /**
   * PDCAデータのエクスポート
   */
  async exportPDCAData(params: {
    teamId?: string
    salesPersonId?: string
    startDate?: Date
    endDate?: Date
    format: 'csv' | 'excel' | 'json'
    includeDetails?: boolean
  }): Promise<ExportJob> {
    const jobId = `pdca_export_${Date.now()}`
    
    // エクスポートジョブを作成
    const job: ExportJob = {
      id: jobId,
      configId: 'pdca_export',
      status: 'pending',
      progress: 0,
      recordCount: 0,
      requestedBy: 'system',
    }

    await adminDb.collection('export_jobs').doc(jobId).set(job)

    // 非同期でエクスポートを実行
    this.executePDCAExport(jobId, params).catch(error => {
      console.error('PDCA export failed:', error)
    })

    return job
  }

  /**
   * 営業データのエクスポート
   */
  async exportSalesData(params: {
    teamId?: string
    status?: string
    startDate?: Date
    endDate?: Date
    format: 'csv' | 'excel' | 'json'
    includeProgressLogs?: boolean
  }): Promise<ExportJob> {
    const jobId = `sales_export_${Date.now()}`
    
    const job: ExportJob = {
      id: jobId,
      configId: 'sales_export',
      status: 'pending',
      progress: 0,
      recordCount: 0,
      requestedBy: 'system',
    }

    await adminDb.collection('export_jobs').doc(jobId).set(job)

    this.executeSalesExport(jobId, params).catch(error => {
      console.error('Sales export failed:', error)
    })

    return job
  }

  /**
   * ユーザーデータのエクスポート
   */
  async exportUserData(params: {
    teamId?: string
    role?: string
    status?: string
    format: 'csv' | 'excel' | 'json'
    includeActivityLogs?: boolean
  }): Promise<ExportJob> {
    const jobId = `user_export_${Date.now()}`
    
    const job: ExportJob = {
      id: jobId,
      configId: 'user_export',
      status: 'pending',
      progress: 0,
      recordCount: 0,
      requestedBy: 'system',
    }

    await adminDb.collection('export_jobs').doc(jobId).set(job)

    this.executeUserExport(jobId, params).catch(error => {
      console.error('User export failed:', error)
    })

    return job
  }

  /**
   * 監査ログのエクスポート
   */
  async exportAuditLogs(params: {
    action?: string
    performedBy?: string
    startDate?: Date
    endDate?: Date
    format: 'csv' | 'excel' | 'json'
    severity?: string
  }): Promise<ExportJob> {
    const jobId = `audit_export_${Date.now()}`
    
    const job: ExportJob = {
      id: jobId,
      configId: 'audit_export',
      status: 'pending',
      progress: 0,
      recordCount: 0,
      requestedBy: 'system',
    }

    await adminDb.collection('export_jobs').doc(jobId).set(job)

    this.executeAuditExport(jobId, params).catch(error => {
      console.error('Audit export failed:', error)
    })

    return job
  }

  /**
   * カスタムデータのエクスポート
   */
  async exportCustomData(params: {
    collection: string
    filters: ExportFilter[]
    format: 'csv' | 'excel' | 'json'
    fields?: string[]
  }): Promise<ExportJob> {
    const jobId = `custom_export_${Date.now()}`
    
    const job: ExportJob = {
      id: jobId,
      configId: 'custom_export',
      status: 'pending',
      progress: 0,
      recordCount: 0,
      requestedBy: 'system',
    }

    await adminDb.collection('export_jobs').doc(jobId).set(job)

    this.executeCustomExport(jobId, params).catch(error => {
      console.error('Custom export failed:', error)
    })

    return job
  }

  /**
   * エクスポートジョブの状態を取得
   */
  async getExportJob(jobId: string): Promise<ExportJob | null> {
    const doc = await adminDb.collection('export_jobs').doc(jobId).get()
    if (!doc.exists) return null
    
    return {
      id: doc.id,
      ...doc.data()
    } as ExportJob
  }

  /**
   * エクスポートジョブの一覧を取得
   */
  async getExportJobs(options: {
    status?: string
    configId?: string
    limit?: number
    offset?: number
  } = {}): Promise<ExportJob[]> {
    let query = adminDb.collection('export_jobs')

    if (options.status) {
      query = query.where('status', '==', options.status)
    }
    if (options.configId) {
      query = query.where('configId', '==', options.configId)
    }

    query = query.orderBy('createdAt', 'desc')

    if (options.limit) {
      query = query.limit(options.limit)
    }
    if (options.offset) {
      query = query.offset(options.offset)
    }

    const snapshot = await query.get()
    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as ExportJob[]
  }

  /**
   * エクスポートジョブをキャンセル
   */
  async cancelExportJob(jobId: string): Promise<void> {
    await adminDb.collection('export_jobs').doc(jobId).update({
      status: 'failed',
      error: 'Cancelled by user',
      completedAt: new Date(),
    })
  }

  /**
   * エクスポート設定の管理
   */
  async createExportConfig(config: Omit<ExportConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const configData = {
      ...config,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const docRef = await adminDb.collection('export_configs').add(configData)
    return docRef.id
  }

  async updateExportConfig(configId: string, updates: Partial<ExportConfig>): Promise<void> {
    await adminDb.collection('export_configs').doc(configId).update({
      ...updates,
      updatedAt: new Date(),
    })
  }

  async deleteExportConfig(configId: string): Promise<void> {
    await adminDb.collection('export_configs').doc(configId).delete()
  }

  // プライベートメソッド
  private async executePDCAExport(jobId: string, params: any): Promise<void> {
    try {
      // ジョブの状態を更新
      await adminDb.collection('export_jobs').doc(jobId).update({
        status: 'processing',
        startedAt: new Date(),
        progress: 10,
      })

      // データを取得
      let query = adminDb.collection('pdca_cycles')

      if (params.teamId) {
        query = query.where('teamId', '==', params.teamId)
      }
      if (params.salesPersonId) {
        query = query.where('salesPersonId', '==', params.salesPersonId)
      }
      if (params.startDate) {
        query = query.where('createdAt', '>=', params.startDate)
      }
      if (params.endDate) {
        query = query.where('createdAt', '<=', params.endDate)
      }

      const snapshot = await query.get()
      const cycles = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))

      await adminDb.collection('export_jobs').doc(jobId).update({
        progress: 50,
        recordCount: cycles.length,
      })

      // データをフォーマットに変換
      const formattedData = await this.formatData(cycles, params.format)

      await adminDb.collection('export_jobs').doc(jobId).update({
        progress: 90,
      })

      // ファイルを生成・保存
      const resultUrl = await this.saveExportFile(jobId, formattedData, params.format)

      await adminDb.collection('export_jobs').doc(jobId).update({
        status: 'completed',
        progress: 100,
        completedAt: new Date(),
        resultUrl,
        fileSize: formattedData.length,
      })

    } catch (error) {
      await adminDb.collection('export_jobs').doc(jobId).update({
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        completedAt: new Date(),
      })
    }
  }

  private async executeSalesExport(jobId: string, params: any): Promise<void> {
    // 営業データのエクスポート実装
    // 同様のパターンで実装
  }

  private async executeUserExport(jobId: string, params: any): Promise<void> {
    // ユーザーデータのエクスポート実装
    // 同様のパターンで実装
  }

  private async executeAuditExport(jobId: string, params: any): Promise<void> {
    // 監査ログのエクスポート実装
    // 同様のパターンで実装
  }

  private async executeCustomExport(jobId: string, params: any): Promise<void> {
    // カスタムデータのエクスポート実装
    // 同様のパターンで実装
  }

  private async formatData(data: any[], format: string): Promise<any> {
    switch (format) {
      case 'json':
        return JSON.stringify(data, null, 2)
      case 'csv':
        return this.convertToCSV(data)
      case 'excel':
        return this.convertToExcel(data)
      default:
        throw new Error(`サポートされていないフォーマット: ${format}`)
    }
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) return ''

    const headers = Object.keys(data[0])
    const csvRows = [headers.join(',')]

    for (const row of data) {
      const values = headers.map(header => {
        const value = row[header]
        if (typeof value === 'string' && value.includes(',')) {
          return `"${value}"`
        }
        return value || ''
      })
      csvRows.push(values.join(','))
    }

    return csvRows.join('\n')
  }

  private async convertToExcel(data: any[]): Promise<Buffer> {
    // Excel変換の実装（xlsxライブラリを使用）
    // 簡易実装のため、CSVとして返す
    const csv = this.convertToCSV(data)
    return Buffer.from(csv, 'utf-8')
  }

  private async saveExportFile(jobId: string, data: any, format: string): Promise<string> {
    // ファイル保存の実装
    // 実際の実装では、Cloud Storageやローカルファイルシステムに保存
    const fileName = `${jobId}.${format}`
    
    // 仮のURLを返す
    return `/exports/${fileName}`
  }
}

// シングルトンインスタンスをエクスポート
export const exportManager = ExportManager.getInstance()

// 便利な関数をエクスポート
export const exportPDCAData = exportManager.exportPDCAData.bind(exportManager)
export const exportSalesData = exportManager.exportSalesData.bind(exportManager)
export const exportUserData = exportManager.exportUserData.bind(exportManager)
export const exportAuditLogs = exportManager.exportAuditLogs.bind(exportManager)
export const exportCustomData = exportManager.exportCustomData.bind(exportManager)
export const getExportJob = exportManager.getExportJob.bind(exportManager)
export const getExportJobs = exportManager.getExportJobs.bind(exportManager)
export const cancelExportJob = exportManager.cancelExportJob.bind(exportManager)
export const createExportConfig = exportManager.createExportConfig.bind(exportManager)
export const updateExportConfig = exportManager.updateExportConfig.bind(exportManager)
export const deleteExportConfig = exportManager.deleteExportConfig.bind(exportManager)

