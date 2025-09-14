/**
 * 統一されたログ管理システム
 * 本番環境と開発環境で適切なログレベルを管理
 */

export enum LogLevel {
  ERROR = 0,
  WARN = 1,
  INFO = 2,
  DEBUG = 3
}

interface LogContext {
  userId?: string
  action?: string
  resource?: string
  metadata?: Record<string, any>
}

class Logger {
  private logLevel: LogLevel
  private isDevelopment: boolean

  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development'
    this.logLevel = this.isDevelopment ? LogLevel.DEBUG : LogLevel.INFO
  }

  private shouldLog(level: LogLevel): boolean {
    return level <= this.logLevel
  }

  private formatMessage(level: string, message: string, context?: LogContext): string {
    const timestamp = new Date().toISOString()
    const contextStr = context ? ` [${JSON.stringify(context)}]` : ''
    return `[${timestamp}] ${level}${contextStr}: ${message}`
  }

  error(message: string, error?: Error, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.ERROR)) return

    const errorDetails = error ? {
      name: error.name,
      message: error.message,
      stack: this.isDevelopment ? error.stack : undefined
    } : undefined

    console.error(this.formatMessage('ERROR', message, context), errorDetails)
  }

  warn(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.WARN)) return
    console.warn(this.formatMessage('WARN', message, context))
  }

  info(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.INFO)) return
    console.log(this.formatMessage('INFO', message, context))
  }

  debug(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.DEBUG)) return
    console.log(this.formatMessage('DEBUG', message, context))
  }

  // API専用のログメソッド
  apiError(endpoint: string, error: Error, context?: LogContext): void {
    this.error(`API Error: ${endpoint}`, error, {
      ...context,
      action: 'api_error',
      resource: endpoint
    })
  }

  apiSuccess(endpoint: string, message: string, context?: LogContext): void {
    this.info(`API Success: ${endpoint} - ${message}`, {
      ...context,
      action: 'api_success',
      resource: endpoint
    })
  }

  authError(action: string, error: Error, context?: LogContext): void {
    this.error(`Auth Error: ${action}`, error, {
      ...context,
      action: 'auth_error',
      resource: 'authentication'
    })
  }

  authSuccess(action: string, userId: string, context?: LogContext): void {
    this.info(`Auth Success: ${action}`, {
      ...context,
      userId,
      action: 'auth_success',
      resource: 'authentication'
    })
  }
}

// シングルトンインスタンス
export const logger = new Logger()

// 便利なエクスポート
export const { error, warn, info, debug, apiError, apiSuccess, authError, authSuccess } = logger
