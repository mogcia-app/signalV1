'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../../components/AdminLayout'
import { useAuth } from '@/contexts/AuthContext'
import CreateLeadModal from './components/CreateLeadModal'
import EditLeadModal from './components/EditLeadModal'
import DeleteLeadModal from './components/DeleteLeadModal'
import AddProgressLogModal from './components/AddProgressLogModal'
import ProgressLogViewer from './components/ProgressLogViewer'
import ProgressLogViewModal from './components/ProgressLogViewModal'
import DeleteProgressLogModal from './components/DeleteProgressLogModal'

// ProgressLog型をインポート
type ProgressLog = {
  id: string
  date: string
  type: 'email' | 'phone' | 'dm' | 'meeting' | 'other'
  method: string
  outcome: 'positive' | 'neutral' | 'negative' | 'no_response'
  notes: string
  nextAction?: string
  scheduledFollowUp?: string
}

interface Lead {
  id: string
  company: string
  email: string
  phone: string
  status: 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'closed' | 'lost'
  source: string
  assignedTo: string
  createdAt: string
  lastContact: string
  value: number
  notes?: string
  nextAction?: string
  firstActionDate?: string
  snsAccounts?: {
    instagram?: string
    x?: string
    tiktok?: string
    youtube?: string
  }
  snsMetrics?: {
    instagram?: number
    x?: number
    tiktok?: number
    youtube?: number
  }
  websites?: {
    homepage?: string
    other?: string
  }
  contactHistory?: ProgressLog[]
}

const statusLabels = {
  new: '新規',
  contacted: '連絡済み',
  qualified: '見込みあり',
  proposal: '提案中',
  negotiation: '交渉中',
  closed: '成約',
  lost: '失注'
}

const statusColors = {
  new: 'bg-blue-100 text-blue-800',
  contacted: 'bg-yellow-100 text-yellow-800',
  qualified: 'bg-green-100 text-green-800',
  proposal: 'bg-purple-100 text-purple-800',
  negotiation: 'bg-orange-100 text-orange-800',
  closed: 'bg-green-600 text-white',
  lost: 'bg-red-100 text-red-800'
}

const sourceOptions = [
  'Webサイト',
  '紹介',
  '展示会',
  'SNS',
  '広告',
  'その他'
]

// 日付を安全にフォーマットするヘルパー関数
const formatDate = (dateString: string | undefined) => {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    if (isNaN(date.getTime())) return '-'
    return date.toLocaleDateString('ja-JP')
  } catch {
    return '-'
  }
}

