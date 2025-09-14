/**
 * ヘルスチェックシステム
 * システムの健全性を監視し、問題を早期発見
 */

export interface HealthCheck {
  id: string
  name: string
  status: 'healthy' | 'degraded' | 'unhealthy'
  message: string
  timestamp: number
  duration: number
  details: Record<string, any>
}

export interface HealthStatus {
  overall: 'healthy' | 'degraded' | 'unhealthy'
  checks: HealthCheck[]
  timestamp: number
  uptime: number
  version: string
}

export interface HealthCheckConfig {
  name: string
  checkFunction: () => Promise<HealthCheck>
  interval: number // ミリ秒
  timeout: number // ミリ秒
  retries: number
  enabled: boolean
}

class HealthChecker {
  private static instance: HealthChecker
  private checks: Map<string, HealthCheckConfig> = new Map()
  private intervals: Map<string, NodeJS.Timeout> = new Map()
  private isInitialized = false
  private startTime = Date.now()

  static getInstance(): HealthChecker {
    if (!HealthChecker.instance) {
      HealthChecker.instance = new HealthChecker()
    }
    return HealthChecker.instance
  }

  /**
   * ヘルスチェッカーを初期化
   */
  initialize(): void {
    if (this.isInitialized) return

    this.isInitialized = true
    this.setupDefaultChecks()
    this.startAllChecks()
  }

  /**
   * デフォルトのヘルスチェックを設定
   */
  private setupDefaultChecks(): void {
    // データベース接続チェック
    this.addCheck({
      name: 'database',
      checkFunction: this.checkDatabase.bind(this),
      interval: 30000, // 30秒
      timeout: 5000, // 5秒
      retries: 3,
      enabled: true
    })

    // API応答時間チェック
    this.addCheck({
      name: 'api_response',
      checkFunction: this.checkApiResponse.bind(this),
      interval: 60000, // 1分
      timeout: 10000, // 10秒
      retries: 2,
      enabled: true
    })

    // メモリ使用量チェック
    this.addCheck({
      name: 'memory_usage',
      checkFunction: this.checkMemoryUsage.bind(this),
      interval: 120000, // 2分
      timeout: 1000, // 1秒
      retries: 1,
      enabled: true
    })

    // ディスク使用量チェック
    this.addCheck({
      name: 'disk_usage',
      checkFunction: this.checkDiskUsage.bind(this),
      interval: 300000, // 5分
      timeout: 2000, // 2秒
      retries: 1,
      enabled: true
    })

    // 外部サービス依存関係チェック
    this.addCheck({
      name: 'external_services',
      checkFunction: this.checkExternalServices.bind(this),
      interval: 180000, // 3分
      timeout: 15000, // 15秒
      retries: 2,
      enabled: true
    })
  }

  /**
   * ヘルスチェックを追加
   */
  addCheck(config: HealthCheckConfig): void {
    this.checks.set(config.name, config)
    
    if (this.isInitialized && config.enabled) {
      this.startCheck(config.name)
    }
  }

  /**
   * ヘルスチェックを削除
   */
  removeCheck(name: string): void {
    this.stopCheck(name)
    this.checks.delete(name)
  }

  /**
   * すべてのチェックを開始
   */
  private startAllChecks(): void {
    for (const [name, config] of this.checks) {
      if (config.enabled) {
        this.startCheck(name)
      }
    }
  }

  /**
   * 特定のチェックを開始
   */
  private startCheck(name: string): void {
    const config = this.checks.get(name)
    if (!config) return

    const interval = setInterval(async () => {
      await this.runCheck(name)
    }, config.interval)

    this.intervals.set(name, interval)
  }

  /**
   * 特定のチェックを停止
   */
  private stopCheck(name: string): void {
    const interval = this.intervals.get(name)
    if (interval) {
      clearInterval(interval)
      this.intervals.delete(name)
    }
  }

