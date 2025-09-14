'use client'

import React, { Suspense, lazy, ComponentType, ReactNode } from 'react'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

interface LazyComponentProps {
  children: ReactNode
  fallback?: ReactNode
  threshold?: number
  rootMargin?: string
  className?: string
}

/**
 * 遅延読み込みコンポーネント
 * Intersection Observerを使用してビューポートに入った時に読み込み
 */
export function LazyComponent({
  children,
  fallback = <LoadingSpinner size="lg" text="読み込み中..." />,
  threshold = 0.1,
  rootMargin = '50px',
  className = ''
}: LazyComponentProps) {
  const [isVisible, setIsVisible] = React.useState(false)
  const [hasLoaded, setHasLoaded] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasLoaded) {
          setIsVisible(true)
          setHasLoaded(true)
          observer.disconnect()
        }
      },
      { threshold, rootMargin }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [threshold, rootMargin, hasLoaded])

  return (
    <div ref={ref} className={className}>
      {isVisible ? (
        <Suspense fallback={fallback}>
          {children}
        </Suspense>
      ) : (
        <div className="flex items-center justify-center min-h-[200px]">
          {fallback}
        </div>
      )}
    </div>
  )
}

/**
 * 動的インポート用の遅延コンポーネント作成ヘルパー
 */
export function createLazyComponent<T extends ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>,
  fallback?: ReactNode
) {
  const LazyComponent = lazy(importFunc)
  
  return function WrappedLazyComponent(props: React.ComponentProps<T>) {
    return (
      <Suspense fallback={fallback || <LoadingSpinner size="md" text="読み込み中..." />}>
        <LazyComponent {...props} />
      </Suspense>
    )
  }
}

/**
 * 条件付き遅延読み込みコンポーネント
 * 特定の条件が満たされた時のみ読み込み
 */
interface ConditionalLazyComponentProps extends LazyComponentProps {
  condition: boolean
  placeholder?: ReactNode
}

export function ConditionalLazyComponent({
  children,
  condition,
  placeholder = <div className="h-32 bg-gray-100 rounded-lg animate-pulse" />,
  ...props
}: ConditionalLazyComponentProps) {
  if (!condition) {
    return <>{placeholder}</>
  }

  return (
    <LazyComponent {...props}>
      {children}
    </LazyComponent>
  )
}

/**
 * 遅延読み込み用のフック
 */
export function useLazyLoad(
  threshold = 0.1,
  rootMargin = '50px'
) {
  const [isVisible, setIsVisible] = React.useState(false)
  const [hasLoaded, setHasLoaded] = React.useState(false)
  const ref = React.useRef<HTMLElement>(null)

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasLoaded) {
          setIsVisible(true)
          setHasLoaded(true)
          observer.disconnect()
        }
      },
      { threshold, rootMargin }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [threshold, rootMargin, hasLoaded])

  return {
    ref,
    isVisible,
    hasLoaded
  }
}

/**
 * 遅延読み込み用の高階コンポーネント
 */
export function withLazyLoad<P extends object>(
  WrappedComponent: ComponentType<P>,
  fallback?: ReactNode
) {
  return function LazyLoadedComponent(props: P) {
    return (
      <LazyComponent fallback={fallback}>
        <WrappedComponent {...props} />
      </LazyComponent>
    )
  }
}

/**
 * 遅延読み込み用のリストコンポーネント
 * 大量のアイテムを効率的に表示
 */
interface LazyListProps<T> {
  items: T[]
  renderItem: (item: T, index: number) => ReactNode
  itemHeight?: number
  containerHeight?: number
  threshold?: number
  fallback?: ReactNode
  className?: string
}

export function LazyList<T>({
  items,
  renderItem,
  itemHeight = 100,
  containerHeight = 400,
  threshold = 0.1,
  fallback = <LoadingSpinner size="sm" text="読み込み中..." />,
  className = ''
}: LazyListProps<T>) {
  const [visibleItems, setVisibleItems] = React.useState<T[]>([])
  const [isLoading, setIsLoading] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && visibleItems.length < items.length) {
          setIsLoading(true)
          
          // バッチでアイテムを読み込み
          const nextBatch = items.slice(
            visibleItems.length,
            Math.min(visibleItems.length + 10, items.length)
          )
          
          setTimeout(() => {
            setVisibleItems(prev => [...prev, ...nextBatch])
            setIsLoading(false)
          }, 100)
        }
      },
      { threshold }
    )

    if (containerRef.current) {
      observer.observe(containerRef.current)
    }

    return () => observer.disconnect()
  }, [items, visibleItems.length, threshold])

  return (
    <div className={className} style={{ height: containerHeight, overflowY: 'auto' }}>
      {visibleItems.map((item, index) => (
        <div key={index} style={{ height: itemHeight }}>
          {renderItem(item, index)}
        </div>
      ))}
      
      {isLoading && (
        <div className="flex items-center justify-center p-4">
          {fallback}
        </div>
      )}
      
      {visibleItems.length < items.length && (
        <div ref={containerRef} className="h-10" />
      )}
    </div>
  )
}

/**
 * 遅延読み込み用のモーダルコンポーネント
 */
interface LazyModalProps {
  isOpen: boolean
  onClose: () => void
  children: ReactNode
  title?: string
  fallback?: ReactNode
  className?: string
}

export function LazyModal({
  isOpen,
  onClose,
  children,
  title,
  fallback = <LoadingSpinner size="lg" text="読み込み中..." />,
  className = ''
}: LazyModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className={`bg-white rounded-lg shadow-xl max-w-md w-full mx-4 ${className}`}>
        {title && (
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          </div>
        )}
        
        <div className="p-6">
          <LazyComponent fallback={fallback}>
            {children}
          </LazyComponent>
        </div>
        
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition-colors duration-200"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  )
}
