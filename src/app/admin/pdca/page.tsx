'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAuth } from '@/contexts/AuthContext'

interface PDCACycle {
  id: string
  name: string
  description: string
  period: 'monthly' | 'quarterly' | 'yearly'
  startDate: string
  endDate: string
  salesPersonId: string
  status: 'planning' | 'executing' | 'checking' | 'acting' | 'completed'
  createdAt: string
  updatedAt: string
}

interface Plan {
  id: string
  pdcaCycleId: string
  salesPersonId: string
  targets: {
    revenue: number
    leads: number
    deals: number
    conversionRate: number
  }
  strategies: string[]
  actionItems: string[]
  notes: string
  status: 'draft' | 'approved' | 'active'
  createdAt: string
  updatedAt: string
}

const periodLabels = {
  monthly: '月次',
  quarterly: '四半期',
  yearly: '年次'
}

const statusLabels = {
  planning: '計画中',
  executing: '実行中',
  checking: '評価中',
  acting: '改善中',
  completed: '完了'
}

const statusColors = {
  planning: 'bg-blue-100 text-blue-800',
  executing: 'bg-green-100 text-green-800',
  checking: 'bg-yellow-100 text-yellow-800',
  acting: 'bg-purple-100 text-purple-800',
  completed: 'bg-gray-100 text-gray-800'
}