export default function SalesLeadsPage() {
  const { user, loading } = useAuth()
  const [leads, setLeads] = useState<Lead[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // ユーザー情報の管理
  const [users, setUsers] = useState<Record<string, { name: string; email: string }>>({})
  
  // フィルター・検索状態
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedSource, setSelectedSource] = useState<string>('all')
  const [selectedAssignedTo, setSelectedAssignedTo] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')
  
  // モーダル状態
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [isProgressLogModalOpen, setIsProgressLogModalOpen] = useState(false)
  const [isProgressLogViewModalOpen, setIsProgressLogViewModalOpen] = useState(false)
  const [isDeleteProgressLogModalOpen, setIsDeleteProgressLogModalOpen] = useState(false)
  const [selectedProgressLog, setSelectedProgressLog] = useState<ProgressLog | null>(null)

  // データ取得
  useEffect(() => {
    if (!loading && user) {
      fetchUsers()
      fetchLeads()
    }
  }, [loading, user, selectedStatus, selectedSource, selectedAssignedTo])

  // 成功メッセージの自動クリア
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess('')
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [success])

  const fetchUsers = async () => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/users', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        const usersMap: Record<string, { name: string; email: string }> = {}
        data.users.forEach((user: any) => {
          usersMap[user.uid] = {
            name: user.name || user.displayName || '不明',
            email: user.email || ''
          }
        })
        setUsers(usersMap)
      }
    } catch (error) {
      console.error('ユーザー情報取得エラー:', error)
    }
  }

  const fetchLeads = async () => {
    try {
      setIsLoading(true)
      setError('')
      
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const params = new URLSearchParams()
      if (selectedStatus !== 'all') params.append('status', selectedStatus)
      if (selectedSource !== 'all') params.append('source', selectedSource)
      if (selectedAssignedTo !== 'all') params.append('assignedTo', selectedAssignedTo)

      const response = await fetch(`/api/admin/sales/leads?${params}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setLeads(data.leads || [])
      } else {
        setError('営業リストの取得に失敗しました')
      }
    } catch (error) {
      console.error('営業リスト取得エラー:', error)
      setError('営業リストの取得に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateLead = async (leadData: Omit<Lead, 'id' | 'createdAt' | 'lastContact'>) => {
    try {
      setIsLoading(true)
      setError('')
      
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/sales/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(leadData)
      })

      if (response.ok) {
        setSuccess('営業リストが正常に作成されました')
        setIsCreateModalOpen(false)
        fetchLeads()
      } else {
        const errorData = await response.json()
        setError(errorData.error || '営業リストの作成に失敗しました')
      }
    } catch (error) {
      console.error('営業リスト作成エラー:', error)
      setError('営業リストの作成に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateLead = async (leadId: string, updateData: Partial<Lead>) => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch(`/api/admin/sales/leads/${leadId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(updateData)
      })

      if (response.ok) {
        setSuccess('営業リストが正常に更新されました')
        setIsEditModalOpen(false)
        setSelectedLead(null)
        fetchLeads()
      } else {
        setError('営業リストの更新に失敗しました')
      }
    } catch (error) {
      console.error('営業リスト更新エラー:', error)
      setError('営業リストの更新に失敗しました')
    }
  }

  const handleDeleteLead = async (leadId: string) => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch(`/api/admin/sales/leads/${leadId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        setSuccess('営業リストが正常に削除されました')
        setIsDeleteModalOpen(false)
        setSelectedLead(null)
        fetchLeads()
      } else {
        setError('営業リストの削除に失敗しました')
      }
    } catch (error) {
      console.error('営業リスト削除エラー:', error)
      setError('営業リストの削除に失敗しました')
    }
  }

  const handleAddProgressLog = async (logData: Omit<ProgressLog, 'id'>) => {
    if (!selectedLead) return
    
    try {
      setIsLoading(true)
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const newLog = {
        ...logData,
        id: Date.now().toString() // 一時的なID
      }

      const updatedHistory = [...(selectedLead.contactHistory || []), newLog]
      
      // 既存のリードデータを保持しつつ、contactHistoryとlastContactのみ更新
      const updateData = {
        contactHistory: updatedHistory,
        lastContact: newLog.date
      }

      const response = await fetch(`/api/admin/sales/leads/${selectedLead.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(updateData)
      })

      if (response.ok) {
        setSuccess('進捗ログが正常に追加されました')
        setIsProgressLogModalOpen(false)
        
        // リストを再取得する代わりに、ローカルステートを更新
        setLeads(prevLeads => 
          prevLeads.map(lead => 
            lead.id === selectedLead.id 
              ? { ...lead, ...updateData }
              : lead
          )
        )
        
        // selectedLeadも更新
        setSelectedLead(prev => prev ? { ...prev, ...updateData } : null)
      } else {
        setError('進捗ログの追加に失敗しました')
      }
    } catch (error) {
      console.error('進捗ログ追加エラー:', error)
      setError('進捗ログの追加に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteProgressLog = async (logId: string) => {
    if (!selectedLead) return
    
    try {
      setIsLoading(true)
      console.log('削除開始:', { logId, selectedLeadId: selectedLead.id })
      
      const idToken = await user?.getIdToken()
      if (!idToken) {
        console.error('IDトークンが取得できません')
        setError('認証エラーが発生しました')
        return
      }

      const currentHistory = selectedLead.contactHistory || []
      console.log('現在の履歴:', currentHistory)
      
      const updatedHistory = currentHistory.filter(log => log.id !== logId)
      console.log('更新後の履歴:', updatedHistory)

      // 既存のリードデータを保持しつつ、contactHistoryとlastContactのみ更新
      const updateData = {
        contactHistory: updatedHistory,
        lastContact: updatedHistory.length > 0 
          ? updatedHistory.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0].date 
          : selectedLead.lastContact
      }
      
      console.log('送信データ:', updateData)

      const response = await fetch(`/api/admin/sales/leads/${selectedLead.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(updateData)
      })

      console.log('API応答:', response.status, response.statusText)

      if (response.ok) {
        const responseData = await response.json()
        console.log('API応答データ:', responseData)
        
        setSuccess('進捗ログが正常に削除されました')
        setIsDeleteProgressLogModalOpen(false)
        setSelectedProgressLog(null)
        
        // リストを再取得する代わりに、ローカルステートを更新
        setLeads(prevLeads => 
          prevLeads.map(lead => 
            lead.id === selectedLead.id 
              ? { ...lead, ...updateData }
              : lead
          )
        )
        
        // selectedLeadも更新
        setSelectedLead(prev => prev ? { ...prev, ...updateData } : null)
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('APIエラー:', errorData)
        setError(`進捗ログの削除に失敗しました: ${errorData.error || response.statusText}`)
      }
    } catch (error) {
      console.error('進捗ログ削除エラー:', error)
      setError('進捗ログの削除に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  // フィルタリングされたリード
  const filteredLeads = leads.filter(lead => {
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      return (
        (lead.company?.toLowerCase()?.includes(searchLower)) ||
        (lead.email?.toLowerCase()?.includes(searchLower))
      )
    }
    return true
  })

  // サマリー統計
  const totalLeads = leads.length
  const newLeads = leads.filter(l => l.status === 'new').length
  const qualifiedLeads = leads.filter(l => l.status === 'qualified').length
  const proposalLeads = leads.filter(l => l.status === 'proposal').length
  const closedLeads = leads.filter(l => l.status === 'closed').length
  const totalValue = leads.reduce((sum, lead) => sum + (lead.value || 0), 0)

  return (
    <AdminLayout title="リスト管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">リスト管理</h1>
            <p className="mt-1 text-sm text-gray-600">
              営業リードの管理と追跡を行います
            </p>
          </div>
          <button 
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
          >
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新規リスト追加
          </button>
        </div>
      </div>

      {/* エラー・成功メッセージ */}
      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800">{error}</p>
        </div>
      )}
      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800">{success}</p>
        </div>
      )}

       {/* ステータス別サマリー */}
       <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">総リスト数</p>
              <p className="text-lg font-semibold text-gray-900">{totalLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">新規リスト</p>
              <p className="text-lg font-semibold text-gray-900">{newLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">見込みあり</p>
              <p className="text-lg font-semibold text-gray-900">{qualifiedLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">提案中</p>
              <p className="text-lg font-semibold text-gray-900">{proposalLeads}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">成約済み</p>
              <p className="text-lg font-semibold text-gray-900">{closedLeads}</p>
            </div>
          </div>
        </div>
      </div>

         

      {/* フィルター・検索 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <input
              type="text"
              placeholder="会社名、メールで検索..."
              value={searchTerm || ''}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={selectedStatus || ''}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">すべてのステータス</option>
              <option value="new">新規</option>
              <option value="contacted">連絡済み</option>
              <option value="qualified">見込みあり</option>
              <option value="proposal">提案中</option>
              <option value="negotiation">交渉中</option>
              <option value="closed">成約</option>
              <option value="lost">失注</option>
            </select>
            <select
              value={selectedSource || ''}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">すべてのソース</option>
              {sourceOptions.map(source => (
                <option key={source} value={source}>{source}</option>
              ))}
            </select>
            <select
              value={selectedAssignedTo || ''}
              onChange={(e) => setSelectedAssignedTo(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">すべての担当者</option>
              {Object.entries(users).map(([uid, userInfo]) => (
                <option key={uid} value={uid}>
                  {userInfo.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* リード一覧 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            リスト一覧 ({filteredLeads.length}件)
          </h3>
        </div>
        {isLoading ? (
          <div className="p-8 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
            <p className="mt-2 text-gray-600">読み込み中...</p>
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500">リストが見つかりません</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    会社
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    メール
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    SNS
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    ステータス
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    アクション
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    初回日
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    方法
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    担当者
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    最終
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-gray-700 whitespace-nowrap">
                    アクション
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{lead.company}</div>
                    </td>
                    <td className="px-6 py-4">
                      {lead.email ? (
                        <div className="text-sm text-gray-900 flex items-center">
                          <svg className="w-4 h-4 mr-2 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                            <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                          </svg>
                          {lead.email}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {lead.snsAccounts && Object.values(lead.snsAccounts).some(account => account) ? (
                        <div className="space-y-1">
                          {lead.snsAccounts.instagram && (
                            <div className="text-xs text-pink-600 flex items-center">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                              </svg>
                              {lead.snsAccounts.instagram}
                            </div>
                          )}
                          {lead.snsAccounts.x && (
                            <div className="text-xs text-black flex items-center">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                              </svg>
                              {lead.snsAccounts.x}
                            </div>
                          )}
                          {lead.snsAccounts.tiktok && (
                            <div className="text-xs text-black flex items-center">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-.88-.05A6.33 6.33 0 0 0 4 15.53a6.34 6.34 0 0 0 10.3-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.23-.09z"/>
                              </svg>
                              {lead.snsAccounts.tiktok}
                            </div>
                          )}
                          {lead.snsAccounts.youtube && (
                            <div className="text-xs text-red-600 flex items-center">
                              <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                              </svg>
                              {lead.snsAccounts.youtube}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusColors[lead.status]}`}>
                        {statusLabels[lead.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {lead.nextAction || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(lead.firstActionDate)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {lead.source}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {users[lead.assignedTo]?.name || lead.assignedTo}
                      {users[lead.assignedTo]?.email && (
                        <div className="text-xs text-gray-500">
                          {users[lead.assignedTo].email}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(lead.lastContact)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-1">
                        <button 
                          onClick={() => {
                            setSelectedLead(lead)
                            setIsProgressLogViewModalOpen(true)
                          }}
                          className="text-purple-600 hover:text-purple-900 text-xs px-2 py-1 rounded"
                          title="ログ表示"
                        >
                          ログ
                          {lead.contactHistory && lead.contactHistory.length > 0 && (
                            <span className="ml-1 bg-purple-100 text-purple-800 text-xs rounded-full px-1">
                              {lead.contactHistory.length}
                            </span>
                          )}
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedLead(lead)
                            setIsProgressLogModalOpen(true)
                          }}
                          className="text-green-600 hover:text-green-900 text-xs px-2 py-1 rounded"
                          title="進捗追加"
                        >
                          追加
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedLead(lead)
                            setIsEditModalOpen(true)
                          }}
                          className="text-red-600 hover:text-red-900 text-xs px-2 py-1 rounded"
                        >
                          編集
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedLead(lead)
                            setIsDeleteModalOpen(true)
                          }}
                          className="text-red-600 hover:text-red-900 text-xs px-2 py-1 rounded"
                        >
                          削除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>


      {/* 新規リード作成モーダル */}
      <CreateLeadModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateLead}
        isLoading={isLoading}
      />

      {/* 編集モーダル */}
      <EditLeadModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false)
          setSelectedLead(null)
        }}
        onSubmit={handleUpdateLead}
        lead={selectedLead}
        isLoading={isLoading}
      />

      {/* 削除確認モーダル */}
      <DeleteLeadModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false)
          setSelectedLead(null)
        }}
        onConfirm={handleDeleteLead}
        lead={selectedLead}
        isLoading={isLoading}
      />

      {/* 進捗ログ追加モーダル */}
      <AddProgressLogModal
        isOpen={isProgressLogModalOpen}
        onClose={() => {
          setIsProgressLogModalOpen(false)
          setSelectedLead(null)
        }}
        onSubmit={handleAddProgressLog}
        leadCompany={selectedLead?.company || ''}
        isLoading={isLoading}
      />

      {/* 進捗ログ表示モーダル */}
      <ProgressLogViewModal
        isOpen={isProgressLogViewModalOpen}
        onClose={() => {
          setIsProgressLogViewModalOpen(false)
          setSelectedLead(null)
        }}
        onAddLog={() => {
          setIsProgressLogViewModalOpen(false)
          setIsProgressLogModalOpen(true)
        }}
        lead={selectedLead}
        onDeleteLog={(log) => {
          setSelectedProgressLog(log)
          setIsDeleteProgressLogModalOpen(true)
        }}
      />

      {/* 進捗ログ削除確認モーダル */}
      <DeleteProgressLogModal
        isOpen={isDeleteProgressLogModalOpen}
        onClose={() => {
          setIsDeleteProgressLogModalOpen(false)
          setSelectedProgressLog(null)
        }}
        onConfirm={handleDeleteProgressLog}
        log={selectedProgressLog}
        leadCompany={selectedLead?.company || ''}
        isLoading={isLoading}
      />
    </AdminLayout>
  )
}
