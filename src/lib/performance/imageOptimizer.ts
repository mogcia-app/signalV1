/**
 * 画像最適化システム
 * 画像の遅延読み込み、最適化、キャッシュ管理
 */

import { useState, useEffect, useRef, useCallback } from 'react'

export interface ImageOptimizationOptions {
  quality?: number // 0-100
  format?: 'webp' | 'jpeg' | 'png' | 'avif'
  width?: number
  height?: number
  lazy?: boolean
  placeholder?: 'blur' | 'empty' | 'skeleton'
  blurDataURL?: string
  priority?: boolean
  sizes?: string
  className?: string
}

export interface OptimizedImageProps extends ImageOptimizationOptions {
  src: string
  alt: string
  fallback?: string
  onLoad?: () => void
  onError?: () => void
}

/**
 * 画像URLを最適化する
 */
export function optimizeImageUrl(
  src: string,
  options: ImageOptimizationOptions = {}
): string {
  const {
    quality = 80,
    format = 'webp',
    width,
    height
  } = options

  // Cloudinaryを使用した画像最適化
  if (src.includes('cloudinary.com')) {
    const baseUrl = src.split('/upload/')[0] + '/upload/'
    const imagePath = src.split('/upload/')[1]
    
    let transformations = []
    
    if (quality) transformations.push(`q_${quality}`)
    if (format) transformations.push(`f_${format}`)
    if (width) transformations.push(`w_${width}`)
    if (height) transformations.push(`h_${height}`)
    
    // 自動最適化
    transformations.push('c_auto', 'f_auto')
    
    return `${baseUrl}${transformations.join(',')}/${imagePath}`
  }

  // その他の画像サービス
  if (src.includes('unsplash.com') || src.includes('picsum.photos')) {
    const params = new URLSearchParams()
    if (width) params.set('w', width.toString())
    if (height) params.set('h', height.toString())
    if (quality) params.set('q', quality.toString())
    
    return `${src}?${params.toString()}`
  }

  return src
}

/**
 * 遅延読み込み用のIntersection Observer
 */
export function useIntersectionObserver(
  threshold = 0.1,
  rootMargin = '50px'
): [React.RefObject<HTMLElement>, boolean] {
  const [isIntersecting, setIsIntersecting] = useState(false)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsIntersecting(true)
          observer.disconnect()
        }
      },
      { threshold, rootMargin }
    )

    if (ref.current) {
      observer.observe(ref.current)
    }

    return () => observer.disconnect()
  }, [threshold, rootMargin])

  return [ref, isIntersecting]
}

/**
 * 最適化された画像コンポーネント
 */
export function OptimizedImage({
  src,
  alt,
  quality = 80,
  format = 'webp',
  width,
  height,
  lazy = true,
  placeholder = 'blur',
  blurDataURL,
  priority = false,
  sizes,
  className = '',
  fallback,
  onLoad,
  onError
}: OptimizedImageProps) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [ref, isIntersecting] = useIntersectionObserver()

  const optimizedSrc = useCallback(() => {
    return optimizeImageUrl(src, { quality, format, width, height })
  }, [src, quality, format, width, height])

  const handleLoad = useCallback(() => {
    setIsLoaded(true)
    onLoad?.()
  }, [onLoad])

  const handleError = useCallback(() => {
    setHasError(true)
    onError?.()
  }, [onError])

  // 遅延読み込みの制御
  const shouldLoad = priority || !lazy || isIntersecting

  // プレースホルダーの生成
  const generatePlaceholder = () => {
    if (placeholder === 'blur' && blurDataURL) {
      return blurDataURL
    }
    
    if (placeholder === 'skeleton') {
      return `data:image/svg+xml;base64,${btoa(`
        <svg width="${width || 400}" height="${height || 300}" xmlns="http://www.w3.org/2000/svg">
          <rect width="100%" height="100%" fill="#f3f4f6"/>
          <rect x="0" y="0" width="100%" height="100%" fill="url(#gradient)"/>
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" style="stop-color:#f3f4f6;stop-opacity:1" />
              <stop offset="50%" style="stop-color:#e5e7eb;stop-opacity:1" />
              <stop offset="100%" style="stop-color:#f3f4f6;stop-opacity:1" />
            </linearGradient>
          </defs>
        </svg>
      `)}`
    }
    
    return `data:image/svg+xml;base64,${btoa(`
      <svg width="${width || 400}" height="${height || 300}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#f3f4f6"/>
      </svg>
    `)}`
  }

  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`relative overflow-hidden ${className}`}
      style={{ width, height }}
    >
      {/* プレースホルダー */}
      {!isLoaded && !hasError && (
        <img
          src={generatePlaceholder()}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          style={{ filter: 'blur(5px)' }}
        />
      )}

      {/* メイン画像 */}
      {shouldLoad && !hasError && (
        <img
          src={optimizedSrc()}
          alt={alt}
          width={width}
          height={height}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          onLoad={handleLoad}
          onError={handleError}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            isLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* フォールバック画像 */}
      {hasError && fallback && (
        <img
          src={fallback}
          alt={alt}
          width={width}
          height={height}
          className="w-full h-full object-cover"
        />
      )}

      {/* エラー状態 */}
      {hasError && !fallback && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 text-gray-400">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      )}
    </div>
  )
}

/**
 * 画像のプリロード
 */
export function preloadImage(src: string, options: ImageOptimizationOptions = {}): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`))
    img.src = optimizeImageUrl(src, options)
  })
}

/**
 * 画像のバッチプリロード
 */
export function preloadImages(
  images: Array<{ src: string; options?: ImageOptimizationOptions }>
): Promise<void[]> {
  return Promise.all(
    images.map(({ src, options }) => preloadImage(src, options))
  )
}

/**
 * 画像のキャッシュ管理
 */
export class ImageCache {
  private cache = new Map<string, string>()
  private maxSize = 50 // 最大キャッシュ数

  set(key: string, value: string): void {
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value
      this.cache.delete(firstKey)
    }
    this.cache.set(key, value)
  }

  get(key: string): string | undefined {
    return this.cache.get(key)
  }

  has(key: string): boolean {
    return this.cache.has(key)
  }

  clear(): void {
    this.cache.clear()
  }

  size(): number {
    return this.cache.size
  }
}

// グローバル画像キャッシュ
export const imageCache = new ImageCache()

/**
 * 画像の遅延読み込みフック
 */
export function useLazyImage(
  src: string,
  options: ImageOptimizationOptions = {}
) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [ref, isIntersecting] = useIntersectionObserver()

  useEffect(() => {
    if (isIntersecting && !isLoaded && !hasError) {
      const optimizedSrc = optimizeImageUrl(src, options)
      
      // キャッシュチェック
      if (imageCache.has(optimizedSrc)) {
        setIsLoaded(true)
        return
      }

      // 画像の読み込み
      preloadImage(src, options)
        .then(() => {
          imageCache.set(optimizedSrc, optimizedSrc)
          setIsLoaded(true)
        })
        .catch(() => {
          setHasError(true)
        })
    }
  }, [isIntersecting, src, options, isLoaded, hasError])

  return {
    ref,
    isLoaded,
    hasError,
    optimizedSrc: isLoaded ? optimizeImageUrl(src, options) : null
  }
}
