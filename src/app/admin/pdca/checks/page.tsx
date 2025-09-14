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
  weeklyPlan: any
  status: 'in_progress' | 'completed'
  createdAt: string
  updatedAt: string
}

interface Check {
  id: string
  pdcaCycleId: string
  salesPersonId: string
  actualResults: {
    revenue: number
    leads: number
    deals: number
    conversionRate: number
    activities: {
      leadFollowUps: number
      meetings: number
      proposals: number
      research: number
      calls: number
      emails: number
    }
  }
  planComparison: {
    revenueAchievement: number
    leadsAchievement: number
    dealsAchievement: number
    conversionRateAchievement: number
    overallAchievement: number
  }
  kpiAnalysis: {
    strengths: string[]
    weaknesses: string[]
    opportunities: string[]
    threats: string[]
  }
  insights: string
  recommendations: string[]
  status: 'draft' | 'finalized'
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
  planning: 'bg-red-100 text-red-800',
  executing: 'bg-green-100 text-green-800',
  checking: 'bg-yellow-100 text-yellow-800',
  acting: 'bg-purple-100 text-purple-800',
  completed: 'bg-gray-100 text-gray-800'
}

export default function CheckManagementPage() {
  const { user, loading } = useAuth()
  const [cycles, setCycles] = useState<PDCACycle[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [executions, setExecutions] = useState<Execution[]>([])
  const [checks, setChecks] = useState<Check[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedCycle, setSelectedCycle] = useState<PDCACycle | null>(null)
  const [isCheckModalOpen, setIsCheckModalOpen] = useState(false)
  const [editingCheck, setEditingCheck] = useState<Check | null>(null)

  // データ取得
  useEffect(() => {
    if (!loading && user) {
      fetchPDCACycles()
      fetchPlans()
      fetchExecutions()
      fetchChecks()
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
        console.log('PDCAサイクル取得成功:', data)
        setCycles(data.cycles || [])
      } else {
        console.error('PDCAサイクル取得失敗:', response.status, response.statusText)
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
        console.log('計画取得成功:', data)
        setPlans(data.plans || [])
      } else {
        console.error('計画取得失敗:', response.status, response.statusText)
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

  const fetchChecks = async () => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca/checks', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setChecks(data.checks || [])
      }
    } catch (error) {
      console.error('評価データ取得エラー:', error)
    }
  }

  const handleCycleSelect = (cycle: PDCACycle) => {
    setSelectedCycle(cycle)
  }

  const handleCreateCheck = async (checkData: any) => {
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/pdca/checks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          ...checkData,
          salesPersonId: user.uid
        })
      })

      if (response.ok) {
        setSuccess('評価・分析データが正常に作成されました')
        setIsCheckModalOpen(false)
        fetchChecks()
      } else {
        const errorData = await response.json()
        setError(errorData.error || '評価データの作成に失敗しました')
      }
    } catch (error) {
      console.error('評価データ作成エラー:', error)
      setError('評価データの作成に失敗しました')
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

  const getCheckForCycle = (cycleId: string) => {
    return checks.find(check => check.pdcaCycleId === cycleId)
  }

  if (loading || isLoading) {
    return (
      <AdminLayout title="評価管理">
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
      <AdminLayout title="評価管理">
        <div className="text-center py-12">
          <p className="text-gray-600">認証が必要です</p>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="評価管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">評価管理</h1>
            <p className="mt-1 text-sm text-gray-600">
              PDCAサイクルの計画と実績を比較分析し、改善点を特定します
            </p>
          </div>
          {selectedCycle && (
            <button
              onClick={() => setIsCheckModalOpen(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
            >
              <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              評価・分析作成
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

      {/* デバッグ情報 */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
        <h4 className="font-medium text-yellow-800 mb-2">デバッグ情報</h4>
        <div className="text-sm text-yellow-700 space-y-1">
          <p>サイクル数: {cycles.length}</p>
          <p>計画数: {plans.length}</p>
          <p>実行数: {executions.length}</p>
          <p>評価数: {checks.length}</p>
          <p>選択中サイクル: {selectedCycle?.name || 'なし'}</p>
        </div>
      </div>

      {/* サイクル選択 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4">PDCAサイクル選択</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cycles
            .filter(cycle => cycle.status === 'checking' || cycle.status === 'executing' || cycle.status === 'completed')
            .map((cycle) => {
              const plan = getPlanForCycle(cycle.id)
              const execution = getExecutionForCycle(cycle.id)
              const check = getCheckForCycle(cycle.id)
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
                    {check && (
                      <p className="mt-1">評価: {check.planComparison.overallAchievement.toFixed(1)}%</p>
                    )}
                  </div>
                </div>
              )
            })}
        </div>
      </div>

      {/* 選択されたサイクルの評価・分析 */}
      {selectedCycle && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                評価・分析: {selectedCycle.name}
              </h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => setIsCheckModalOpen(true)}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors duration-200"
                >
                  評価・分析作成
                </button>
              </div>
            </div>

            <CheckAnalysis
              cycle={selectedCycle}
              plan={getPlanForCycle(selectedCycle.id)}
              execution={getExecutionForCycle(selectedCycle.id)}
              check={getCheckForCycle(selectedCycle.id)}
              onEdit={(check) => setEditingCheck(check)}
            />
          </div>
        </div>
      )}

      {/* 評価・分析作成・更新モーダル */}
      {isCheckModalOpen && (
        <CheckModal
          cycle={selectedCycle!}
          plan={getPlanForCycle(selectedCycle!.id)}
          execution={getExecutionForCycle(selectedCycle!.id)}
          check={getCheckForCycle(selectedCycle!.id)}
          onClose={() => setIsCheckModalOpen(false)}
          onSubmit={handleCreateCheck}
          isLoading={isLoading}
        />
      )}

      {/* 評価・分析編集モーダル */}
      {editingCheck && (
        <CheckModal
          cycle={selectedCycle!}
          plan={getPlanForCycle(selectedCycle!.id)}
          execution={getExecutionForCycle(selectedCycle!.id)}
          check={editingCheck}
          onClose={() => setEditingCheck(null)}
          onSubmit={(data) => handleCreateCheck(data)}
          isLoading={isLoading}
          isEdit={true}
        />
      )}
    </AdminLayout>
  )
}

// 評価分析表示コンポーネント
interface CheckAnalysisProps {
  cycle: PDCACycle
  plan: Plan | undefined
  execution: Execution | undefined
  check: Check | undefined
  onEdit: (check: Check) => void
}

function CheckAnalysis({ cycle, plan, execution, check, onEdit }: CheckAnalysisProps) {
  if (!check) {
    return (
      <div className="text-center py-8">
        <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
        <h4 className="text-lg font-medium text-gray-900 mb-2">評価・分析データが作成されていません</h4>
        <p className="text-gray-600 mb-4">評価・分析データを作成して、計画と実績を比較しましょう</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 計画 vs 実績比較 */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3">計画 vs 実績比較</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-xs text-gray-600 mb-1">売上目標</div>
            <div className="text-lg font-semibold text-gray-900">¥{plan?.targets.revenue.toLocaleString() || 0}</div>
            <div className="text-xs text-gray-500">実績: ¥{check.actualResults.revenue.toLocaleString()}</div>
            <div className={`text-sm font-medium ${getAchievementColor(check.planComparison.revenueAchievement)}`}>
              達成率: {check.planComparison.revenueAchievement.toFixed(1)}%
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-xs text-gray-600 mb-1">リード目標</div>
            <div className="text-lg font-semibold text-gray-900">{plan?.targets.leads || 0}</div>
            <div className="text-xs text-gray-500">実績: {check.actualResults.leads}</div>
            <div className={`text-sm font-medium ${getAchievementColor(check.planComparison.leadsAchievement)}`}>
              達成率: {check.planComparison.leadsAchievement.toFixed(1)}%
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-xs text-gray-600 mb-1">成約目標</div>
            <div className="text-lg font-semibold text-gray-900">{plan?.targets.deals || 0}</div>
            <div className="text-xs text-gray-500">実績: {check.actualResults.deals}</div>
            <div className={`text-sm font-medium ${getAchievementColor(check.planComparison.dealsAchievement)}`}>
              達成率: {check.planComparison.dealsAchievement.toFixed(1)}%
            </div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="text-xs text-gray-600 mb-1">成約率目標</div>
            <div className="text-lg font-semibold text-gray-900">{plan?.targets.conversionRate || 0}%</div>
            <div className="text-xs text-gray-500">実績: {check.actualResults.conversionRate}%</div>
            <div className={`text-sm font-medium ${getAchievementColor(check.planComparison.conversionRateAchievement)}`}>
              達成率: {check.planComparison.conversionRateAchievement.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* 総合達成率 */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3">総合達成率</h4>
        <div className="bg-red-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-red-600 mb-1">全体達成率</div>
              <div className="text-2xl font-bold text-blue-900">{check.planComparison.overallAchievement.toFixed(1)}%</div>
            </div>
            <div className="text-right">
              <div className={`inline-flex px-3 py-1 text-sm font-semibold rounded-full ${getOverallStatusColor(check.planComparison.overallAchievement)}`}>
                {getOverallStatusLabel(check.planComparison.overallAchievement)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SWOT分析 */}
      <div>
        <h4 className="text-sm font-medium text-gray-700 mb-3">SWOT分析</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-green-50 rounded-lg p-3">
            <h5 className="text-sm font-medium text-green-800 mb-2">強み (Strengths)</h5>
            <ul className="space-y-1">
              {check.kpiAnalysis.strengths.map((strength, index) => (
                <li key={index} className="text-sm text-green-700">• {strength}</li>
              ))}
            </ul>
          </div>
          <div className="bg-red-50 rounded-lg p-3">
            <h5 className="text-sm font-medium text-red-800 mb-2">弱み (Weaknesses)</h5>
            <ul className="space-y-1">
              {check.kpiAnalysis.weaknesses.map((weakness, index) => (
                <li key={index} className="text-sm text-red-700">• {weakness}</li>
              ))}
            </ul>
          </div>
          <div className="bg-red-50 rounded-lg p-3">
            <h5 className="text-sm font-medium text-red-800 mb-2">機会 (Opportunities)</h5>
            <ul className="space-y-1">
              {check.kpiAnalysis.opportunities.map((opportunity, index) => (
                <li key={index} className="text-sm text-blue-700">• {opportunity}</li>
              ))}
            </ul>
          </div>
          <div className="bg-orange-50 rounded-lg p-3">
            <h5 className="text-sm font-medium text-orange-800 mb-2">脅威 (Threats)</h5>
            <ul className="space-y-1">
              {check.kpiAnalysis.threats.map((threat, index) => (
                <li key={index} className="text-sm text-orange-700">• {threat}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 気づき・洞察 */}
      {check.insights && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">気づき・洞察</h4>
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-700">{check.insights}</p>
          </div>
        </div>
      )}

      {/* 改善提案 */}
      {check.recommendations.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-700 mb-2">改善提案</h4>
          <ul className="space-y-2">
            {check.recommendations.map((recommendation, index) => (
              <li key={index} className="bg-gray-50 rounded-lg p-3">
                <p className="text-sm text-gray-700">{recommendation}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

// 達成率に応じた色を返す
function getAchievementColor(achievement: number): string {
  if (achievement >= 120) return 'text-green-600'
  if (achievement >= 100) return 'text-red-600'
  if (achievement >= 80) return 'text-yellow-600'
  return 'text-red-600'
}

// 総合達成率に応じた色を返す
function getOverallStatusColor(achievement: number): string {
  if (achievement >= 120) return 'bg-green-100 text-green-800'
  if (achievement >= 100) return 'bg-red-100 text-red-800'
  if (achievement >= 80) return 'bg-yellow-100 text-yellow-800'
  return 'bg-red-100 text-red-800'
}

// 総合達成率に応じたラベルを返す
function getOverallStatusLabel(achievement: number): string {
  if (achievement >= 120) return '優秀'
  if (achievement >= 100) return '良好'
  if (achievement >= 80) return '普通'
  return '要改善'
}

// 評価・分析作成・更新モーダル
interface CheckModalProps {
  cycle: PDCACycle
  plan: Plan | undefined
  execution: Execution | undefined
  check?: Check
  onClose: () => void
  onSubmit: (data: any) => void
  isLoading: boolean
  isEdit?: boolean
}

function CheckModal({ cycle, plan, execution, check, onClose, onSubmit, isLoading, isEdit = false }: CheckModalProps) {
  const [formData, setFormData] = useState({
    actualResults: {
      revenue: check?.actualResults.revenue || 0,
      leads: check?.actualResults.leads || 0,
      deals: check?.actualResults.deals || 0,
      conversionRate: check?.actualResults.conversionRate || 0,
      activities: {
        leadFollowUps: check?.actualResults.activities.leadFollowUps || execution?.activities.leadFollowUps || 0,
        meetings: check?.actualResults.activities.meetings || execution?.activities.meetings || 0,
        proposals: check?.actualResults.activities.proposals || execution?.activities.proposals || 0,
        research: check?.actualResults.activities.research || execution?.activities.research || 0,
        calls: check?.actualResults.activities.calls || execution?.activities.calls || 0,
        emails: check?.actualResults.activities.emails || execution?.activities.emails || 0
      }
    },
    planComparison: {
      revenueAchievement: check?.planComparison.revenueAchievement || 0,
      leadsAchievement: check?.planComparison.leadsAchievement || 0,
      dealsAchievement: check?.planComparison.dealsAchievement || 0,
      conversionRateAchievement: check?.planComparison.conversionRateAchievement || 0,
      overallAchievement: check?.planComparison.overallAchievement || 0
    },
    kpiAnalysis: {
      strengths: check?.kpiAnalysis.strengths || [''],
      weaknesses: check?.kpiAnalysis.weaknesses || [''],
      opportunities: check?.kpiAnalysis.opportunities || [''],
      threats: check?.kpiAnalysis.threats || ['']
    },
    insights: check?.insights || '',
    recommendations: check?.recommendations || ['']
  })

  // 計画データから自動計算
  useEffect(() => {
    if (plan && formData.actualResults) {
      const revenueAchievement = plan.targets.revenue > 0 ? (formData.actualResults.revenue / plan.targets.revenue) * 100 : 0
      const leadsAchievement = plan.targets.leads > 0 ? (formData.actualResults.leads / plan.targets.leads) * 100 : 0
      const dealsAchievement = plan.targets.deals > 0 ? (formData.actualResults.deals / plan.targets.deals) * 100 : 0
      const conversionRateAchievement = plan.targets.conversionRate > 0 ? (formData.actualResults.conversionRate / plan.targets.conversionRate) * 100 : 0
      const overallAchievement = (revenueAchievement + leadsAchievement + dealsAchievement + conversionRateAchievement) / 4

      setFormData(prev => ({
        ...prev,
        planComparison: {
          revenueAchievement,
          leadsAchievement,
          dealsAchievement,
          conversionRateAchievement,
          overallAchievement
        }
      }))
    }
  }, [plan, formData.actualResults])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      pdcaCycleId: cycle.id,
      ...formData
    })
  }

  const addListItem = (field: keyof typeof formData.kpiAnalysis, index: number) => {
    const newList = [...formData.kpiAnalysis[field]]
    newList.splice(index + 1, 0, '')
    setFormData(prev => ({
      ...prev,
      kpiAnalysis: {
        ...prev.kpiAnalysis,
        [field]: newList
      }
    }))
  }

  const removeListItem = (field: keyof typeof formData.kpiAnalysis, index: number) => {
    const newList = formData.kpiAnalysis[field].filter((_, i) => i !== index)
    setFormData(prev => ({
      ...prev,
      kpiAnalysis: {
        ...prev.kpiAnalysis,
        [field]: newList
      }
    }))
  }

  const updateListItem = (field: keyof typeof formData.kpiAnalysis, index: number, value: string) => {
    const newList = [...formData.kpiAnalysis[field]]
    newList[index] = value
    setFormData(prev => ({
      ...prev,
      kpiAnalysis: {
        ...prev.kpiAnalysis,
        [field]: newList
      }
    }))
  }

  const addRecommendation = () => {
    setFormData(prev => ({
      ...prev,
      recommendations: [...prev.recommendations, '']
    }))
  }

  const removeRecommendation = (index: number) => {
    const newRecommendations = formData.recommendations.filter((_, i) => i !== index)
    setFormData(prev => ({
      ...prev,
      recommendations: newRecommendations
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-6xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-medium text-gray-900">
            {isEdit ? '評価・分析更新' : '評価・分析作成'}: {cycle.name}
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
          {/* 実績データ */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">実績データ</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">売上実績</label>
                <input
                  type="number"
                  value={formData.actualResults.revenue}
                  onChange={(e) => setFormData({
                    ...formData,
                    actualResults: { ...formData.actualResults, revenue: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">リード実績</label>
                <input
                  type="number"
                  value={formData.actualResults.leads}
                  onChange={(e) => setFormData({
                    ...formData,
                    actualResults: { ...formData.actualResults, leads: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">成約実績</label>
                <input
                  type="number"
                  value={formData.actualResults.deals}
                  onChange={(e) => setFormData({
                    ...formData,
                    actualResults: { ...formData.actualResults, deals: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">成約率実績 (%)</label>
                <input
                  type="number"
                  value={formData.actualResults.conversionRate}
                  onChange={(e) => setFormData({
                    ...formData,
                    actualResults: { ...formData.actualResults, conversionRate: Number(e.target.value) }
                  })}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  min="0"
                  max="100"
                  step="0.1"
                />
              </div>
            </div>
          </div>

          {/* 自動計算された達成率 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">達成率（自動計算）</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-600 mb-1">売上達成率</div>
                <div className={`text-lg font-semibold ${getAchievementColor(formData.planComparison.revenueAchievement)}`}>
                  {formData.planComparison.revenueAchievement.toFixed(1)}%
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-600 mb-1">リード達成率</div>
                <div className={`text-lg font-semibold ${getAchievementColor(formData.planComparison.leadsAchievement)}`}>
                  {formData.planComparison.leadsAchievement.toFixed(1)}%
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-600 mb-1">成約達成率</div>
                <div className={`text-lg font-semibold ${getAchievementColor(formData.planComparison.dealsAchievement)}`}>
                  {formData.planComparison.dealsAchievement.toFixed(1)}%
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-3">
                <div className="text-xs text-gray-600 mb-1">成約率達成率</div>
                <div className={`text-lg font-semibold ${getAchievementColor(formData.planComparison.conversionRateAchievement)}`}>
                  {formData.planComparison.conversionRateAchievement.toFixed(1)}%
                </div>
              </div>
            </div>
            <div className="mt-3 bg-red-50 rounded-lg p-3">
              <div className="text-sm text-red-600 mb-1">総合達成率</div>
              <div className={`text-2xl font-bold ${getAchievementColor(formData.planComparison.overallAchievement)}`}>
                {formData.planComparison.overallAchievement.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* SWOT分析 */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">SWOT分析</h4>
            <div className="grid grid-cols-2 gap-4">
              {(['strengths', 'weaknesses', 'opportunities', 'threats'] as const).map((field) => (
                <div key={field} className="space-y-2">
                  <h5 className="text-sm font-medium text-gray-700 capitalize">
                    {field === 'strengths' ? '強み' : field === 'weaknesses' ? '弱み' : field === 'opportunities' ? '機会' : '脅威'}
                  </h5>
                  {formData.kpiAnalysis[field].map((item, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => updateListItem(field, index, e.target.value)}
                        className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        placeholder={`${field === 'strengths' ? '強み' : field === 'weaknesses' ? '弱み' : field === 'opportunities' ? '機会' : '脅威'}を入力`}
                      />
                      <button
                        type="button"
                        onClick={() => addListItem(field, index)}
                        className="px-2 py-1 text-red-600 hover:text-red-800 text-sm"
                      >
                        +
                      </button>
                      {formData.kpiAnalysis[field].length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeListItem(field, index)}
                          className="px-2 py-1 text-red-600 hover:text-red-800 text-sm"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          {/* 気づき・洞察 */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">気づき・洞察</label>
            <textarea
              value={formData.insights}
              onChange={(e) => setFormData({ ...formData, insights: e.target.value })}
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
              placeholder="実行を通じて得られた気づきや洞察を記録してください"
              rows={4}
            />
          </div>

          {/* 改善提案 */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">改善提案</label>
              <button
                type="button"
                onClick={addRecommendation}
                className="text-sm text-red-600 hover:text-red-800"
              >
                + 追加
              </button>
            </div>
            <div className="space-y-2">
              {formData.recommendations.map((recommendation, index) => (
                <div key={index} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={recommendation}
                    onChange={(e) => {
                      const newRecommendations = [...formData.recommendations]
                      newRecommendations[index] = e.target.value
                      setFormData({ ...formData, recommendations: newRecommendations })
                    }}
                    className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                    placeholder="改善提案を入力してください"
                  />
                  {formData.recommendations.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRecommendation(index)}
                      className="px-2 py-1 text-red-600 hover:text-red-800 text-sm"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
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
              {isLoading ? '保存中...' : (isEdit ? '更新' : '作成')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
