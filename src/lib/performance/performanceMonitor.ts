/**
 * パフォーマンス監視システム
 * リアルタイムでのパフォーマンスメトリクス収集と分析
 */

export interface PerformanceMetrics {
  // Core Web Vitals
  lcp: number | null // Largest Contentful Paint
  fid: number | null // First Input Delay
  cls: number | null // Cumulative Layout Shift
  fcp: number | null // First Contentful Paint
  ttfb: number | null // Time to First Byte
  
  // カスタムメトリクス
  pageLoadTime: number
  domContentLoaded: number
  windowLoad: number
  memoryUsage: number | null
  networkInfo: NetworkInfo | null
  
  // リソース情報
  resources: ResourceMetrics[]
  
  // エラー情報
  errors: ErrorMetrics[]
  
  timestamp: number
  url: string
  userAgent: string
}

export interface NetworkInfo {
  effectiveType: string
  downlink: number
  rtt: number
  saveData: boolean
}

export interface ResourceMetrics {
  name: string
  type: string
  size: number
  duration: number
  startTime: number
  transferSize: number
  isCacheHit: boolean
}

export interface ErrorMetrics {
  message: string
  source: string
  lineno: number
  colno: number
  stack?: string
  timestamp: number
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics
  private observers: PerformanceObserver[] = []
  private isInitialized = false

  constructor() {
    this.metrics = this.initializeMetrics()
  }

  private initializeMetrics(): PerformanceMetrics {
    return {
      lcp: null,
      fid: null,
      cls: null,
      fcp: null,
      ttfb: null,
      pageLoadTime: 0,
      domContentLoaded: 0,
      windowLoad: 0,
      memoryUsage: null,
      networkInfo: null,
      resources: [],
      errors: [],
      timestamp: Date.now(),
      url: typeof window !== 'undefined' ? window.location.href : '',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
    }
  }

  /**
   * パフォーマンス監視を開始
   */
  public startMonitoring(): void {
    if (this.isInitialized || typeof window === 'undefined') return

    this.isInitialized = true
    this.setupCoreWebVitals()
    this.setupResourceMonitoring()
    this.setupErrorMonitoring()
    this.setupMemoryMonitoring()
    this.setupNetworkMonitoring()
    this.setupPageLoadMonitoring()
  }

  /**
   * Core Web Vitalsの監視
   */
  private setupCoreWebVitals(): void {
    // LCP (Largest Contentful Paint)
    this.observeLCP()
    
    // FID (First Input Delay)
    this.observeFID()
    
    // CLS (Cumulative Layout Shift)
    this.observeCLS()
    
    // FCP (First Contentful Paint)
    this.observeFCP()
    
    // TTFB (Time to First Byte)
    this.observeTTFB()
  }

