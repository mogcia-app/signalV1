'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import AdminLayout from '../components/AdminLayout'

interface AnalyticsData {
  kpis: {
    totalLeads: number
    newLeads: number
    qualifiedLeads: number
    closedLeads: number
    lostLeads: number
    conversionRate: number
    totalValue: number
    averageClosingTime: number
  }
  statusAnalysis: Record<string, number>
  sourceAnalysis: Record<string, number>
  userAnalysis: Record<string, { leads: number; value: number; closed: number }>
  monthlyRevenue: { month: string; revenue: number }[]
  period: { start: string; end: string }
}

export default function SalesAnalyticsPage() {
  const { user } = useAuth()
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month')

  useEffect(() => {
    fetchAnalytics()
  }, [period])

  const fetchAnalytics = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch(`/api/admin/sales/analytics?period=${period}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setAnalyticsData(data)
      } else {
        setError('データの取得に失敗しました')
      }
    } catch (error) {
      console.error('営業分析データ取得エラー:', error)
      setError('データの取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number) => {
    return `¥${value.toLocaleString()}`
  }

  const formatPercentage = (value: number) => {
    return `${value}%`
  }

  if (loading) {
    return (
      <AdminLayout title="営業分析">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </AdminLayout>
    )
  }

  if (error) {
    return (
      <AdminLayout title="営業分析">
        <div className="text-center py-12">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchAnalytics}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            再試行
          </button>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="営業分析">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">営業分析</h1>
            <p className="mt-1 text-sm text-gray-600">
              営業活動の成果とパフォーマンスを分析します
            </p>
          </div>
          
          {/* 期間選択 */}
          <div className="flex space-x-2">
            <button
              onClick={() => setPeriod('month')}
              className={`px-3 py-2 text-sm font-medium rounded-lg ${
                period === 'month'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              月間
            </button>
            <button
              onClick={() => setPeriod('quarter')}
              className={`px-3 py-2 text-sm font-medium rounded-lg ${
                period === 'quarter'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              四半期
            </button>
            <button
              onClick={() => setPeriod('year')}
              className={`px-3 py-2 text-sm font-medium rounded-lg ${
                period === 'year'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              年間
            </button>
          </div>
        </div>
      </div>

      {analyticsData && (
        <>
          {/* KPI カード */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">総案件価値</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {formatCurrency(analyticsData.kpis.totalValue)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">総リード数</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {analyticsData.kpis.totalLeads}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">成約率</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {formatPercentage(analyticsData.kpis.conversionRate)}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">平均成約期間</p>
                  <p className="text-2xl font-semibold text-gray-900">
                    {analyticsData.kpis.averageClosingTime}日
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ステータス別サマリー */}
          <div className="grid grid-cols-2 md:grid-cols-7 gap-4 mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">新規</p>
                <p className="text-2xl font-bold text-red-600">{analyticsData.kpis.newLeads}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">連絡済</p>
                <p className="text-2xl font-bold text-yellow-600">{analyticsData.statusAnalysis.contacted}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">適格</p>
                <p className="text-2xl font-bold text-indigo-600">{analyticsData.kpis.qualifiedLeads}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">提案</p>
                <p className="text-2xl font-bold text-purple-600">{analyticsData.statusAnalysis.proposal}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">交渉</p>
                <p className="text-2xl font-bold text-orange-600">{analyticsData.statusAnalysis.negotiation}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">成約</p>
                <p className="text-2xl font-bold text-green-600">{analyticsData.kpis.closedLeads}</p>
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-gray-600">失注</p>
                <p className="text-2xl font-bold text-red-600">{analyticsData.kpis.lostLeads}</p>
              </div>
            </div>
          </div>

          {/* グラフ・チャートエリア */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">月別売上推移</h3>
              <div className="h-64">
                {analyticsData.monthlyRevenue.length > 0 ? (
                  <div className="flex items-end justify-between h-full space-x-2">
                    {analyticsData.monthlyRevenue.map((item, index) => (
                      <div key={index} className="flex flex-col items-center">
                        <div 
                          className="bg-red-500 rounded-t w-8"
                          style={{ 
                            height: `${Math.max((item.revenue / Math.max(...analyticsData.monthlyRevenue.map(m => m.revenue))) * 200, 20)}px` 
                          }}
                        ></div>
                        <span className="text-xs text-gray-600 mt-2">{item.month}</span>
                        <span className="text-xs text-gray-500">{formatCurrency(item.revenue)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="h-full bg-gray-50 rounded-lg flex items-center justify-center">
                    <p className="text-gray-500">データがありません</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">リードソース別分析</h3>
              <div className="h-64">
                {Object.keys(analyticsData.sourceAnalysis).length > 0 ? (
                  <div className="space-y-3">
                    {Object.entries(analyticsData.sourceAnalysis)
                      .sort(([,a], [,b]) => b - a)
                      .slice(0, 5)
                      .map(([source, count]) => (
                        <div key={source} className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">{source}</span>
                          <div className="flex items-center space-x-2">
                            <div className="w-32 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-red-500 h-2 rounded-full"
                                style={{ 
                                  width: `${(count / Math.max(...Object.values(analyticsData.sourceAnalysis))) * 100}%` 
                                }}
                              ></div>
                            </div>
                            <span className="text-sm font-medium text-gray-900 w-8 text-right">{count}</span>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="h-full bg-gray-50 rounded-lg flex items-center justify-center">
                    <p className="text-gray-500">データがありません</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 担当者別パフォーマンス */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">営業担当者別パフォーマンス</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      担当者
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      リード数
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      案件価値
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      成約数
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      成約率
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {Object.entries(analyticsData.userAnalysis)
                    .sort(([,a], [,b]) => b.value - a.value)
                    .map(([user, stats]) => (
                      <tr key={user} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {user === '未割り当て' ? '未割り当て' : user}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {stats.leads}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {formatCurrency(stats.value)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {stats.closed}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {stats.leads > 0 ? formatPercentage(Math.round((stats.closed / stats.leads) * 100)) : '0%'}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AdminLayout>
  )
}
