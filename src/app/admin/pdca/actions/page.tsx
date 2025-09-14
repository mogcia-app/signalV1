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

interface Action {
  id: string
  pdcaCycleId: string
  salesPersonId: string
  title: string
  description: string
  category: 'general' | 'process' | 'strategy' | 'training' | 'tool'
  priority: 'low' | 'medium' | 'high' | 'critical'
  impact: 'low' | 'medium' | 'high'
  effort: 'low' | 'medium' | 'high'
  dueDate: string | null
  assignedTo: string
  actionItems: string[]
  expectedOutcome: string
  relatedCheckId: string | null
  status: 'proposed' | 'in_progress' | 'completed' | 'reflected_in_next_plan'
  progress: number
  actualOutcome: string
  completedAt: string | null
  nextPlanId?: string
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

const priorityLabels = {
  low: '低',
  medium: '中',
  high: '高',
  critical: '緊急'
}

const priorityColors = {
  low: 'bg-gray-100 text-gray-800',
  medium: 'bg-blue-100 text-red-800',
  high: 'bg-orange-100 text-orange-800',
  critical: 'bg-red-100 text-red-800'
}

const impactLabels = {
  low: '低',
  medium: '中',
  high: '高'
}

const effortLabels = {
  low: '低',
  medium: '中',
  high: '高'
}

const actionStatusLabels = {
  proposed: '提案済み',
  in_progress: '実行中',
  completed: '完了',
  reflected_in_next_plan: '次期計画反映済み'
}

const actionStatusColors = {
  proposed: 'bg-blue-100 text-red-800',
  in_progress: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
  reflected_in_next_plan: 'bg-purple-100 text-purple-800'
}

export default function ActionManagementPage() {
  const { user, loading } = useAuth()
  const [cycles, setCycles] = useState<PDCACycle[]>([])
  const [actions, setActions] = useState<Action[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedCycle, setSelectedCycle] = useState<PDCACycle | null>(null)
  const [isActionModalOpen, setIsActionModalOpen] = useState(false)
  const [editingAction, setEditingAction] = useState<Action | null>(null)
  const [isNextPlanModalOpen, setIsNextPlanModalOpen] = useState(false)

  // データ取得
  useEffect(() => {
    if (!loading && user) {
      fetchPDCACycles()
      fetchActions()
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

  const fetchActions = async () => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca/actions', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setActions(data.actions || [])
      }
    } catch (error) {
      console.error('改善提案取得エラー:', error)
    }
  }

  const handleCycleSelect = (cycle: PDCACycle) => {
    setSelectedCycle(cycle)
  }

  const handleCreateAction = async (actionData: any) => {
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca/actions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          ...actionData,
          salesPersonId: user.uid
        })
      })

      if (response.ok) {
        setSuccess('改善提案が正常に作成されました')
        setIsActionModalOpen(false)
        fetchActions()
      } else {
        const errorData = await response.json()
        setError(errorData.error || '改善提案の作成に失敗しました')
      }
    } catch (error) {
      console.error('改善提案作成エラー:', error)
      setError('改善提案の作成に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateAction = async (actionId: string, updateData: any) => {
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch(`/api/admin/pdca/actions/${actionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(updateData)
      })

      if (response.ok) {
        setSuccess('改善提案が正常に更新されました')
        setEditingAction(null)
        fetchActions()
      } else {
        const errorData = await response.json()
        setError(errorData.error || '改善提案の更新に失敗しました')
      }
    } catch (error) {
      console.error('改善提案更新エラー:', error)
      setError('改善提案の更新に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const getActionsForCycle = (cycleId: string) => {
    return actions.filter(action => action.pdcaCycleId === cycleId)
  }

  if (loading) {
    return (
      <AdminLayout title="改善管理">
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
      <AdminLayout title="改善管理">
        <div className="text-center py-12">
          <p className="text-gray-600">認証が必要です</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="改善管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">改善管理</h1>
            <p className="mt-1 text-sm text-gray-600">
              PDCAサイクルの改善提案を管理し、次期計画に反映します
            </p>
          </div>
          {selectedCycle && (
            <div className="flex space-x-2">
              <button
                onClick={() => setIsActionModalOpen(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
              >
                <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                改善提案作成
              </button>
              <button
                onClick={() => setIsNextPlanModalOpen(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors duration-200"
              >
                <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
                次期計画反映
              </button>
            </div>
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
            .filter(cycle => cycle.status === 'acting' || cycle.status === 'checking' || cycle.status === 'completed')
            .map((cycle) => {
              const cycleActions = getActionsForCycle(cycle.id)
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
                    <p className="mt-1">改善提案数: {cycleActions.length}</p>
                    <p className="mt-1">完了済み: {cycleActions.filter(a => a.status === 'completed').length}</p>
                  </div>
                </div>
              )
            })}
        </div>
      </div>

      {/* 選択されたサイクルの改善提案一覧 */}
      {selectedCycle && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                改善提案一覧: {selectedCycle.name}
              </h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => setIsActionModalOpen(true)}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors duration-200"
                >
                  改善提案作成
                </button>
              </div>
            </div>

            <ActionList
              actions={getActionsForCycle(selectedCycle.id)}
              onEdit={(action) => setEditingAction(action)}
            />
          </div>
        </div>
      )}

      {/* 改善提案作成・更新モーダル */}
      {isActionModalOpen && (
        <ActionModal
          cycle={selectedCycle!}
          action={editingAction}
          onClose={() => setIsActionModalOpen(false)}
          onSubmit={handleCreateAction}
          isLoading={isLoading}
        />
      )}

      {/* 改善提案編集モーダル */}
      {editingAction && (
        <ActionModal
          cycle={selectedCycle!}
          action={editingAction}
          onClose={() => setEditingAction(null)}
          onSubmit={(data) => handleUpdateAction(editingAction.id, data)}
          isLoading={isLoading}
          isEdit={true}
        />
      )}

      {/* 次期計画反映モーダル */}
      {isNextPlanModalOpen && (
        <NextPlanModal
          cycle={selectedCycle!}
          actions={getActionsForCycle(selectedCycle!.id)}
          onClose={() => setIsNextPlanModalOpen(false)}
          onSuccess={() => {
            setIsNextPlanModalOpen(false)
            fetchActions()
          }}
        />
      )}
    </AdminLayout>
  )
}

// 改善提案一覧表示コンポーネント
interface ActionListProps {
  actions: Action[]
  onEdit: (action: Action) => void
}

function ActionList({ actions, onEdit }: ActionListProps) {
  if (actions.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h4 className="text-lg font-medium text-gray-900 mb-2">改善提案が作成されていません</h4>
        <p className="text-gray-600">改善提案を作成して、PDCAサイクルを継続的に改善しましょう</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {actions.map((action) => (
        <div key={action.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors duration-200">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h4 className="text-lg font-medium text-gray-900">{action.title}</h4>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${priorityColors[action.priority]}`}>
                  {priorityLabels[action.priority]}
                </span>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${actionStatusColors[action.status]}`}>
                  {actionStatusLabels[action.status]}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-2">{action.description}</p>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                <div className="text-xs">
                  <span className="text-gray-500">影響度:</span>
                  <span className="ml-1 font-medium">{impactLabels[action.impact]}</span>
                </div>
                <div className="text-xs">
                  <span className="text-gray-500">工数:</span>
                  <span className="ml-1 font-medium">{effortLabels[action.effort]}</span>
                </div>
                <div className="text-xs">
                  <span className="text-gray-500">進捗:</span>
                  <span className="ml-1 font-medium">{action.progress}%</span>
                </div>
                {action.dueDate && (
                  <div className="text-xs">
                    <span className="text-gray-500">期限:</span>
                    <span className="ml-1 font-medium">{new Date(action.dueDate).toLocaleDateString('ja-JP')}</span>
                  </div>
                )}
              </div>

              {/* アクションアイテム */}
              {action.actionItems.length > 0 && (
                <div className="mb-3">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">アクションアイテム:</h5>
                  <ul className="space-y-1">
                    {action.actionItems.map((item, index) => (
                      <li key={index} className="text-sm text-gray-600 bg-gray-50 rounded px-2 py-1">
                        • {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 期待される成果 */}
              {action.expectedOutcome && (
                <div className="mb-3">
                  <h5 className="text-sm font-medium text-gray-700 mb-1">期待される成果:</h5>
                  <p className="text-sm text-gray-600 bg-red-50 rounded px-2 py-1">{action.expectedOutcome}</p>
                </div>
              )}

              {/* 実際の成果 */}
              {action.actualOutcome && (
                <div className="mb-3">
                  <h5 className="text-sm font-medium text-gray-700 mb-1">実際の成果:</h5>
                  <p className="text-sm text-gray-600 bg-green-50 rounded px-2 py-1">{action.actualOutcome}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col space-y-2 ml-4">
              <button
                onClick={() => onEdit(action)}
                className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors duration-200"
              >
                編集
              </button>
            </div>
          </div>

          {/* 進捗バー */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-red-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${action.progress}%` }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  )
}

