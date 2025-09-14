/**
 * エラー追跡システム
 * リアルタイムでのエラー監視、分類、アラート
 */

export interface ErrorEvent {
  id: string
  timestamp: number
  type: 'javascript' | 'network' | 'api' | 'validation' | 'security' | 'performance'
  severity: 'low' | 'medium' | 'high' | 'critical'
  message: string
  stack?: string
  url: string
  userAgent: string
  userId?: string
  sessionId?: string
  context: Record<string, any>
  resolved: boolean
  resolvedAt?: number
  resolvedBy?: string
}

export interface ErrorAlert {
  id: string
  errorId: string
  type: 'email' | 'slack' | 'webhook' | 'dashboard'
  recipients: string[]
  message: string
  sentAt: number
  status: 'pending' | 'sent' | 'failed'
}

export interface ErrorStats {
  totalErrors: number
  errorsByType: Record<string, number>
  errorsBySeverity: Record<string, number>
  errorsByHour: Record<string, number>
  topErrors: Array<{
    message: string
    count: number
    lastOccurred: number
  }>
  resolutionRate: number
  averageResolutionTime: number
}

class ErrorTracker {
  private static instance: ErrorTracker
  private errors: Map<string, ErrorEvent> = new Map()
  private alerts: Map<string, ErrorAlert> = new Map()
  private isInitialized = false
  private alertThresholds = {
    critical: 1,
    high: 5,
    medium: 10,
    low: 50
  }

  static getInstance(): ErrorTracker {
    if (!ErrorTracker.instance) {
      ErrorTracker.instance = new ErrorTracker()
    }
    return ErrorTracker.instance
  }

  /**
   * エラートラッカーを初期化
   */
  initialize(): void {
    if (this.isInitialized || typeof window === 'undefined') return

    this.isInitialized = true
    this.setupGlobalErrorHandlers()
    this.setupUnhandledRejectionHandler()
    this.setupNetworkErrorHandler()
    this.setupPerformanceErrorHandler()
  }

  /**
   * グローバルエラーハンドラーの設定
   */
  private setupGlobalErrorHandlers(): void {
    // JavaScript エラー
    window.addEventListener('error', (event) => {
      this.trackError({
        type: 'javascript',
        severity: 'high',
        message: event.message,
        stack: event.error?.stack,
        context: {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        }
      })
    })

    // リソース読み込みエラー
    window.addEventListener('error', (event) => {
      if (event.target !== window) {
        this.trackError({
          type: 'network',
          severity: 'medium',
          message: `Failed to load resource: ${(event.target as any).src || (event.target as any).href}`,
          context: {
            tagName: (event.target as any).tagName,
            src: (event.target as any).src,
            href: (event.target as any).href
          }
        })
      }
    }, true)
  }

  /**
   * 未処理のPromise拒否ハンドラー
   */
  private setupUnhandledRejectionHandler(): void {
    window.addEventListener('unhandledrejection', (event) => {
      this.trackError({
        type: 'javascript',
        severity: 'high',
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        context: {
          reason: event.reason
        }
      })
    })
  }

  /**
   * ネットワークエラーハンドラー
   */
  private setupNetworkErrorHandler(): void {
    const originalFetch = window.fetch
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args)
        
        if (!response.ok) {
          this.trackError({
            type: 'network',
            severity: response.status >= 500 ? 'high' : 'medium',
            message: `HTTP ${response.status}: ${response.statusText}`,
            context: {
              url: args[0],
              status: response.status,
              statusText: response.statusText
            }
          })
        }
        