  private observeLCP(): void {
    if (!('PerformanceObserver' in window)) return

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      const lastEntry = entries[entries.length - 1]
      this.metrics.lcp = lastEntry.startTime
    })

    observer.observe({ entryTypes: ['largest-contentful-paint'] })
    this.observers.push(observer)
  }

  private observeFID(): void {
    if (!('PerformanceObserver' in window)) return

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      for (const entry of entries) {
        this.metrics.fid = entry.processingStart - entry.startTime
      }
    })

    observer.observe({ entryTypes: ['first-input'] })
    this.observers.push(observer)
  }

  private observeCLS(): void {
    if (!('PerformanceObserver' in window)) return

    let clsValue = 0
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!(entry as any).hadRecentInput) {
          clsValue += (entry as any).value
        }
      }
      this.metrics.cls = clsValue
    })

    observer.observe({ entryTypes: ['layout-shift'] })
    this.observers.push(observer)
  }

  private observeFCP(): void {
    if (!('PerformanceObserver' in window)) return

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      for (const entry of entries) {
        if (entry.name === 'first-contentful-paint') {
          this.metrics.fcp = entry.startTime
        }
      }
    })

    observer.observe({ entryTypes: ['paint'] })
    this.observers.push(observer)
  }

  private observeTTFB(): void {
    if (!('PerformanceObserver' in window)) return

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      for (const entry of entries) {
        if (entry.entryType === 'navigation') {
          this.metrics.ttfb = (entry as any).responseStart - (entry as any).requestStart
        }
      }
    })

    observer.observe({ entryTypes: ['navigation'] })
    this.observers.push(observer)
  }

  /**
   * リソース監視
   */
  private setupResourceMonitoring(): void {
    if (!('PerformanceObserver' in window)) return

    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries()
      for (const entry of entries) {
        const resource: ResourceMetrics = {
          name: entry.name,
          type: this.getResourceType(entry),
          size: entry.transferSize,
          duration: entry.duration,
          startTime: entry.startTime,
          transferSize: entry.transferSize,
          isCacheHit: entry.transferSize === 0
        }
        this.metrics.resources.push(resource)
      }
    })

    observer.observe({ entryTypes: ['resource'] })
    this.observers.push(observer)
  }

  private getResourceType(entry: PerformanceEntry): string {
    if (entry.name.includes('.js')) return 'script'
    if (entry.name.includes('.css')) return 'stylesheet'
    if (entry.name.includes('.png') || entry.name.includes('.jpg') || entry.name.includes('.jpeg') || entry.name.includes('.gif') || entry.name.includes('.webp')) return 'image'
    if (entry.name.includes('.woff') || entry.name.includes('.woff2') || entry.name.includes('.ttf')) return 'font'
    if (entry.name.includes('.mp4') || entry.name.includes('.webm')) return 'video'
    return 'other'
  }

  /**
   * エラー監視
   */
  private setupErrorMonitoring(): void {
    window.addEventListener('error', (event) => {
      const error: ErrorMetrics = {
        message: event.message,
        source: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack,
        timestamp: Date.now()
      }
      this.metrics.errors.push(error)
    })

    window.addEventListener('unhandledrejection', (event) => {
      const error: ErrorMetrics = {
        message: event.reason?.message || 'Unhandled Promise Rejection',
        source: 'promise',
        lineno: 0,
        colno: 0,
        stack: event.reason?.stack,
        timestamp: Date.now()
      }
      this.metrics.errors.push(error)
    })
  }

  /**
   * メモリ使用量監視
   */
  private setupMemoryMonitoring(): void {
    if ('memory' in performance) {
      const updateMemoryUsage = () => {
        this.metrics.memoryUsage = (performance as any).memory.usedJSHeapSize
      }
      
      updateMemoryUsage()
      setInterval(updateMemoryUsage, 5000) // 5秒ごとに更新
    }
  }

  /**
   * ネットワーク情報監視
   */
  private setupNetworkMonitoring(): void {
    if ('connection' in navigator) {
      const connection = (navigator as any).connection
      this.metrics.networkInfo = {
        effectiveType: connection.effectiveType,
        downlink: connection.downlink,
        rtt: connection.rtt,
        saveData: connection.saveData
      }
    }
  }

  /**
   * ページ読み込み監視
   */
  private setupPageLoadMonitoring(): void {
    const updatePageLoadTime = () => {
      const navigation = performance.getEntriesByType('navigation')[0] as any
      if (navigation) {
        this.metrics.pageLoadTime = navigation.loadEventEnd - navigation.loadEventStart
        this.metrics.domContentLoaded = navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart
        this.metrics.windowLoad = navigation.loadEventEnd - navigation.loadEventStart
      }
    }

    if (document.readyState === 'complete') {
      updatePageLoadTime()
    } else {
      window.addEventListener('load', updatePageLoadTime)
    }
  }

  /**
   * メトリクスを取得
   */
  public getMetrics(): PerformanceMetrics {
    return { ...this.metrics }
  }

  /**
   * メトリクスをリセット
   */
  public resetMetrics(): void {
    this.metrics = this.initializeMetrics()
  }

  /**
   * メトリクスをサーバーに送信
   */
  public async sendMetrics(endpoint: string = '/api/performance/metrics'): Promise<void> {
    try {
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(this.metrics)
      })
    } catch (error) {
      console.error('Failed to send performance metrics:', error)
    }
  }

  /**
   * パフォーマンス監視を停止
   */
  public stopMonitoring(): void {
    this.observers.forEach(observer => observer.disconnect())
    this.observers = []
    this.isInitialized = false
  }

  /**
   * パフォーマンススコアを計算
   */
  public calculatePerformanceScore(): number {
    let score = 100

    // LCP スコア (2.5秒以下が良い)
    if (this.metrics.lcp && this.metrics.lcp > 2500) {
      score -= Math.min(30, (this.metrics.lcp - 2500) / 100)
    }

    // FID スコア (100ms以下が良い)
    if (this.metrics.fid && this.metrics.fid > 100) {
      score -= Math.min(25, (this.metrics.fid - 100) / 10)
    }

    // CLS スコア (0.1以下が良い)
    if (this.metrics.cls && this.metrics.cls > 0.1) {
      score -= Math.min(25, this.metrics.cls * 100)
    }

    // FCP スコア (1.8秒以下が良い)
    if (this.metrics.fcp && this.metrics.fcp > 1800) {
      score -= Math.min(20, (this.metrics.fcp - 1800) / 100)
    }

    return Math.max(0, Math.round(score))
  }
}

// グローバルインスタンス
export const performanceMonitor = new PerformanceMonitor()

/**
 * パフォーマンス監視フック
 */
export function usePerformanceMonitor() {
  const [metrics, setMetrics] = React.useState<PerformanceMetrics | null>(null)
  const [score, setScore] = React.useState<number>(0)

  React.useEffect(() => {
    performanceMonitor.startMonitoring()

    const updateMetrics = () => {
      const currentMetrics = performanceMonitor.getMetrics()
      setMetrics(currentMetrics)
      setScore(performanceMonitor.calculatePerformanceScore())
    }

    // 初期メトリクス取得
    updateMetrics()

    // 定期的にメトリクス更新
    const interval = setInterval(updateMetrics, 10000) // 10秒ごと

    return () => {
      clearInterval(interval)
      performanceMonitor.stopMonitoring()
    }
  }, [])

  return {
    metrics,
    score,
    sendMetrics: () => performanceMonitor.sendMetrics()
  }
}
