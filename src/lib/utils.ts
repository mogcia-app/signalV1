import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

// Tailwind CSS クラスの結合と競合解決
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// 日付フォーマット
export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    ...options
  })
}

// 時間フォーマット
export function formatTime(time: string): string {
  return time || '時間未設定'
}

// 優先度の日本語表示
export function getPriorityLabel(priority: string): string {
  const labels = {
    low: '低',
    medium: '中',
    high: '高'
  }
  return labels[priority as keyof typeof labels] || priority
}

// ステータスの日本語表示
export function getStatusLabel(status: string): string {
  const labels = {
    pending: '未完了',
    'in-progress': '進行中',
    completed: '完了'
  }
  return labels[status as keyof typeof labels] || status
}

// 文字数制限
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

// デバウンス関数
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}