        return response
      } catch (error) {
        this.trackError({
          type: 'network',
          severity: 'high',
          message: `Network request failed: ${error}`,
          context: {
            url: args[0],
            error: error
          }
        })
        throw error
      }
    }
  }

  /**
   * パフォーマンスエラーハンドラー
   */
  private setupPerformanceErrorHandler(): void {
    if ('PerformanceObserver' in window) {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'navigation') {
            const navEntry = entry as PerformanceNavigationTiming
            if (navEntry.loadEventEnd - navEntry.loadEventStart > 5000) {
              this.trackError({
                type: 'performance',
                severity: 'medium',
                message: 'Page load time exceeded 5 seconds',
                context: {
                  loadTime: navEntry.loadEventEnd - navEntry.loadEventStart,
                  domContentLoaded: navEntry.domContentLoadedEventEnd - navEntry.domContentLoadedEventStart
                }
              })
            }
          }
        }
      })
      
      observer.observe({ entryTypes: ['navigation'] })
    }
  }

  /**
   * エラーを追跡
   */
  trackError(errorData: Partial<ErrorEvent>): void {
    const error: ErrorEvent = {
      id: this.generateErrorId(),
      timestamp: Date.now(),
      type: errorData.type || 'javascript',
      severity: errorData.severity || 'medium',
      message: errorData.message || 'Unknown error',
      stack: errorData.stack,
      url: window.location.href,
      userAgent: navigator.userAgent,
      userId: this.getCurrentUserId(),
      sessionId: this.getCurrentSessionId(),
      context: errorData.context || {},
      resolved: false,
      ...errorData
    }

    this.errors.set(error.id, error)
    this.checkAlertThresholds(error)
    this.sendToServer(error)
  }

  /**
   * カスタムエラーを追跡
   */
  trackCustomError(
    message: string,
    type: ErrorEvent['type'] = 'javascript',
    severity: ErrorEvent['severity'] = 'medium',
    context: Record<string, any> = {}
  ): void {
    this.trackError({
      type,
      severity,
      message,
      context
    })
  }

  /**
   * APIエラーを追跡
   */
  trackApiError(
    endpoint: string,
    status: number,
    message: string,
    context: Record<string, any> = {}
  ): void {
    this.trackError({
      type: 'api',
      severity: status >= 500 ? 'high' : status >= 400 ? 'medium' : 'low',
      message: `API Error ${status}: ${message}`,
      context: {
        endpoint,
        status,
        ...context
      }
    })
  }

  /**
   * バリデーションエラーを追跡
   */
  trackValidationError(
    field: string,
    value: any,
    rule: string,
    context: Record<string, any> = {}
  ): void {
    this.trackError({
      type: 'validation',
      severity: 'low',
      message: `Validation failed for ${field}: ${rule}`,
      context: {
        field,
        value,
        rule,
        ...context
      }
    })
  }

  /**
   * セキュリティエラーを追跡
   */
  trackSecurityError(
    type: 'unauthorized' | 'forbidden' | 'suspicious' | 'rate_limit',
    message: string,
    context: Record<string, any> = {}
  ): void {
    this.trackError({
      type: 'security',
      severity: 'high',
      message: `Security ${type}: ${message}`,
      context: {
        securityType: type,
        ...context
      }
    })
  }

  /**
   * アラート閾値のチェック
   */
  private checkAlertThresholds(error: ErrorEvent): void {
    const errorCount = this.getErrorCountBySeverity(error.severity)
    const threshold = this.alertThresholds[error.severity]

    if (errorCount >= threshold) {
      this.createAlert(error)
    }
  }

  /**
   * アラートを作成
   */
  private createAlert(error: ErrorEvent): void {
    const alert: ErrorAlert = {
      id: this.generateAlertId(),
      errorId: error.id,
      type: 'dashboard',
      recipients: this.getAlertRecipients(error.severity),
      message: this.generateAlertMessage(error),
      sentAt: Date.now(),
      status: 'pending'
    }

    this.alerts.set(alert.id, alert)
    this.sendAlert(alert)
  }

  /**
   * アラートを送信
   */
  private async sendAlert(alert: ErrorAlert): Promise<void> {
    try {
      // ダッシュボードに表示
      this.displayAlertInDashboard(alert)
      
      // 外部サービスに送信（実装例）
      if (alert.type === 'webhook') {
        await this.sendWebhookAlert(alert)
      }
      
      alert.status = 'sent'
    } catch (error) {
      alert.status = 'failed'
      console.error('Failed to send alert:', error)
    }
  }

  /**
   * ダッシュボードにアラートを表示
   */
  private displayAlertInDashboard(alert: ErrorAlert): void {
    // カスタムイベントを発火
    window.dispatchEvent(new CustomEvent('error-alert', {
      detail: alert
    }))
  }

  /**
   * エラー統計を取得
   */
  getErrorStats(): ErrorStats {
    const errors = Array.from(this.errors.values())
    const now = Date.now()
    const oneHourAgo = now - (60 * 60 * 1000)

    const errorsByType = errors.reduce((acc, error) => {
      acc[error.type] = (acc[error.type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const errorsBySeverity = errors.reduce((acc, error) => {
      acc[error.severity] = (acc[error.severity] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const errorsByHour = errors
      .filter(error => error.timestamp > oneHourAgo)
      .reduce((acc, error) => {
        const hour = new Date(error.timestamp).getHours()
        acc[hour] = (acc[hour] || 0) + 1
        return acc
      }, {} as Record<string, number>)

    const topErrors = this.getTopErrors(errors)
    const resolvedErrors = errors.filter(error => error.resolved)
    const resolutionRate = errors.length > 0 ? (resolvedErrors.length / errors.length) * 100 : 0

    const averageResolutionTime = resolvedErrors.length > 0
      ? resolvedErrors.reduce((sum, error) => {
          return sum + ((error.resolvedAt || 0) - error.timestamp)
        }, 0) / resolvedErrors.length
      : 0

    return {
      totalErrors: errors.length,
      errorsByType,
      errorsBySeverity,
      errorsByHour,
      topErrors,
      resolutionRate,
      averageResolutionTime
    }
  }

  /**
   * エラーを解決済みにマーク
   */
  resolveError(errorId: string, resolvedBy: string): void {
    const error = this.errors.get(errorId)
    if (error) {
      error.resolved = true
      error.resolvedAt = Date.now()
      error.resolvedBy = resolvedBy
      this.errors.set(errorId, error)
    }
  }

  /**
   * エラーを取得
   */
  getError(errorId: string): ErrorEvent | undefined {
    return this.errors.get(errorId)
  }

  /**
   * すべてのエラーを取得
   */
  getAllErrors(): ErrorEvent[] {
    return Array.from(this.errors.values())
  }

  /**
   * ヘルパーメソッド
   */
  private generateErrorId(): string {
    return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateAlertId(): string {
    return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private getCurrentUserId(): string | undefined {
    // 実装: 現在のユーザーIDを取得
    return undefined
  }

  private getCurrentSessionId(): string | undefined {
    // 実装: 現在のセッションIDを取得
    return undefined
  }

  private getErrorCountBySeverity(severity: ErrorEvent['severity']): number {
    return Array.from(this.errors.values())
      .filter(error => error.severity === severity)
      .length
  }

  private getAlertRecipients(severity: ErrorEvent['severity']): string[] {
    // 実装: アラート受信者を取得
    return ['admin@example.com']
  }

  private generateAlertMessage(error: ErrorEvent): string {
    return `[${error.severity.toUpperCase()}] ${error.type}: ${error.message}`
  }

  private getTopErrors(errors: ErrorEvent[]): Array<{ message: string; count: number; lastOccurred: number }> {
    const errorGroups = errors.reduce((acc, error) => {
      const key = error.message
      if (!acc[key]) {
        acc[key] = { count: 0, lastOccurred: 0 }
      }
      acc[key].count++
      acc[key].lastOccurred = Math.max(acc[key].lastOccurred, error.timestamp)
      return acc
    }, {} as Record<string, { count: number; lastOccurred: number }>)

    return Object.entries(errorGroups)
      .map(([message, data]) => ({
        message,
        count: data.count,
        lastOccurred: data.lastOccurred
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
  }

  private async sendToServer(error: ErrorEvent): Promise<void> {
    try {
      await fetch('/api/monitoring/errors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(error)
      })
    } catch (err) {
      console.error('Failed to send error to server:', err)
    }
  }

  private async sendWebhookAlert(alert: ErrorAlert): Promise<void> {
    // 実装: Webhookアラートの送信
  }
}

// グローバルインスタンス
export const errorTracker = ErrorTracker.getInstance()

/**
 * エラートラッカーの初期化
 */
export function initializeErrorTracker(): void {
  errorTracker.initialize()
}

/**
 * エラートラッカーのフック
 */
export function useErrorTracker() {
  const [errors, setErrors] = React.useState<ErrorEvent[]>([])
  const [stats, setStats] = React.useState<ErrorStats | null>(null)

  React.useEffect(() => {
    // エラートラッカーを初期化
    errorTracker.initialize()

    // エラーイベントの監視
    const handleErrorAlert = (event: CustomEvent) => {
      setErrors(prev => [...prev, errorTracker.getError(event.detail.errorId)!])
    }

    window.addEventListener('error-alert', handleErrorAlert as EventListener)

    // 統計の更新
    const updateStats = () => {
      setStats(errorTracker.getErrorStats())
    }

    updateStats()
    const interval = setInterval(updateStats, 30000) // 30秒ごと

    return () => {
      window.removeEventListener('error-alert', handleErrorAlert as EventListener)
      clearInterval(interval)
    }
  }, [])

  return {
    errors,
    stats,
    trackError: errorTracker.trackCustomError.bind(errorTracker),
    trackApiError: errorTracker.trackApiError.bind(errorTracker),
    trackValidationError: errorTracker.trackValidationError.bind(errorTracker),
    trackSecurityError: errorTracker.trackSecurityError.bind(errorTracker),
    resolveError: errorTracker.resolveError.bind(errorTracker)
  }
}
