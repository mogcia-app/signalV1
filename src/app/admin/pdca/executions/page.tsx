'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../../components/AdminLayout'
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

interface Execution {
  id: string
  pdcaCycleId: string
  salesPersonId: string
  activities: {
    leadFollowUps: number
    meetings: number
    proposals: number
    research: number
    calls: number
    emails: number
  }
  progress: number
  notes: string
  weeklyPlan: {
    monday: string[]
    tuesday: string[]
    wednesday: string[]
    thursday: string[]
    friday: string[]
    saturday: string[]
    sunday: string[]
  }
  status: 'in_progress' | 'completed'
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
  planning: 'bg-blue-100 text-red-800',
  executing: 'bg-green-100 text-green-800',
  checking: 'bg-yellow-100 text-yellow-800',
  acting: 'bg-purple-100 text-purple-800',
  completed: 'bg-gray-100 text-gray-800'
}

export default function ExecutionManagementPage() {
  const { user, loading } = useAuth()
  const [cycles, setCycles] = useState<PDCACycle[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [executions, setExecutions] = useState<Execution[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedCycle, setSelectedCycle] = useState<PDCACycle | null>(null)
  const [isExecutionModalOpen, setIsExecutionModalOpen] = useState(false)
  const [editingExecution, setEditingExecution] = useState<Execution | null>(null)

  // データ取得
  useEffect(() => {
    if (!loading && user) {
      fetchPDCACycles()
      fetchPlans()
      fetchExecutions()
    }
  }, [loading, user])

  const fetchPDCACycles = async () => {
    try {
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
      }
    } catch (error) {
      console.error('PDCAサイクル取得エラー:', error)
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

  const fetchExecutions = async () => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca/executions', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setExecutions(data.executions || [])
      }
    } catch (error) {
      console.error('実行状況取得エラー:', error)
    }
  }

  const handleCycleSelect = (cycle: PDCACycle) => {
    setSelectedCycle(cycle)
  }

  const handleCreateExecution = async (executionData: any) => {
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca/executions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          ...executionData,
          salesPersonId: user.uid
        })
      })

      if (response.ok) {
        setSuccess('実行状況が正常に記録されました')
        setIsExecutionModalOpen(false)
        fetchExecutions()
      } else {
        const errorData = await response.json()
        setError(errorData.error || '実行状況の記録に失敗しました')
      }
    } catch (error) {
      console.error('実行状況作成エラー:', error)
      setError('実行状況の記録に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateExecution = async (executionId: string, updateData: any) => {
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch(`/api/admin/pdca/executions/${executionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(updateData)
      })

      if (response.ok) {
        setSuccess('実行状況が正常に更新されました')
        setEditingExecution(null)
        fetchExecutions()
      } else {
        const errorData = await response.json()
        setError(errorData.error || '実行状況の更新に失敗しました')
      }
    } catch (error) {
      console.error('実行状況更新エラー:', error)
      setError('実行状況の更新に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const getPlanForCycle = (cycleId: string) => {
    return plans.find(plan => plan.pdcaCycleId === cycleId)
  }

  const getExecutionForCycle = (cycleId: string) => {
    return executions.find(execution => execution.pdcaCycleId === cycleId)
  }

  if (loading) {
    return (
      <AdminLayout title="実行管理">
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
      <AdminLayout title="実行管理">
        <div className="text-center py-12">
          <p className="text-gray-600">認証が必要です</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="実行管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">実行管理</h1>
            <p className="mt-1 text-sm text-gray-600">
              PDCAサイクルの実行状況を管理し、進捗を追跡します
            </p>
          </div>
          {selectedCycle && (
            <button
              onClick={() => setIsExecutionModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              実行状況記録
            </button>
          )}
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

      {/* サイクル選択 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">PDCAサイクル選択</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cycles
            .filter(cycle => cycle.status === 'executing' || cycle.status === 'planning')
            .map((cycle) => {
              const plan = getPlanForCycle(cycle.id)
              const execution = getExecutionForCycle(cycle.id)
              const isSelected = selectedCycle?.id === cycle.id
              
              return (
                <div
                  key={cycle.id}
                  onClick={() => handleCycleSelect(cycle)}
                  className={`border rounded-lg p-4 cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? 'border-red-500 bg-red-50'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <h4 className="font-medium text-gray-900">{cycle.name}</h4>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusColors[cycle.status]}`}>
                      {statusLabels[cycle.status]}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{cycle.description}</p>
                  <div className="text-xs text-gray-500">
                    <p>期間: {new Date(cycle.startDate).toLocaleDateString('ja-JP')} - {new Date(cycle.endDate).toLocaleDateString('ja-JP')}</p>
                    {plan && (
                      <p className="mt-1">目標: ¥{plan.targets.revenue.toLocaleString()}</p>
                    )}
                    {execution && (
                      <p className="mt-1">進捗: {execution.progress}%</p>
                    )}
                  </div>
                </div>
              )
            })}
        </div>
      </div>

      {/* 選択されたサイクルの実行状況 */}
      {selectedCycle && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                実行状況: {selectedCycle.name}
              </h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => setIsExecutionModalOpen(true)}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors duration-200"
                >
                  記録・更新
                </button>
              </div>
            </div>

            <ExecutionStatus
              cycle={selectedCycle}
              plan={getPlanForCycle(selectedCycle.id)}
              execution={getExecutionForCycle(selectedCycle.id)}
              onEdit={(execution) => setEditingExecution(execution)}
            />
          </div>
        </div>
      )}

      {/* 実行状況記録・更新モーダル */}
      {isExecutionModalOpen && (
        <ExecutionModal
          cycle={selectedCycle!}
          execution={getExecutionForCycle(selectedCycle!.id)}
          onClose={() => setIsExecutionModalOpen(false)}
          onSubmit={handleCreateExecution}
          isLoading={isLoading}
        />
      )}

      {/* 実行状況編集モーダル */}
      {editingExecution && (
        <ExecutionModal
          cycle={selectedCycle!}
          execution={editingExecution}
          onClose={() => setEditingExecution(null)}
          onSubmit={(data) => handleUpdateExecution(editingExecution.id, data)}
          isLoading={isLoading}
          isEdit={true}
        />
      )}
    </AdminLayout>
  )
}

// 実行状況表示コンポーネント
interface ExecutionStatusProps {
  cycle: PDCACycle
  plan: Plan | undefined
  execution: Execution | undefined
  onEdit: (execution: Execution) => void
}

function ExecutionStatus({ cycle, plan, execution, onEdit }: ExecutionStatusProps) {
  if (!execution) {
    return (
      <div className="text-center py-8">
        <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </div>
        <h4 className="text-lg font-medium text-gray-900 mb-2">実行状況が記録されていません</h4>
        <p className="text-gray-600 mb-4">実行状況を記録して、進捗を管理しましょう</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 進捗バー */}
      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-gray-700">進捗</span>
          <span className="text-sm font-medium text-gray-900">{execution.progress}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div
            className="bg-red-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${execution.progress}%` }}
          ></div>
        </div>
      </div>

      {/* 活動実績 */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3">活動実績</h4>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-2xl font-bold text-red-600">{execution.activities.leadFollowUps}</div>
            <div className="text-sm text-gray-600">リードフォローアップ</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-2xl font-bold text-green-600">{execution.activities.meetings}</div>
            <div className="text-sm text-gray-600">商談・ミーティング</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-2xl font-bold text-purple-600">{execution.activities.proposals}</div>
            <div className="text-sm text-gray-600">提案書作成</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-2xl font-bold text-orange-600">{execution.activities.research}</div>
            <div className="text-sm text-gray-600">リサーチ・調査</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-2xl font-bold text-indigo-600">{execution.activities.calls}</div>
            <div className="text-sm text-gray-600">電話</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-2xl font-bold text-pink-600">{execution.activities.emails}</div>
            <div className="text-sm text-gray-600">メール</div>
          </div>
        </div>
      </div>

      {/* 週次計画 */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3">週次計画</h4>
        <div className="grid grid-cols-7 gap-2">
          {Object.entries(execution.weeklyPlan).map(([day, tasks]) => (
            <div key={day} className="bg-gray-50 rounded-lg p-2">
              <div className="text-xs font-medium text-gray-700 mb-1 capitalize">
                {day === 'monday' ? '月' : day === 'tuesday' ? '火' : day === 'wednesday' ? '水' : day === 'thursday' ? '木' : day === 'friday' ? '金' : day === 'saturday' ? '土' : '日'}
              </div>
              <div className="space-y-1">
                {tasks.map((task, index) => (
                  <div key={index} className="text-xs text-gray-600 bg-white rounded px-1 py-0.5">
                    {task}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 実行ノート */}
      {execution.notes && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">実行ノート</h4>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-700">{execution.notes}</p>
          </div>
        </div>
      )}
    </div>
  )
}

// 実行状況記録・更新モーダル
interface ExecutionModalProps {
  cycle: PDCACycle
  execution?: Execution
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
  isEdit?: boolean
}

function ExecutionModal({ cycle, execution, onClose, onSubmit, isLoading, isEdit = false }: ExecutionModalProps) {
  const [formData, setFormData] = useState({
    activities: {
      leadFollowUps: execution?.activities.leadFollowUps || 0,
      meetings: execution?.activities.meetings || 0,
      proposals: execution?.activities.proposals || 0,
      research: execution?.activities.research || 0,
      calls: execution?.activities.calls || 0,
      emails: execution?.activities.emails || 0
    },
    progress: execution?.progress || 0,
    notes: execution?.notes || '',
    weeklyPlan: execution?.weeklyPlan || {
      monday: [''],
      tuesday: [''],
      wednesday: [''],
      thursday: [''],
      friday: [''],
      saturday: [''],
      sunday: ['']
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      pdcaCycleId: cycle.id,
      ...formData
    })
  }

  const handleWeeklyPlanChange = (day: string, index: number, value: string) => {
    const newWeeklyPlan = { ...formData.weeklyPlan }
    newWeeklyPlan[day as keyof typeof newWeeklyPlan][index] = value
    setFormData({ ...formData, weeklyPlan: newWeeklyPlan })
  }

  const addWeeklyPlanTask = (day: string) => {
    const newWeeklyPlan = { ...formData.weeklyPlan }
    newWeeklyPlan[day as keyof typeof newWeeklyPlan].push('')
    setFormData({ ...formData, weeklyPlan: newWeeklyPlan })
  }

  const removeWeeklyPlanTask = (day: string, index: number) => {
    const newWeeklyPlan = { ...formData.weeklyPlan }
    newWeeklyPlan[day as keyof typeof newWeeklyPlan].splice(index, 1)
    setFormData({ ...formData, weeklyPlan: newWeeklyPlan })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-medium text-gray-900">
            {isEdit ? '実行状況更新' : '実行状況記録'}: {cycle.name}
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* 活動実績 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">活動実績</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">リードフォローアップ</label>
                <input
                  type="number"
                  value={formData.activities.leadFollowUps}
                  onChange={(e) => setFormData({
                    ...formData,
                    activities: { ...formData.activities, leadFollowUps: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">商談・ミーティング</label>
                <input
                  type="number"
                  value={formData.activities.meetings}
                  onChange={(e) => setFormData({
                    ...formData,
                    activities: { ...formData.activities, meetings: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">提案書作成</label>
                <input
                  type="number"
                  value={formData.activities.proposals}
                  onChange={(e) => setFormData({
                    ...formData,
                    activities: { ...formData.activities, proposals: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">リサーチ・調査</label>
                <input
                  type="number"
                  value={formData.activities.research}
                  onChange={(e) => setFormData({
                    ...formData,
                    activities: { ...formData.activities, research: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">電話</label>
                <input
                  type="number"
                  value={formData.activities.calls}
                  onChange={(e) => setFormData({
                    ...formData,
                    activities: { ...formData.activities, calls: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">メール</label>
                <input
                  type="number"
                  value={formData.activities.emails}
                  onChange={(e) => setFormData({
                    ...formData,
                    activities: { ...formData.activities, emails: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
            </div>
          </div>

          {/* 進捗 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">進捗率 (%)</label>
            <input
              type="number"
              value={formData.progress}
              onChange={(e) => setFormData({ ...formData, progress: Number(e.target.value) })}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              min="0"
              max="100"
            />
          </div>

          {/* 週次計画 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">週次計画</h4>
            <div className="grid grid-cols-7 gap-2">
              {Object.entries(formData.weeklyPlan).map(([day, tasks]) => (
                <div key={day} className="space-y-2">
                  <div className="text-xs font-medium text-gray-700 text-center capitalize">
                    {day === 'monday' ? '月' : day === 'tuesday' ? '火' : day === 'wednesday' ? '水' : day === 'thursday' ? '木' : day === 'friday' ? '金' : day === 'saturday' ? '土' : '日'}
                  </div>
                  <div className="space-y-1">
                    {tasks.map((task, index) => (
                      <div key={index} className="flex items-center space-x-1">
                        <input
                          type="text"
                          value={task}
                          onChange={(e) => handleWeeklyPlanChange(day, index, e.target.value)}
                          className="flex-1 text-xs p-1 border border-gray-300 rounded focus:ring-1 focus:ring-red-500 focus:border-transparent"
                          placeholder="タスク"
                        />
                        <button
                          type="button"
                          onClick={() => removeWeeklyPlanTask(day, index)}
                          className="text-red-500 hover:text-red-700 text-xs"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => addWeeklyPlanTask(day)}
                      className="w-full text-xs text-red-600 hover:text-red-800 p-1 border border-dashed border-blue-300 rounded hover:border-blue-400"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 実行ノート */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">実行ノート</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="実行中の気づきや課題、次回のアクションなど"
              rows={4}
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
              {isLoading ? '保存中...' : (isEdit ? '更新' : '記録')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
