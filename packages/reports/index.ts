// 高度なレポート機能
import { adminDb } from '@/lib/firebase/admin'
import { AdminUser } from '../auth/types'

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

/**
 * レポート管理クラス
 */
export class ReportManager {
  private static instance: ReportManager

  private constructor() {}

  static getInstance(): ReportManager {
    if (!ReportManager.instance) {
      ReportManager.instance = new ReportManager()
    }
    return ReportManager.instance
  }

  /**
   * PDCAサイクル分析レポート
   */
  async generatePDCAReport(params: {
    teamId?: string
    salesPersonId?: string
    startDate: Date
    endDate: Date
    includeDetails?: boolean
  }): Promise<ReportResult> {
    const startTime = Date.now()
    
    try {
      // PDCAサイクルデータを取得
      let query = adminDb.collection('pdca_cycles')
        .where('createdAt', '>=', params.startDate)
        .where('createdAt', '<=', params.endDate)

      if (params.teamId) {
        query = query.where('teamId', '==', params.teamId)
      }
      if (params.salesPersonId) {
        query = query.where('salesPersonId', '==', params.salesPersonId)
      }

      const cyclesSnapshot = await query.get()
      const cycles = cyclesSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))

      // 各サイクルの詳細データを取得
      const detailedData = await Promise.all(
        cycles.map(async (cycle) => {
          const [plans, actions, checks, executions] = await Promise.all([
            this.getCollectionData('plans', 'pdcaCycleId', cycle.id),
            this.getCollectionData('actions', 'pdcaCycleId', cycle.id),
            this.getCollectionData('checks', 'pdcaCycleId', cycle.id),
            this.getCollectionData('executions', 'pdcaCycleId', cycle.id),
          ])

          return {
            ...cycle,
            plans,
            actions,
            checks,
            executions,
          }
        })
      )

      // 分析データを生成
      const analysis = this.analyzePDCAData(detailedData, params.includeDetails)

      const result: ReportResult = {
        id: `pdca_${Date.now()}`,
        configId: 'pdca_analysis',
        parameters: params,
        data: analysis,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'success',
        executionTime: Date.now() - startTime,
        recordCount: cycles.length,
      }

      // レポート結果を保存
      await adminDb.collection('report_results').add(result)

