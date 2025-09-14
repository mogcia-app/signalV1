import { useState, useCallback, useRef, useEffect } from 'react'

interface FetchState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

interface UseOptimizedFetchOptions {
  immediate?: boolean
  retryCount?: number
  retryDelay?: number
}

/**
 * メモ化されたAPI呼び出しフック
 * 重複するAPI呼び出しを防ぎ、キャッシュ機能を提供
 */
export function useOptimizedFetch<T>(
  url: string,
  options: UseOptimizedFetchOptions = {}
) {
  const { immediate = true, retryCount = 3, retryDelay = 1000 } = options
  
  const [state, setState] = useState<FetchState<T>>({
    data: null,
    loading: false,
    error: null
  })
  
  const cacheRef = useRef<Map<string, { data: T; timestamp: number }>>(new Map())
  const abortControllerRef = useRef<AbortController | null>(null)
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const fetchData = useCallback(async (
    customUrl?: string,
    customOptions?: RequestInit,
    useCache: boolean = true
  ) => {
    const targetUrl = customUrl || url
    const cacheKey = `${targetUrl}-${JSON.stringify(customOptions || {})}`
    
    // キャッシュチェック（5分間有効）
    if (useCache && cacheRef.current.has(cacheKey)) {
      const cached = cacheRef.current.get(cacheKey)!
      const isExpired = Date.now() - cached.timestamp > 5 * 60 * 1000
      
      if (!isExpired) {
        setState(prev => ({ ...prev, data: cached.data, loading: false, error: null }))
        return cached.data
      }
    }

    // 既存のリクエストをキャンセル
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
    }

    // 新しいAbortControllerを作成
    abortControllerRef.current = new AbortController()

    setState(prev => ({ ...prev, loading: true, error: null }))

    try {
      const response = await fetch(targetUrl, {
        ...customOptions,
        signal: abortControllerRef.current.signal
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      
      // キャッシュに保存
      cacheRef.current.set(cacheKey, {
        data: data.data || data,
        timestamp: Date.now()
      })

      setState({
        data: data.data || data,
        loading: false,
        error: null
      })

      return data.data || data

    } catch (error: any) {
      if (error.name === 'AbortError') {
        return null // キャンセルされた場合は何もしない
      }

      const errorMessage = error.message || 'データの取得に失敗しました'
      setState(prev => ({ ...prev, loading: false, error: errorMessage }))
      
      throw error
    }
  }, [url])

  const retry = useCallback(async () => {
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current)
    }

    for (let i = 0; i < retryCount; i++) {
      try {
        await fetchData()
        return
      } catch (error) {
        if (i < retryCount - 1) {
          await new Promise(resolve => {
            retryTimeoutRef.current = setTimeout(resolve, retryDelay * (i + 1))
          })
        }
      }
    }
  }, [fetchData, retryCount, retryDelay])

  const clearCache = useCallback(() => {
    cacheRef.current.clear()
  }, [])

  const invalidateCache = useCallback((pattern?: string) => {
    if (pattern) {
      const regex = new RegExp(pattern)
      for (const [key] of cacheRef.current) {
        if (regex.test(key)) {
          cacheRef.current.delete(key)
        }
      }
    } else {
      cacheRef.current.clear()
    }
  }, [])

  // クリーンアップ
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current)
      }
    }
  }, [])

  // 初回実行
  useEffect(() => {
    if (immediate) {
      fetchData()
    }
  }, [immediate, fetchData])

  return {
    ...state,
    fetchData,
    retry,
    clearCache,
    invalidateCache
  }
}
