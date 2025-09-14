import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { DashboardData, ApiResponse } from '../types/dashboard'

export function useDashboardData() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()

  const fetchData = useCallback(async () => {
    if (!user) {
      setError('ユーザーが認証されていません')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError(null)

      const token = await user.getIdToken()
      if (!token) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      console.log('🔄 [useDashboardData] データ取得開始')

      const response = await fetch('/api/admin/dashboard/bff', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error(`API エラー: ${response.status} ${response.statusText}`)
      }

      const result: ApiResponse<DashboardData> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'データの取得に失敗しました')
      }

      setData(result.data)
      console.log('✅ [useDashboardData] データ取得成功', result.data)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '不明なエラーが発生しました'
      console.error('❌ [useDashboardData] データ取得エラー:', errorMessage)
      setError(errorMessage)
    } finally {
      setLoading(false)
    }
  }, [user])

  // 初回データ取得
  useEffect(() => {
    fetchData()
  }, [fetchData])

  // 定期的なデータ更新（30秒間隔）
  useEffect(() => {
    const interval = setInterval(() => {
      if (!loading) {
        fetchData()
      }
    }, 30000)

    return () => clearInterval(interval)
  }, [fetchData, loading])

  const refetch = useCallback(() => {
    fetchData()
  }, [fetchData])

  return {
    data,
    loading,
    error,
    refetch,
  }
}