      return result
    } catch (error) {
      const result: ReportResult = {
        id: `pdca_${Date.now()}`,
        configId: 'pdca_analysis',
        parameters: params,
        data: null,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        executionTime: Date.now() - startTime,
        recordCount: 0,
      }

      await adminDb.collection('report_results').add(result)
      throw error
    }
  }

  /**
   * 営業パフォーマンスレポート
   */
  async generateSalesReport(params: {
    teamId?: string
    salesPersonId?: string
    startDate: Date
    endDate: Date
    metrics: string[]
  }): Promise<ReportResult> {
    const startTime = Date.now()

    try {
      // 営業リードデータを取得
      let query = adminDb.collection('sales_leads')
        .where('createdAt', '>=', params.startDate)
        .where('createdAt', '<=', params.endDate)

      if (params.teamId) {
        query = query.where('teamId', '==', params.teamId)
      }
      if (params.salesPersonId) {
        query = query.where('assignedTo', '==', params.salesPersonId)
      }

      const leadsSnapshot = await query.get()
      const leads = leadsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))

      // 進捗ログデータを取得
      const leadIds = leads.map(lead => lead.id)
      const progressLogs = await this.getCollectionData('progress_logs', 'leadId', leadIds)

      // 分析データを生成
      const analysis = this.analyzeSalesData(leads, progressLogs, params.metrics)

      const result: ReportResult = {
        id: `sales_${Date.now()}`,
        configId: 'sales_analysis',
        parameters: params,
        data: analysis,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'success',
        executionTime: Date.now() - startTime,
        recordCount: leads.length,
      }

      await adminDb.collection('report_results').add(result)
      return result
    } catch (error) {
      const result: ReportResult = {
        id: `sales_${Date.now()}`,
        configId: 'sales_analysis',
        parameters: params,
        data: null,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        executionTime: Date.now() - startTime,
        recordCount: 0,
      }

      await adminDb.collection('report_results').add(result)
      throw error
    }
  }

  /**
   * ユーザーパフォーマンスレポート
   */
  async generateUserPerformanceReport(params: {
    teamId?: string
    userIds?: string[]
    startDate: Date
    endDate: Date
    metrics: string[]
  }): Promise<ReportResult> {
    const startTime = Date.now()

    try {
      // ユーザーデータを取得
      let query = adminDb.collection('users')
        .where('createdAt', '>=', params.startDate)

      if (params.teamId) {
        query = query.where('teamId', '==', params.teamId)
      }

      const usersSnapshot = await query.get()
      let users = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }))

      if (params.userIds) {
        users = users.filter(user => params.userIds!.includes(user.id))
      }

      // 各ユーザーの活動データを取得
      const userActivities = await Promise.all(
        users.map(async (user) => {
          const [pdcaCycles, salesLeads, actions] = await Promise.all([
            this.getCollectionData('pdca_cycles', 'salesPersonId', user.id),
            this.getCollectionData('sales_leads', 'assignedTo', user.id),
            this.getCollectionData('actions', 'assignedTo', user.id),
          ])

          return {
            user,
            pdcaCycles,
            salesLeads,
            actions,
          }
        })
      )

      // 分析データを生成
      const analysis = this.analyzeUserPerformanceData(userActivities, params.metrics)

      const result: ReportResult = {
        id: `user_performance_${Date.now()}`,
        configId: 'user_performance_analysis',
        parameters: params,
        data: analysis,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'success',
        executionTime: Date.now() - startTime,
        recordCount: users.length,
      }

      await adminDb.collection('report_results').add(result)
      return result
    } catch (error) {
      const result: ReportResult = {
        id: `user_performance_${Date.now()}`,
        configId: 'user_performance_analysis',
        parameters: params,
        data: null,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        executionTime: Date.now() - startTime,
        recordCount: 0,
      }

      await adminDb.collection('report_results').add(result)
      throw error
    }
  }

  /**
   * カスタムレポートの実行
   */
  async executeCustomReport(configId: string, parameters: Record<string, any>): Promise<ReportResult> {
    const startTime = Date.now()

    try {
      // レポート設定を取得
      const configDoc = await adminDb.collection('report_configs').doc(configId).get()
      if (!configDoc.exists) {
        throw new Error(`レポート設定 ${configId} が見つかりません`)
      }

      const config = configDoc.data() as ReportConfig
      if (!config.enabled) {
        throw new Error(`レポート設定 ${configId} は無効です`)
      }

      // パラメータの検証
      this.validateReportParameters(config.parameters, parameters)

      // レポートの実行（設定に基づいて）
      let data: any
      switch (config.type) {
        case 'pdca':
          data = await this.executePDCAReport(parameters)
          break
        case 'sales':
          data = await this.executeSalesReport(parameters)
          break
        case 'performance':
          data = await this.executePerformanceReport(parameters)
          break
        default:
          throw new Error(`サポートされていないレポートタイプ: ${config.type}`)
      }

      const result: ReportResult = {
        id: `${configId}_${Date.now()}`,
        configId,
        parameters,
        data,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'success',
        executionTime: Date.now() - startTime,
        recordCount: this.countRecords(data),
      }

      await adminDb.collection('report_results').add(result)
      return result
    } catch (error) {
      const result: ReportResult = {
        id: `${configId}_${Date.now()}`,
        configId,
        parameters,
        data: null,
        generatedAt: new Date(),
        generatedBy: 'system',
        status: 'failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        executionTime: Date.now() - startTime,
        recordCount: 0,
      }

      await adminDb.collection('report_results').add(result)
      throw error
    }
  }

  /**
   * レポート結果の取得
   */
  async getReportResults(options: {
    configId?: string
    status?: string
    startDate?: Date
    endDate?: Date
    limit?: number
    offset?: number
  } = {}): Promise<ReportResult[]> {
    let query = adminDb.collection('report_results')

    if (options.configId) {
      query = query.where('configId', '==', options.configId)
    }
    if (options.status) {
      query = query.where('status', '==', options.status)
    }
    if (options.startDate) {
      query = query.where('generatedAt', '>=', options.startDate)
    }
    if (options.endDate) {
      query = query.where('generatedAt', '<=', options.endDate)
    }

    query = query.orderBy('generatedAt', 'desc')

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
    })) as ReportResult[]
  }

  /**
   * レポート設定の管理
   */
  async createReportConfig(config: Omit<ReportConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const configData = {
      ...config,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    const docRef = await adminDb.collection('report_configs').add(configData)
    return docRef.id
  }

  async updateReportConfig(configId: string, updates: Partial<ReportConfig>): Promise<void> {
    await adminDb.collection('report_configs').doc(configId).update({
      ...updates,
      updatedAt: new Date(),
    })
  }

  async deleteReportConfig(configId: string): Promise<void> {
    await adminDb.collection('report_configs').doc(configId).delete()
  }

  // プライベートヘルパーメソッド
  private async getCollectionData(collection: string, field: string, value: string | string[]): Promise<any[]> {
    if (Array.isArray(value)) {
      if (value.length === 0) return []
      const snapshot = await adminDb.collection(collection)
        .where(field, 'in', value)
        .get()
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    } else {
      const snapshot = await adminDb.collection(collection)
        .where(field, '==', value)
        .get()
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    }
  }

  private analyzePDCAData(cycles: any[], includeDetails: boolean = false) {
    const summary = {
      totalCycles: cycles.length,
      byStatus: {} as Record<string, number>,
      byTeam: {} as Record<string, number>,
      completionRate: 0,
      averageCycleTime: 0,
      topPerformers: [] as any[],
    }

    cycles.forEach(cycle => {
      // ステータス別集計
      summary.byStatus[cycle.status] = (summary.byStatus[cycle.status] || 0) + 1
      
      // チーム別集計
      if (cycle.teamId) {
        summary.byTeam[cycle.teamId] = (summary.byTeam[cycle.teamId] || 0) + 1
      }
    })

    // 完了率の計算
    const completedCycles = cycles.filter(cycle => cycle.status === 'completed').length
    summary.completionRate = cycles.length > 0 ? (completedCycles / cycles.length) * 100 : 0

    if (includeDetails) {
      summary.topPerformers = this.calculateTopPerformers(cycles)
    }

    return summary
  }

  private analyzeSalesData(leads: any[], progressLogs: any[], metrics: string[]) {
    const analysis: any = {
      totalLeads: leads.length,
      byStatus: {} as Record<string, number>,
      bySource: {} as Record<string, number>,
      conversionRate: 0,
      totalValue: 0,
      averageValue: 0,
    }

    leads.forEach(lead => {
      // ステータス別集計
      analysis.byStatus[lead.status] = (analysis.byStatus[lead.status] || 0) + 1
      
      // ソース別集計
      analysis.bySource[lead.source] = (analysis.bySource[lead.source] || 0) + 1
      
      // 価値の集計
      if (lead.value) {
        analysis.totalValue += lead.value
      }
    })

    // 平均価値の計算
    analysis.averageValue = leads.length > 0 ? analysis.totalValue / leads.length : 0

    // コンバージョン率の計算
    const closedLeads = leads.filter(lead => lead.status === 'closed').length
    analysis.conversionRate = leads.length > 0 ? (closedLeads / leads.length) * 100 : 0

    return analysis
  }

  private analyzeUserPerformanceData(userActivities: any[], metrics: string[]) {
    const analysis = {
      totalUsers: userActivities.length,
      userMetrics: userActivities.map(activity => ({
        userId: activity.user.id,
        userName: activity.user.displayName || activity.user.email,
        pdcaCycles: activity.pdcaCycles.length,
        salesLeads: activity.salesLeads.length,
        actions: activity.actions.length,
        performance: this.calculateUserPerformance(activity),
      })),
      topPerformers: [] as any[],
    }

    // トップパフォーマーの計算
    analysis.topPerformers = analysis.userMetrics
      .sort((a, b) => b.performance - a.performance)
      .slice(0, 10)

    return analysis
  }

  private calculateTopPerformers(cycles: any[]) {
    const userStats = new Map<string, { cycles: number, completionRate: number }>()

    cycles.forEach(cycle => {
      const userId = cycle.salesPersonId
      if (!userStats.has(userId)) {
        userStats.set(userId, { cycles: 0, completionRate: 0 })
      }

      const stats = userStats.get(userId)!
      stats.cycles++
      if (cycle.status === 'completed') {
        stats.completionRate++
      }
    })

    return Array.from(userStats.entries())
      .map(([userId, stats]) => ({
        userId,
        cycles: stats.cycles,
        completionRate: stats.completionRate / stats.cycles * 100,
      }))
      .sort((a, b) => b.completionRate - a.completionRate)
      .slice(0, 10)
  }

  private calculateUserPerformance(activity: any): number {
    let score = 0
    
    // PDCAサイクルの完了率
    const completedCycles = activity.pdcaCycles.filter((c: any) => c.status === 'completed').length
    if (activity.pdcaCycles.length > 0) {
      score += (completedCycles / activity.pdcaCycles.length) * 40
    }
    
    // 営業リードのコンバージョン率
    const closedLeads = activity.salesLeads.filter((l: any) => l.status === 'closed').length
    if (activity.salesLeads.length > 0) {
      score += (closedLeads / activity.salesLeads.length) * 40
    }
    
    // アクションの完了率
    const completedActions = activity.actions.filter((a: any) => a.status === 'completed').length
    if (activity.actions.length > 0) {
      score += (completedActions / activity.actions.length) * 20
    }
    
    return score
  }

  private validateReportParameters(requiredParams: ReportParameter[], providedParams: Record<string, any>): void {
    for (const param of requiredParams) {
      if (param.required && !(param.name in providedParams)) {
        throw new Error(`必須パラメータ ${param.name} が提供されていません`)
      }
    }
  }

  private async executePDCAReport(parameters: Record<string, any>): Promise<any> {
    // PDCAレポートの実行ロジック
    return this.generatePDCAReport(parameters)
  }

  private async executeSalesReport(parameters: Record<string, any>): Promise<any> {
    // 営業レポートの実行ロジック
    return this.generateSalesReport(parameters)
  }

  private async executePerformanceReport(parameters: Record<string, any>): Promise<any> {
    // パフォーマンスレポートの実行ロジック
    return this.generateUserPerformanceReport(parameters)
  }

  private countRecords(data: any): number {
    if (Array.isArray(data)) return data.length
    if (data && typeof data === 'object') {
      if (data.recordCount !== undefined) return data.recordCount
      if (data.total !== undefined) return data.total
    }
    return 0
  }
}

// シングルトンインスタンスをエクスポート
export const reportManager = ReportManager.getInstance()

// 便利な関数をエクスポート
export const generatePDCAReport = reportManager.generatePDCAReport.bind(reportManager)
export const generateSalesReport = reportManager.generateSalesReport.bind(reportManager)
export const generateUserPerformanceReport = reportManager.generateUserPerformanceReport.bind(reportManager)
export const executeCustomReport = reportManager.executeCustomReport.bind(reportManager)
export const getReportResults = reportManager.getReportResults.bind(reportManager)
export const createReportConfig = reportManager.createReportConfig.bind(reportManager)
export const updateReportConfig = reportManager.updateReportConfig.bind(reportManager)
export const deleteReportConfig = reportManager.deleteReportConfig.bind(reportManager)