// 改善提案作成・更新モーダル
interface ActionModalProps {
  cycle: PDCACycle
  action?: Action
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
  isEdit?: boolean
}

function ActionModal({ cycle, action, onClose, onSubmit, isLoading, isEdit = false }: ActionModalProps) {
  const [formData, setFormData] = useState({
    title: action?.title || '',
    description: action?.description || '',
    category: action?.category || 'general',
    priority: action?.priority || 'medium',
    impact: action?.impact || 'medium',
    effort: action?.effort || 'medium',
    dueDate: action?.dueDate || '',
    assignedTo: action?.assignedTo || '',
    actionItems: action?.actionItems || [''],
    expectedOutcome: action?.expectedOutcome || '',
    status: action?.status || 'proposed',
    progress: action?.progress || 0,
    actualOutcome: action?.actualOutcome || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      pdcaCycleId: cycle.id,
      ...formData
    })
  }

  const addActionItem = () => {
    setFormData(prev => ({
      ...prev,
      actionItems: [...prev.actionItems, '']
    }))
  }

  const removeActionItem = (index: number) => {
    const newActionItems = formData.actionItems.filter((_, i) => i !== index)
    setFormData(prev => ({
      ...prev,
      actionItems: newActionItems
    }))
  }

  const updateActionItem = (index: number, value: string) => {
    const newActionItems = [...formData.actionItems]
    newActionItems[index] = value
    setFormData(prev => ({
      ...prev,
      actionItems: newActionItems
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-medium text-gray-900">
            {isEdit ? '改善提案更新' : '改善提案作成'}: {cycle.name}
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
          {/* 基本情報 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">タイトル *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="改善提案のタイトル"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">カテゴリ</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="general">一般</option>
                <option value="process">プロセス</option>
                <option value="strategy">戦略</option>
                <option value="training">研修</option>
                <option value="tool">ツール</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">説明 *</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="改善提案の詳細説明"
              rows={4}
              required
            />
          </div>

          {/* 優先度・影響度・工数 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">優先度</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="low">低</option>
                <option value="medium">中</option>
                <option value="high">高</option>
                <option value="critical">緊急</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">影響度</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, impact: e.target.value as any })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="low">低</option>
                <option value="medium">中</option>
                <option value="high">高</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">工数</label>
              <select
                value={formData.effort}
                onChange={(e) => setFormData({ ...formData, effort: e.target.value as any })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              >
                <option value="low">低</option>
                <option value="medium">中</option>
                <option value="high">高</option>
              </select>
            </div>
          </div>

          {/* 期限・担当者 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">期限</label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">担当者</label>
              <input
                type="text"
                value={formData.assignedTo}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="担当者名またはID"
              />
            </div>
          </div>

          {/* アクションアイテム */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">アクションアイテム</label>
              <button
                type="button"
                onClick={addActionItem}
                className="text-sm text-red-600 hover:text-red-800"
              >
                + 追加
              </button>
            </div>
            <div className="space-y-2">
              {formData.actionItems.map((item, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => updateActionItem(index, e.target.value)}
                    className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="具体的なアクションを入力"
                  />
                  {formData.actionItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeActionItem(index)}
                      className="px-2 py-1 text-red-600 hover:text-red-800 text-sm"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 期待される成果 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">期待される成果</label>
            <textarea
              value={formData.expectedOutcome}
              onChange={(e) => setFormData({ ...formData, expectedOutcome: e.target.value })}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="この改善により期待される成果や効果"
              rows={3}
            />
          </div>

          {/* 進捗・実際の成果（編集時のみ） */}
          {isEdit && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">進捗 (%)</label>
                <input
                  type="number"
                  value={formData.progress}
                  onChange={(e) => setFormData({ ...formData, progress: Number(e.target.value) })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                  max="100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">実際の成果</label>
                <textarea
                  value={formData.actualOutcome}
                  onChange={(e) => setFormData({ ...formData, actualOutcome: e.target.value })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="実際に得られた成果や効果"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">ステータス</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="proposed">提案済み</option>
                  <option value="in_progress">実行中</option>
                  <option value="completed">完了</option>
                </select>
              </div>
            </>
          )}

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
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:border-transparent disabled:opacity-50"
            >
              {isLoading ? '保存中...' : (isEdit ? '更新' : '作成')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// 次期計画反映モーダル
interface NextPlanModalProps {
  cycle: PDCACycle
  actions: Action[]
  onClose: () => void
  onSuccess: () => void
}

function NextPlanModal({ cycle, actions, onClose, onSuccess }: NextPlanModalProps) {
  const [selectedActionIds, setSelectedActionIds] = useState<string[]>([])
  const [nextCycleName, setNextCycleName] = useState('')
  const [nextCycleDescription, setNextCycleDescription] = useState('')
  const [nextCyclePeriod, setNextCyclePeriod] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly')
  const [nextCycleStartDate, setNextCycleStartDate] = useState('')
  const [nextCycleEndDate, setNextCycleEndDate] = useState('')
  const [reflectionNotes, setReflectionNotes] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const availableActions = actions.filter(action => 
    action.status === 'completed' || action.status === 'proposed'
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (selectedActionIds.length === 0) {
      alert('反映する改善提案を選択してください')
      return
    }

    if (!nextCycleName || !nextCycleStartDate || !nextCycleEndDate) {
      alert('次期サイクルの基本情報を入力してください')
      return
    }

    try {
      setIsLoading(true)
      
      // 次期サイクルを作成
      const idToken = await (window as any).firebase?.auth()?.currentUser?.getIdToken()
      if (!idToken) return

      const cycleResponse = await fetch('/api/admin/pdca', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          name: nextCycleName,
          description: nextCycleDescription,
          period: nextCyclePeriod,
          startDate: nextCycleStartDate,
          endDate: nextCycleEndDate,
          salesPersonId: (window as any).firebase?.auth()?.currentUser?.uid
        })
      })

      if (!cycleResponse.ok) {
        throw new Error('次期サイクルの作成に失敗しました')
      }

      const cycleData = await cycleResponse.json()
      const nextCycleId = cycleData.cycleId

      // 改善提案を次期計画に反映
      const actionResponse = await fetch('/api/admin/pdca/actions/next-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          currentCycleId: cycle.id,
          nextCycleId,
          selectedActionIds,
          reflectionNotes
        })
      })

      if (!actionResponse.ok) {
        throw new Error('改善提案の反映に失敗しました')
      }

      onSuccess()
    } catch (error) {
      console.error('次期計画反映エラー:', error)
      alert('次期計画への反映に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const toggleActionSelection = (actionId: string) => {
    setSelectedActionIds(prev => 
      prev.includes(actionId)
        ? prev.filter(id => id !== actionId)
        : [...prev, actionId]
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-medium text-gray-900">
            次期計画反映: {cycle.name}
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
          {/* 次期サイクル基本情報 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">次期サイクル基本情報</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">サイクル名 *</label>
                <input
                  type="text"
                  value={nextCycleName}
                  onChange={(e) => setNextCycleName(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  placeholder="次期サイクルの名前"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">期間</label>
                <select
                  value={nextCyclePeriod}
                  onChange={(e) => setNextCyclePeriod(e.target.value as any)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                >
                  <option value="monthly">月次</option>
                  <option value="quarterly">四半期</option>
                  <option value="yearly">年次</option>
                </select>
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">説明</label>
              <textarea
                value={nextCycleDescription}
                onChange={(e) => setNextCycleDescription(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                placeholder="次期サイクルの説明"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">開始日 *</label>
                <input
                  type="date"
                  value={nextCycleStartDate}
                  onChange={(e) => setNextCycleStartDate(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">終了日 *</label>
                <input
                  type="date"
                  value={nextCycleEndDate}
                  onChange={(e) => setNextCycleEndDate(e.target.value)}
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  required
                />
              </div>
            </div>
          </div>

          {/* 反映する改善提案選択 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">反映する改善提案を選択</h4>
            {availableActions.length === 0 ? (
              <p className="text-gray-500 text-sm">反映可能な改善提案がありません</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {availableActions.map((action) => (
                  <label key={action.id} className="flex items-start space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedActionIds.includes(action.id)}
                      onChange={() => toggleActionSelection(action.id)}
                      className="mt-1 h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-gray-900">{action.title}</span>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${priorityColors[action.priority]}`}>
                          {priorityLabels[action.priority]}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{action.description}</p>
                      {action.expectedOutcome && (
                        <p className="text-xs text-red-600 mt-1">期待成果: {action.expectedOutcome}</p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* 振り返りノート */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">振り返りノート</label>
            <textarea
              value={reflectionNotes}
              onChange={(e) => setReflectionNotes(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="今回のサイクルの振り返りや次期への期待など"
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
              disabled={isLoading || selectedActionIds.length === 0}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors duration-200 disabled:opacity-50"
            >
              {isLoading ? '処理中...' : '次期計画に反映'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