  /**
   * ヘルスチェックを実行
   */
  private async runCheck(name: string): Promise<void> {
    const config = this.checks.get(name)
    if (!config) return

    try {
      const check = await this.executeWithTimeout(
        config.checkFunction(),
        config.timeout
      )
      
      // 結果を保存（実装例）
      this.saveHealthCheckResult(check)
      
      // アラートのチェック
      this.checkHealthAlert(check)
      
    } catch (error) {
      const failedCheck: HealthCheck = {
        id: this.generateCheckId(),
        name,
        status: 'unhealthy',
        message: `Health check failed: ${error}`,
        timestamp: Date.now(),
        duration: 0,
        details: { error: error.toString() }
      }
      
      this.saveHealthCheckResult(failedCheck)
    }
  }

  /**
   * タイムアウト付きで関数を実行
   */
  private async executeWithTimeout<T>(
    promise: Promise<T>,
    timeout: number
  ): Promise<T> {
    return Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Health check timeout')), timeout)
      })
    ])
  }

  /**
   * データベース接続チェック
   */
  private async checkDatabase(): Promise<HealthCheck> {
    const startTime = Date.now()
    
    try {
      // 実装: データベース接続テスト
      const response = await fetch('/api/health/database', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      })
      
      const duration = Date.now() - startTime
      
      if (response.ok) {
        return {
          id: this.generateCheckId(),
          name: 'database',
          status: 'healthy',
          message: 'Database connection successful',
          timestamp: Date.now(),
          duration,
          details: {
            responseTime: duration,
            statusCode: response.status
          }
        }
      } else {
        return {
          id: this.generateCheckId(),
          name: 'database',
          status: 'unhealthy',
          message: `Database connection failed: ${response.status}`,
          timestamp: Date.now(),
          duration,
          details: {
            responseTime: duration,
            statusCode: response.status
          }
        }
      }
    } catch (error) {
      return {
        id: this.generateCheckId(),
        name: 'database',
        status: 'unhealthy',
        message: `Database connection error: ${error}`,
        timestamp: Date.now(),
        duration: Date.now() - startTime,
        details: { error: error.toString() }
      }
    }
  }

  /**
   * API応答時間チェック
   */
  private async checkApiResponse(): Promise<HealthCheck> {
    const startTime = Date.now()
    
    try {
      const response = await fetch('/api/health/ping', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      })
      
      const duration = Date.now() - startTime
      
      if (response.ok && duration < 1000) {
        return {
          id: this.generateCheckId(),
          name: 'api_response',
          status: 'healthy',
          message: 'API response time is good',
          timestamp: Date.now(),
          duration,
          details: {
            responseTime: duration,
            statusCode: response.status
          }
        }
      } else if (duration < 2000) {
        return {
          id: this.generateCheckId(),
          name: 'api_response',
          status: 'degraded',
          message: 'API response time is slow',
          timestamp: Date.now(),
          duration,
          details: {
            responseTime: duration,
            statusCode: response.status
          }
        }
      } else {
        return {
          id: this.generateCheckId(),
          name: 'api_response',
          status: 'unhealthy',
          message: 'API response time is too slow',
          timestamp: Date.now(),
          duration,
          details: {
            responseTime: duration,
            statusCode: response.status
          }
        }
      }
    } catch (error) {
      return {
        id: this.generateCheckId(),
        name: 'api_response',
        status: 'unhealthy',
        message: `API response error: ${error}`,
        timestamp: Date.now(),
        duration: Date.now() - startTime,
        details: { error: error.toString() }
      }
    }
  }

  /**
   * メモリ使用量チェック
   */
  private async checkMemoryUsage(): Promise<HealthCheck> {
    const startTime = Date.now()
    
    try {
      if ('memory' in performance) {
        const memory = (performance as any).memory
        const usedJSHeapSize = memory.usedJSHeapSize
        const totalJSHeapSize = memory.totalJSHeapSize
        const jsHeapSizeLimit = memory.jsHeapSizeLimit
        
        const usagePercentage = (usedJSHeapSize / jsHeapSizeLimit) * 100
        
        let status: HealthCheck['status'] = 'healthy'
        let message = 'Memory usage is normal'
        
        if (usagePercentage > 90) {
          status = 'unhealthy'
          message = 'Memory usage is critically high'
        } else if (usagePercentage > 80) {
          status = 'degraded'
          message = 'Memory usage is high'
        }
        
        return {
          id: this.generateCheckId(),
          name: 'memory_usage',
          status,
          message,
          timestamp: Date.now(),
          duration: Date.now() - startTime,
          details: {
            usedJSHeapSize,
            totalJSHeapSize,
            jsHeapSizeLimit,
            usagePercentage: Math.round(usagePercentage * 100) / 100
          }
        }
      } else {
        return {
          id: this.generateCheckId(),
          name: 'memory_usage',
          status: 'degraded',
          message: 'Memory information not available',
          timestamp: Date.now(),
          duration: Date.now() - startTime,
          details: { note: 'Performance.memory not supported' }
        }
      }
    } catch (error) {
      return {
        id: this.generateCheckId(),
        name: 'memory_usage',
        status: 'unhealthy',
        message: `Memory check error: ${error}`,
        timestamp: Date.now(),
        duration: Date.now() - startTime,
        details: { error: error.toString() }
      }
    }
  }

  /**
   * ディスク使用量チェック
   */
  private async checkDiskUsage(): Promise<HealthCheck> {
    const startTime = Date.now()
    
    try {
      // 実装: ディスク使用量のチェック
      const response = await fetch('/api/health/disk', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      })
      
      const duration = Date.now() - startTime
      
      if (response.ok) {
        const data = await response.json()
        const usagePercentage = data.usagePercentage
        
        let status: HealthCheck['status'] = 'healthy'
        let message = 'Disk usage is normal'
        
        if (usagePercentage > 95) {
          status = 'unhealthy'
          message = 'Disk usage is critically high'
        } else if (usagePercentage > 85) {
          status = 'degraded'
          message = 'Disk usage is high'
        }
        
        return {
          id: this.generateCheckId(),
          name: 'disk_usage',
          status,
          message,
          timestamp: Date.now(),
          duration,
          details: {
            usagePercentage,
            freeSpace: data.freeSpace,
            totalSpace: data.totalSpace
          }
        }
      } else {
        return {
          id: this.generateCheckId(),
          name: 'disk_usage',
          status: 'unhealthy',
          message: `Disk usage check failed: ${response.status}`,
          timestamp: Date.now(),
          duration,
          details: { statusCode: response.status }
        }
      }
    } catch (error) {
      return {
        id: this.generateCheckId(),
        name: 'disk_usage',
        status: 'unhealthy',
        message: `Disk usage check error: ${error}`,
        timestamp: Date.now(),
        duration: Date.now() - startTime,
        details: { error: error.toString() }
      }
    }
  }

  /**
   * 外部サービス依存関係チェック
   */
  private async checkExternalServices(): Promise<HealthCheck> {
    const startTime = Date.now()
    
    try {
      const services = [
        { name: 'Firebase Auth', url: '/api/health/firebase-auth' },
        { name: 'Firestore', url: '/api/health/firestore' },
        { name: 'Storage', url: '/api/health/storage' }
      ]
      
      const results = await Promise.allSettled(
        services.map(service => 
          fetch(service.url, { method: 'GET' })
            .then(response => ({ name: service.name, status: response.ok }))
        )
      )
      
      const failedServices = results
        .filter((result, index) => 
          result.status === 'rejected' || 
          (result.status === 'fulfilled' && !result.value.status)
        )
        .map((result, index) => 
          result.status === 'fulfilled' ? result.value.name : services[index].name
        )
      
      const duration = Date.now() - startTime
      
      if (failedServices.length === 0) {
        return {
          id: this.generateCheckId(),
          name: 'external_services',
          status: 'healthy',
          message: 'All external services are healthy',
          timestamp: Date.now(),
          duration,
          details: { services: services.length, failed: 0 }
        }
      } else if (failedServices.length < services.length) {
        return {
          id: this.generateCheckId(),
          name: 'external_services',
          status: 'degraded',
          message: `Some external services are down: ${failedServices.join(', ')}`,
          timestamp: Date.now(),
          duration,
          details: { 
            services: services.length, 
            failed: failedServices.length,
            failedServices 
          }
        }
      } else {
        return {
          id: this.generateCheckId(),
          name: 'external_services',
          status: 'unhealthy',
          message: 'All external services are down',
          timestamp: Date.now(),
          duration,
          details: { 
            services: services.length, 
            failed: failedServices.length,
            failedServices 
          }
        }
      }
    } catch (error) {
      return {
        id: this.generateCheckId(),
        name: 'external_services',
        status: 'unhealthy',
        message: `External services check error: ${error}`,
        timestamp: Date.now(),
        duration: Date.now() - startTime,
        details: { error: error.toString() }
      }
    }
  }

  /**
   * ヘルスチェック結果を保存
   */
  private saveHealthCheckResult(check: HealthCheck): void {
    // 実装: ヘルスチェック結果の保存
    console.log('Health check result:', check)
  }

  /**
   * ヘルスアラートのチェック
   */
  private checkHealthAlert(check: HealthCheck): void {
    if (check.status === 'unhealthy') {
      // カスタムイベントを発火
      window.dispatchEvent(new CustomEvent('health-alert', {
        detail: check
      }))
    }
  }

  /**
   * 現在のヘルスステータスを取得
   */
  getHealthStatus(): HealthStatus {
    const checks = Array.from(this.checks.keys()).map(name => {
      // 実装: 最新のヘルスチェック結果を取得
      return {
        id: this.generateCheckId(),
        name,
        status: 'healthy' as const,
        message: 'Check not run yet',
        timestamp: Date.now(),
        duration: 0,
        details: {}
      }
    })
    
    const overall = this.calculateOverallStatus(checks)
    
    return {
      overall,
      checks,
      timestamp: Date.now(),
      uptime: Date.now() - this.startTime,
      version: '1.0.0'
    }
  }

  /**
   * 全体のステータスを計算
   */
  private calculateOverallStatus(checks: HealthCheck[]): HealthStatus['overall'] {
    if (checks.some(check => check.status === 'unhealthy')) {
      return 'unhealthy'
    } else if (checks.some(check => check.status === 'degraded')) {
      return 'degraded'
    } else {
      return 'healthy'
    }
  }

  /**
   * ヘルスチェッカーを停止
   */
  stop(): void {
    for (const interval of this.intervals.values()) {
      clearInterval(interval)
    }
    this.intervals.clear()
    this.isInitialized = false
  }

  /**
   * ヘルパーメソッド
   */
  private generateCheckId(): string {
    return `check_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// グローバルインスタンス
export const healthChecker = HealthChecker.getInstance()

/**
 * ヘルスチェッカーの初期化
 */
export function initializeHealthChecker(): void {
  healthChecker.initialize()
}

/**
 * ヘルスチェッカーのフック
 */
export function useHealthChecker() {
  const [healthStatus, setHealthStatus] = React.useState<HealthStatus | null>(null)

  React.useEffect(() => {
    // ヘルスチェッカーを初期化
    healthChecker.initialize()

    // ヘルスアラートの監視
    const handleHealthAlert = (event: CustomEvent) => {
      console.warn('Health alert:', event.detail)
    }

    window.addEventListener('health-alert', handleHealthAlert as EventListener)

    // ヘルスステータスの更新
    const updateHealthStatus = () => {
      setHealthStatus(healthChecker.getHealthStatus())
    }

    updateHealthStatus()
    const interval = setInterval(updateHealthStatus, 60000) // 1分ごと

    return () => {
      window.removeEventListener('health-alert', handleHealthAlert as EventListener)
      clearInterval(interval)
    }
  }, [])

  return {
    healthStatus,
    getHealthStatus: healthChecker.getHealthStatus.bind(healthChecker)
  }
}