export default function PDCAManagementPage() {
  const { user, loading } = useAuth()
  const [cycles, setCycles] = useState<PDCACycle[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [selectedCycle, setSelectedCycle] = useState<PDCACycle | null>(null)

  // データ取得
  useEffect(() => {
    if (!loading && user) {
      fetchPDCACycles()
      fetchPlans()
    }
  }, [loading, user])

  const fetchPDCACycles = async () => {
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setCycles(data.cycles || [])
      } else {
        setError('PDCAサイクルの取得に失敗しました')
      }
    } catch (error) {
      console.error('PDCAサイクル取得エラー:', error)
      setError('PDCAサイクルの取得に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPlans = async () => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca/plans', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setPlans(data.plans || [])
      }
    } catch (error) {
      console.error('計画取得エラー:', error)
    }
  }

  const handleCreateCycle = async (cycleData: any) => {
    try {
      setIsLoading(true)
      console.log('送信データ:', cycleData) // デバッグログ
      
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(cycleData)
      })
      
      console.log('API応答:', response.status, response.statusText) // デバッグログ

      if (response.ok) {
        setSuccess('PDCAサイクルが正常に作成されました')
        setIsCreateModalOpen(false)
        fetchPDCACycles()
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'PDCAサイクルの作成に失敗しました')
      }
    } catch (error) {
      console.error('PDCAサイクル作成エラー:', error)
      setError('PDCAサイクルの作成に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCycleClick = (cycle: PDCACycle) => {
    setSelectedCycle(cycle)
  }

  const getPlanForCycle = (cycleId: string) => {
    return plans.find(plan => plan.pdcaCycleId === cycleId)
  }

  if (loading) {
    return (
      <AdminLayout title="PDCAサイクル管理">
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
            <p className="text-gray-600">読み込み中...</p>
          </div>
        </div>
      </AdminLayout>
    )
  }

  if (!user) {
    return (
      <AdminLayout title="PDCAサイクル管理">
        <div className="text-center py-12">
          <p className="text-gray-600">認証が必要です</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="PDCAサイクル管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">PDCAサイクル管理</h1>
            <p className="mt-1 text-sm text-gray-600">
              営業活動の継続的改善をPDCAサイクルで管理します
            </p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
          >
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新規サイクル作成
          </button>
        </div>

        {/* エラー・成功メッセージ */}
        {error && (
          <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}
        {success && (
          <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800">{success}</p>
          </div>
        )}
      </div>

      {/* PDCAサイクル一覧 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cycles.map((cycle) => {
          const plan = getPlanForCycle(cycle.id)
          return (
            <div
              key={cycle.id}
              onClick={() => handleCycleClick(cycle)}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200 cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">{cycle.name}</h3>
                  <p className="text-sm text-gray-600 mb-3">{cycle.description}</p>
                  <div className="flex items-center space-x-2 mb-3">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      {periodLabels[cycle.period]}
                    </span>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusColors[cycle.status]}`}>
                      {statusLabels[cycle.status]}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">
                    <p>期間: {new Date(cycle.startDate).toLocaleDateString('ja-JP')} - {new Date(cycle.endDate).toLocaleDateString('ja-JP')}</p>
                    <p>作成日: {new Date(cycle.createdAt).toLocaleDateString('ja-JP')}</p>
                  </div>
                </div>
              </div>

              {/* 計画状況 */}
              <div className="border-t border-gray-200 pt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">計画状況</h4>
                {plan ? (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">売上目標:</span>
                      <span className="font-medium">¥{plan.targets.revenue.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">リード目標:</span>
                      <span className="font-medium">{plan.targets.leads}件</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">成約目標:</span>
                      <span className="font-medium">{plan.targets.deals}件</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">成約率目標:</span>
                      <span className="font-medium">{plan.targets.conversionRate}%</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-gray-500 italic">
                    計画未作成
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* サイクルがない場合 */}
      {cycles.length === 0 && !isLoading && (
        <div className="text-center py-12">
          <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">PDCAサイクルがありません</h3>
          <p className="text-gray-600 mb-4">最初のPDCAサイクルを作成して、営業活動の継続的改善を始めましょう</p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
          >
            新規サイクル作成
          </button>
        </div>
      )}

      {/* 新規サイクル作成モーダル */}
      {isCreateModalOpen && (
        <CreateCycleModal
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreateCycle}
          isLoading={isLoading}
        />
      )}

      {/* サイクル詳細モーダル */}
      {selectedCycle && (
        <CycleDetailModal
          cycle={selectedCycle}
          plan={getPlanForCycle(selectedCycle.id)}
          onClose={() => setSelectedCycle(null)}
          onRefresh={fetchPDCACycles}
        />
      )}
    </AdminLayout>
  )
}

// 新規サイクル作成モーダル
interface CreateCycleModalProps {
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
}

function CreateCycleModal({ onClose, onSubmit, isLoading }: CreateCycleModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    period: 'monthly' as const,
    startDate: '',
    endDate: '',
    salesPersonId: ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">新規PDCAサイクル作成</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              サイクル名
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="例: 2025年1月営業改善サイクル"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              説明
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="サイクルの目的や概要"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              期間
            </label>
            <select
              value={formData.period}
              onChange={(e) => setFormData({ ...formData, period: e.target.value as any })}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
            >
              <option value="monthly">月次</option>
              <option value="quarterly">四半期</option>
              <option value="yearly">年次</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                開始日
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                終了日
              </label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              営業担当者ID
            </label>
            <input
              type="text"
              value={formData.salesPersonId}
              onChange={(e) => setFormData({ ...formData, salesPersonId: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="営業担当者のIDを入力"
              required
            />
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors duration-200"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200 disabled:opacity-50"
            >
              {isLoading ? '作成中...' : '作成'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// サイクル詳細モーダル
interface CycleDetailModalProps {
  cycle: PDCACycle
  plan: Plan | undefined
  onClose: () => void
  onRefresh: () => void
}

function CycleDetailModal({ cycle, plan, onClose, onRefresh }: CycleDetailModalProps) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-medium text-gray-900">{cycle.name}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* サイクル情報 */}
          <div className="space-y-4">
            <h4 className="text-lg font-medium text-gray-900">サイクル情報</h4>
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-700">説明:</span>
                <p className="text-sm text-gray-600 mt-1">{cycle.description || '説明なし'}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-700">期間:</span>
                <p className="text-sm text-gray-600 mt-1">
                  {new Date(cycle.startDate).toLocaleDateString('ja-JP')} - {new Date(cycle.endDate).toLocaleDateString('ja-JP')}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-700">ステータス:</span>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ml-2 ${statusColors[cycle.status]}`}>
                  {statusLabels[cycle.status]}
                </span>
              </div>
            </div>
          </div>

          {/* 計画情報 */}
          <div className="space-y-4">
            <h4 className="text-lg font-medium text-gray-900">計画情報</h4>
            {plan ? (
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-700">売上目標:</span>
                  <p className="text-sm text-gray-600 mt-1">¥{plan.targets.revenue.toLocaleString()}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">リード目標:</span>
                  <p className="text-sm text-gray-600 mt-1">{plan.targets.leads}件</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">成約目標:</span>
                  <p className="text-sm text-gray-600 mt-1">{plan.targets.deals}件</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-700">成約率目標:</span>
                  <p className="text-sm text-gray-600 mt-1">{plan.targets.conversionRate}%</p>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-sm text-gray-500">計画が作成されていません</p>
                <button className="mt-2 px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors duration-200">
                  計画を作成
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 transition-colors duration-200"
          >
            閉じる
          </button>
        </div>
      </div>
    </div>
  )
}
