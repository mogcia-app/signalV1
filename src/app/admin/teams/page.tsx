'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'
import ProtectedRoute from '@/components/ProtectedRoute'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter, useSearchParams } from 'next/navigation'
import TeamManagement from './components/TeamManagement'
import AdminToolAccess from './components/AdminToolAccess'
import TeamInviteModal from './components/TeamInviteModal'

interface UserRegistration {
  // 基本情報
  email: string
  displayName: string
  
  // 利用形態
  plan: 'trial' | 'annual'
  usage: 'solo' | 'team'
  
  // SNS契約（最大4つまで）
  sns: Array<'instagram' | 'x' | 'tiktok' | 'youtube'>
  
  // チーム情報（チーム利用の場合）
  teamInfo?: {
    teamName: string
    teamSize: number
    // 将来的な拡張用（コメントアウト）
    // members: Array<{
    //   email: string
    //   displayName: string
    //   role: string
    // }>
  }
  
  // AI基本情報（SNS別）
  aiProfiles: {
    [key in 'instagram' | 'x' | 'tiktok' | 'youtube']?: {
      businessType: string
      targetAudience: string
      contentStrategy: string
      painPoints: string
      teamStructure: string
      goals: string
    }
  }
}

const SNS_OPTIONS = [
  { value: 'instagram', label: 'Instagram', color: 'bg-pink-500' },
  { value: 'x', label: 'X (Twitter)', color: 'bg-black' },
  { value: 'tiktok', label: 'TikTok', color: 'bg-black' },
  { value: 'youtube', label: 'YouTube', color: 'bg-red-500' }
]

export default function TeamsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  
  // タブ管理
  const [activeTab, setActiveTab] = useState<'register' | 'list' | 'detail' | 'teams'>('register')
  
  // チーム管理用の状態
  const [selectedTeam, setSelectedTeam] = useState<any>(null)
  const [showAdminAccess, setShowAdminAccess] = useState(false)
  const [showTeamInvite, setShowTeamInvite] = useState(false)
  
  // 利用者登録用の状態
  const [formData, setFormData] = useState<UserRegistration>({
    email: '',
    displayName: '',
    plan: 'trial',
    usage: 'solo',
    sns: [],
    aiProfiles: {}
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  
  // 利用者一覧用の状態
  const [users, setUsers] = useState<any[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [userError, setUserError] = useState('')
  const [pagination, setPagination] = useState<{
    page: number
    limit: number
    total: number
    totalPages: number
  } | null>(null)
  const [filters, setFilters] = useState({
    status: 'all',
    plan: 'all',
    usage: 'all'
  })

  // 利用者詳細・編集用の状態
  const [selectedUser, setSelectedUser] = useState<any>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editFormData, setEditFormData] = useState<any>({})
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')
  const [editSuccess, setEditSuccess] = useState('')

  // AI設定編集用の状態
  const [isEditingAI, setIsEditingAI] = useState(false)
  const [aiFormData, setAiFormData] = useState<any>({})
  const [aiEditLoading, setAiEditLoading] = useState(false)
  const [aiEditError, setAiEditError] = useState('')
  const [aiEditSuccess, setAiEditSuccess] = useState('')

  const handleSNSChange = (sns: 'instagram' | 'x' | 'tiktok' | 'youtube', checked: boolean) => {
    if (checked) {
      if (formData.sns.length >= 4) {
        setError('SNSは最大4つまで選択できます')
        return
      }
      setFormData(prev => ({
        ...prev,
        sns: [...prev.sns, sns],
        aiProfiles: {
          ...prev.aiProfiles,
          [sns]: {
            businessType: '',
            targetAudience: '',
            contentStrategy: '',
            painPoints: '',
            teamStructure: '',
            goals: ''
          }
        }
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        sns: prev.sns.filter(s => s !== sns),
        aiProfiles: {
          ...prev.aiProfiles,
          [sns]: undefined
        }
      }))
    }
    setError('')
  }

  const handleAIProfileChange = (sns: string, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      aiProfiles: {
        ...prev.aiProfiles,
        [sns]: {
          ...prev.aiProfiles[sns as keyof typeof prev.aiProfiles]!,
          [field]: value
        }
      }
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      // バリデーション
      if (!formData.email || !formData.displayName) {
        throw new Error('基本情報を入力してください')
      }

      if (formData.sns.length === 0) {
        throw new Error('SNSを1つ以上選択してください')
      }

      if (formData.usage === 'team' && (!formData.teamInfo?.teamName || !formData.teamInfo?.teamSize)) {
        throw new Error('チーム情報を入力してください')
      }

      // 選択されたSNSのAI基本情報が入力されているかチェック
      for (const sns of formData.sns) {
        const profile = formData.aiProfiles[sns]
        if (!profile?.businessType || !profile?.targetAudience || !profile?.contentStrategy) {
          throw new Error(`${SNS_OPTIONS.find(s => s.value === sns)?.label}のAI基本情報を入力してください`)
        }
      }

      // あなたのIDトークンを取得
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      // 利用者招待APIを呼び出し
      const response = await fetch('/api/admin/invite-user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          idToken,
          userData: {
            email: formData.email,
            displayName: formData.displayName,
            plan: formData.plan,
            usage: formData.usage,
            sns: formData.sns,
            teamInfo: formData.usage === 'team' ? formData.teamInfo : null,
            aiProfiles: formData.aiProfiles
          }
        }),
      })

      const result = await response.json()
      console.log('API Response:', result) // デバッグログ

      if (!response.ok) {
        console.error('API Error:', result) // エラーログ
        throw new Error(result.message || 'ユーザー作成に失敗しました')
      }

      // 成功時の処理
      setSuccess(`利用者の招待が完了しました！\n\n【招待情報】\nメールアドレス: ${result.email}\n表示名: ${result.displayName}\nプラン: ${formData.plan === 'trial' ? '14日間トライアル' : '1年本契約'}\n利用形態: ${formData.usage === 'solo' ? 'ソロ利用' : 'チーム利用'}\n選択SNS: ${formData.sns.map(s => SNS_OPTIONS.find(opt => opt.value === s)?.label).join(', ')}\n\n【ログイン情報】\n一時パスワード: ${result.tempPassword}\n\n【招待リンク】\n${result.inviteUrl}\n\n上記のリンクからアカウント登録が完了します。\n一時パスワードは事前に設定されていますが、変更も可能です。`)
      
      // フォームをリセット
      setFormData({
        email: '',
        displayName: '',
        plan: 'trial',
        usage: 'solo',
        sns: [],
        aiProfiles: {}
      })

    } catch (err: any) {
      setError(err.message || '利用者招待に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    if (name === 'teamName' || name === 'teamSize') {
      setFormData(prev => ({
        ...prev,
        teamInfo: {
          teamName: name === 'teamName' ? value : (prev.teamInfo?.teamName || ''),
          teamSize: name === 'teamSize' ? parseInt(value) : (prev.teamInfo?.teamSize || 0)
        }
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }
  }

  // 利用者一覧取得
  const fetchUsers = async (page = 1) => {
    try {
      setLoadingUsers(true)
      setUserError('')
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        status: filters.status,
        plan: filters.plan,
        usage: filters.usage
      })

      const response = await fetch(`/api/admin/users?${queryParams}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('利用者一覧の取得に失敗しました')
      }

      const result = await response.json()
      setUsers(result.users || [])
      setPagination(result.pagination)
    } catch (err: any) {
      setUserError(err.message)
      setUsers([])
    } finally {
      setLoadingUsers(false)
    }
  }

  // フィルター変更
  const handleFilterChange = (filterType: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }))
  }

  // ページ変更
  const handlePageChange = (page: number) => {
    fetchUsers(page)
  }

  // タブ切り替え時に利用者一覧を取得
  useEffect(() => {
    if (activeTab === 'list' && user) {
      fetchUsers()
    }
  }, [activeTab, user, filters])

  // ページリロード後の状態復元
  useEffect(() => {
    if (user) {
      // URLパラメータから選択された利用者IDを取得
      const selectedUserId = searchParams.get('userId')
      const tab = searchParams.get('tab') as 'register' | 'list' | 'detail' | null
      
      if (tab) {
        setActiveTab(tab)
      }
      
      // 選択された利用者IDがある場合は、タブに関係なく復元を試行
      if (selectedUserId) {
        // 少し遅延させてactiveTabの更新を待つ
        setTimeout(() => {
          restoreSelectedUser(selectedUserId)
        }, 100)
      }
    }
  }, [user, searchParams])

  // デバッグ用のログ（一時的に追加）
  useEffect(() => {
    if (selectedUser) {
      console.log('=== DEBUG: selectedUser updated ===')
      console.log('selectedUser:', selectedUser)
      console.log('aiProfiles:', selectedUser.aiProfiles)
      console.log('aiProfiles type:', typeof selectedUser.aiProfiles)
      console.log('aiProfiles keys:', selectedUser.aiProfiles ? Object.keys(selectedUser.aiProfiles) : 'null')
    }
  }, [selectedUser])

  useEffect(() => {
    console.log('=== DEBUG: aiFormData updated ===')
    console.log('aiFormData:', aiFormData)
    console.log('aiFormData type:', typeof aiFormData)
    console.log('aiFormData keys:', aiFormData ? Object.keys(aiFormData) : 'null')
  }, [aiFormData])

  // 選択された利用者の復元
  const restoreSelectedUser = async (userId: string) => {
    try {
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const updatedUser = await fetchUserDetails(userId, idToken)
      if (updatedUser) {
        // 強制的にdetailタブに設定
        setActiveTab('detail')
        
        setSelectedUser(updatedUser)
        setEditFormData({
          displayName: updatedUser.displayName,
          email: updatedUser.email,
          plan: updatedUser.plan,
          usage: updatedUser.usage,
          status: updatedUser.status,
          sns: updatedUser.sns || [],
          teamInfo: updatedUser.teamInfo || null,
          aiProfiles: updatedUser.aiProfiles || {}
        })
        
        // AI設定の初期化を修正
        if (updatedUser.aiProfiles) {
          setAiFormData(updatedUser.aiProfiles)
        } else {
          // aiProfilesが存在しない場合は、選択されたSNSに基づいて初期化
          const initialAiProfiles: any = {}
          if (updatedUser.sns && Array.isArray(updatedUser.sns)) {
            updatedUser.sns.forEach((sns: string) => {
              initialAiProfiles[sns] = {
                businessType: '',
                targetAudience: '',
                contentStrategy: '',
                painPoints: '',
                teamStructure: '',
                goals: ''
              }
            })
          }
          setAiFormData(initialAiProfiles)
        }
      }
    } catch (error) {
      console.error('利用者情報の復元に失敗:', error)
    }
  }

  // 利用者選択
  const handleUserSelect = (user: any) => {
    setSelectedUser(user)
    setEditFormData({
      displayName: user.displayName,
      email: user.email,
      plan: user.plan,
      usage: user.usage,
      status: user.status,
      sns: user.sns || [],
      teamInfo: user.teamInfo || null,
      aiProfiles: user.aiProfiles || {}
    })
    
    // AI設定の初期化を修正
    if (user.aiProfiles) {
      setAiFormData(user.aiProfiles)
    } else {
      // aiProfilesが存在しない場合は、選択されたSNSに基づいて初期化
      const initialAiProfiles: any = {}
      if (user.sns && Array.isArray(user.sns)) {
        user.sns.forEach((sns: string) => {
          initialAiProfiles[sns] = {
            businessType: '',
            targetAudience: '',
            contentStrategy: '',
            painPoints: '',
            teamStructure: '',
            goals: ''
          }
        })
      }
      setAiFormData(initialAiProfiles)
    }
    
    setIsEditing(false)
    setEditError('')
    setEditSuccess('')
    
    // URLパラメータを更新して状態を永続化
    const params = new URLSearchParams(searchParams.toString())
    params.set('userId', user.uid)
    params.set('tab', 'detail')
    router.replace(`?${params.toString()}`)
  }

  // 編集開始
  const handleEdit = () => {
    setIsEditing(true)
    setEditError('')
    setEditSuccess('')
  }

  // 編集キャンセル
  const handleCancelEdit = () => {
    if (selectedUser) {
      setEditFormData({
        displayName: selectedUser.displayName,
        email: selectedUser.email,
        plan: selectedUser.plan,
        usage: selectedUser.usage,
        status: selectedUser.status,
        sns: selectedUser.sns || [],
        teamInfo: selectedUser.teamInfo || null,
        aiProfiles: selectedUser.aiProfiles || {}
      })
    }
    setIsEditing(false)
    setEditError('')
    setEditSuccess('')
  }

  // 編集保存
  const handleSaveEdit = async () => {
    if (!selectedUser) return

    setEditLoading(true)
    setEditError('')
    setEditSuccess('')

    try {
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      // デバッグ用ログ
      console.log('更新データ:', editFormData)
      
      const response = await fetch('/api/admin/update-user', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          idToken,
          userId: selectedUser.uid,
          updateData: editFormData
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || '利用者情報の更新に失敗しました')
      }

      setEditSuccess('利用者情報が正常に更新されました')
      setIsEditing(false)
      
      // 選択されたユーザーの詳細を再取得して表示を更新
      const updatedUser = await fetchUserDetails(selectedUser.uid, idToken)
      if (updatedUser) {
        setSelectedUser(updatedUser)
        setEditFormData({
          displayName: updatedUser.displayName,
          email: updatedUser.email,
          plan: updatedUser.plan,
          usage: updatedUser.usage,
          status: updatedUser.status,
          sns: updatedUser.sns || [],
          teamInfo: updatedUser.teamInfo || null,
          aiProfiles: updatedUser.aiProfiles || {}
        })
      }
      
      // 利用者一覧を更新
      if (activeTab === 'list') {
        fetchUsers()
      }

    } catch (err: any) {
      setEditError(err.message || '利用者情報の更新に失敗しました')
    } finally {
      setEditLoading(false)
    }
  }

  // 編集フォームの入力変更
  const handleEditInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    if (name === 'teamName' || name === 'teamSize') {
      setEditFormData((prev: any) => ({
        ...prev,
        teamInfo: {
          teamName: name === 'teamName' ? value : (prev.teamInfo?.teamName || ''),
          teamSize: name === 'teamSize' ? parseInt(value) : (prev.teamInfo?.teamSize || 0)
        }
      }))
    } else {
      setEditFormData((prev: any) => ({
        ...prev,
        [name]: value
      }))
    }
  }

  // 編集フォーム用のSNS変更ハンドラー
  const handleEditSNSChange = (sns: 'instagram' | 'x' | 'tiktok' | 'youtube', checked: boolean) => {
    if (checked) {
      if (editFormData.sns?.length >= 4) {
        setEditError('SNSは最大4つまで選択できます')
        return
      }
      setEditFormData((prev: any) => ({
        ...prev,
        sns: [...(prev.sns || []), sns],
        aiProfiles: {
          ...prev.aiProfiles,
          [sns]: prev.aiProfiles?.[sns] || selectedUser?.aiProfiles?.[sns] || {
            businessType: '',
            targetAudience: '',
            contentStrategy: '',
            painPoints: '',
            teamStructure: '',
            goals: ''
          }
        }
      }))
    } else {
      setEditFormData((prev: any) => {
        const newAiProfiles = { ...prev.aiProfiles }
        delete newAiProfiles[sns] // undefined ではなく完全に削除
        
        return {
          ...prev,
          sns: (prev.sns || []).filter((s: string) => s !== sns),
          aiProfiles: newAiProfiles
        }
      })
    }
    setEditError('')
  }

  // AI設定編集開始
  const handleEditAI = () => {
    if (selectedUser?.aiProfiles) {
      setAiFormData(selectedUser.aiProfiles)
    }
    setIsEditingAI(true)
    setAiEditError('')
    setAiEditSuccess('')
  }

  // AI設定編集キャンセル
  const handleCancelAIEdit = () => {
    if (selectedUser?.aiProfiles) {
      setAiFormData(selectedUser.aiProfiles)
    }
    setIsEditingAI(false)
    setAiEditError('')
    setAiEditSuccess('')
  }

  // AI設定編集保存
  const handleSaveAIEdit = async () => {
    if (!selectedUser) return

    setAiEditLoading(true)
    setAiEditError('')
    setAiEditSuccess('')

    try {
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const response = await fetch('/api/admin/update-user-ai', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          userId: selectedUser.uid,
          aiProfiles: aiFormData
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'AI設定の更新に失敗しました')
      }

      setAiEditSuccess('AI設定が正常に更新されました')
      setIsEditingAI(false)
      
      // 選択された利用者のデータを最新の状態に更新
      setSelectedUser((prev: any) => ({
        ...prev,
        aiProfiles: aiFormData
      }))
      
      // 利用者一覧を更新
      if (activeTab === 'list') {
        fetchUsers()
      }

    } catch (err: any) {
      setAiEditError(err.message || 'AI設定の更新に失敗しました')
    } finally {
      setAiEditLoading(false)
    }
  }

  // AI設定フォームの入力変更
  const handleAIInputChange = (sns: string, field: string, value: string) => {
    setAiFormData((prev: any) => ({
      ...prev,
      [sns]: {
        ...prev[sns],
        [field]: value
      }
    }))
  }

  // 利用者詳細取得
  const fetchUserDetails = async (userId: string, idToken: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('利用者詳細の取得に失敗しました')
      }

      const result = await response.json()
      return result.user
    } catch (error) {
      console.error('利用者詳細取得エラー:', error)
      return null
    }
  }

  // AI設定初期化
  const handleFixAIProfiles = async () => {
    if (!selectedUser) return

    try {
      const idToken = await user?.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      const response = await fetch('/api/admin/fix-user-ai-profiles', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        }
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.message || 'AI設定の初期化に失敗しました')
      }

      // 成功メッセージを表示
      setAiEditSuccess('AI設定が初期化されました。')
      
      // 選択された利用者のデータを最新の状態に更新
      const updatedUser = await fetchUserDetails(selectedUser.uid, idToken)
      if (updatedUser) {
        setSelectedUser(updatedUser)
        setAiFormData(updatedUser.aiProfiles || {})
      }
      
      // 利用者一覧を更新
      if (activeTab === 'list') {
        fetchUsers()
      }

    } catch (err: any) {
      setAiEditError(err.message || 'AI設定の初期化に失敗しました')
    }
  }

  return (
    <ProtectedRoute>
      <AdminLayout title="利用者管理">
        <div className="max-w-7xl mx-auto">
          {/* タブナビゲーション */}
          <div className="mb-6">
            <div className="border-b border-gray-200 dark:border-gray-700">
              <nav className="-mb-px flex space-x-8">
                                   <button
                     onClick={() => {
                       setActiveTab('register')
                       const params = new URLSearchParams(searchParams.toString())
                       params.set('tab', 'register')
                       params.delete('userId')
                       router.replace(`?${params.toString()}`)
                     }}
                      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                        activeTab === 'register'
                          ? 'border-red-500 text-red-600 dark:text-red-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                      }`}
                                        >
                     利用者作成
                   </button>
                   <button
                     onClick={() => {
                       setActiveTab('list')
                       const params = new URLSearchParams(searchParams.toString())
                       params.set('tab', 'list')
                       params.delete('userId')
                       router.replace(`?${params.toString()}`)
                     }}
                      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                        activeTab === 'list'
                          ? 'border-red-500 text-red-600 dark:text-red-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                      }`}
                   >
                     利用者一覧
                   </button>
                   <button
                     onClick={() => {
                       setActiveTab('teams')
                       const params = new URLSearchParams(searchParams.toString())
                       params.set('tab', 'teams')
                       params.delete('userId')
                       router.replace(`?${params.toString()}`)
                     }}
                      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                        activeTab === 'teams'
                          ? 'border-red-500 text-red-600 dark:text-red-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                      }`}
                   >
                     チーム管理
                   </button>
                   <button
                     onClick={() => {
                       setActiveTab('detail')
                       const params = new URLSearchParams(searchParams.toString())
                       params.set('tab', 'detail')
                       if (selectedUser) {
                         params.set('userId', selectedUser.uid)
                       }
                       router.replace(`?${params.toString()}`)
                     }}
                      className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors duration-200 ${
                        activeTab === 'detail'
                          ? 'border-red-500 text-red-600 dark:text-red-400'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                      }`}
                   >
                     詳細・編集
                   </button>
              </nav>
            </div>
          </div>

          {/* タブコンテンツ */}
          {activeTab === 'register' && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
            <div className="mb-8">
              <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent mb-2">
                利用者作成・管理
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                新しい利用者アカウントを作成し、SNS別のAI設定を行います。ランダムパスワードが生成され、すぐにログインできます。
              </p>
            </div>

            {/* 成功メッセージ */}
            {success && (
              <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-green-800 whitespace-pre-line">{success}</p>
                  </div>
                </div>
              </div>
            )}

            {/* エラーメッセージ */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-8">
              {/* 基本情報 */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">基本情報</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      メールアドレス *
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={formData.email || ''}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                      placeholder="user@example.com"
                    />
                  </div>

                  <div>
                    <label htmlFor="displayName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      表示名 *
                    </label>
                    <input
                      id="displayName"
                      name="displayName"
                      type="text"
                      required
                      value={formData.displayName || ''}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                      placeholder="田中太郎"
                    />
                  </div>
                </div>
              </div>

              {/* 利用形態 */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">利用形態</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="plan" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      プラン *
                    </label>
                    <select
                      id="plan"
                      name="plan"
                      required
                      value={formData.plan || ''}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    >
                      <option value="trial">14日間トライアル</option>
                      <option value="annual">1年本契約</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="usage" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      利用形態 *
                    </label>
                    <select
                      id="usage"
                      name="usage"
                      required
                      value={formData.usage || ''}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                    >
                      <option value="solo">ソロ利用</option>
                      <option value="team">チーム利用</option>
                    </select>
                  </div>

                  {/* チーム情報（チーム利用の場合） */}
                  {formData.usage === 'team' && (
                    <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="teamName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          チーム名 *
                        </label>
                        <input
                          id="teamName"
                          name="teamName"
                          type="text"
                          required
                          value={formData.teamInfo?.teamName || ''}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                          placeholder="マーケティングチーム"
                        />
                      </div>

                      <div>
                        <label htmlFor="teamSize" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          チーム人数 *
                        </label>
                        <input
                          id="teamSize"
                          name="teamSize"
                          type="number"
                          min="2"
                          max="50"
                          required
                          value={formData.teamInfo?.teamSize || ''}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white transition-colors duration-200"
                          placeholder="5"
                        />
                      </div>

                      {/* 将来的な拡張用（コメントアウト） */}
                      {/* <div className="col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          チームメンバー詳細
                        </label>
                        <div className="space-y-3">
                          {Array.from({ length: formData.teamInfo?.teamSize || 0 }, (_, i) => (
                            <div key={i} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              <input
                                type="email"
                                placeholder="メールアドレス"
                                className="px-3 py-2 border border-gray-300 rounded-lg"
                              />
                              <input
                                type="text"
                                placeholder="表示名"
                                className="px-3 py-2 border border-gray-300 rounded-lg"
                              />
                              <input
                                type="text"
                                placeholder="役職"
                                className="px-3 py-2 border border-gray-300 rounded-lg"
                              />
                            </div>
                          ))}
                        </div>
                      </div> */}
                    </div>
                  )}
                </div>
              </div>

              {/* SNS選択 */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  SNS選択（最大4つまで）*
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {SNS_OPTIONS.map((sns) => (
                    <label key={sns.value} className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.sns.includes(sns.value as any)}
                        onChange={(e) => handleSNSChange(sns.value as any, e.target.checked)}
                        className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded"
                      />
                      <div className={`w-8 h-8 ${sns.color} rounded-lg flex items-center justify-center text-white text-sm font-bold`}>
                        {sns.label.charAt(0)}
                      </div>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {sns.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* SNS別AI基本情報 */}
              {formData.sns.length > 0 && (
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    SNS別AI基本情報
                  </h2>
                  <div className="space-y-6">
                    {formData.sns.map((sns) => {
                      const snsLabel = SNS_OPTIONS.find(s => s.value === sns)?.label
                      const profile = formData.aiProfiles[sns]
                      
                      return (
                        <div key={sns} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                          <h3 className="text-md font-medium text-gray-900 dark:text-white mb-4">
                            {snsLabel} のAI設定
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                事業形態 *
                              </label>
                              <input
                                type="text"
                                value={profile?.businessType || ''}
                                onChange={(e) => handleAIProfileChange(sns, 'businessType', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                                placeholder="EC、サービス業、製造業など"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                ターゲット層 *
                              </label>
                              <input
                                type="text"
                                value={profile?.targetAudience || ''}
                                onChange={(e) => handleAIProfileChange(sns, 'targetAudience', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                                placeholder="20代女性、ビジネスパーソンなど"
                              />
                            </div>

                            <div className="md:col-span-2">
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                コンテンツ戦略 *
                              </label>
                              <textarea
                                value={profile?.contentStrategy || ''}
                                onChange={(e) => handleAIProfileChange(sns, 'contentStrategy', e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                                placeholder="どのようなコンテンツを発信したいか、目標など"
                              />
                            </div>

                            <div className="md:col-span-2">
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                SNSでの悩み・課題
                              </label>
                              <textarea
                                value={profile?.painPoints || ''}
                                onChange={(e) => handleAIProfileChange(sns, 'painPoints', e.target.value)}
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                                placeholder="フォロワーが増えない、エンゲージメントが低いなど"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                運用体制
                              </label>
                              <input
                                type="text"
                                value={profile?.teamStructure || ''}
                                onChange={(e) => handleAIProfileChange(sns, 'teamStructure', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                                placeholder="1人、2-3人、5人以上など"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                目標・KPI
                              </label>
                              <input
                                type="text"
                                value={profile?.goals || ''}
                                onChange={(e) => handleAIProfileChange(sns, 'goals', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white"
                                placeholder="フォロワー1万人、売上向上など"
                              />
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* 送信ボタン */}
              <div className="flex justify-center">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-8 py-3 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {isLoading ? (
                    <div className="flex items-center">
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      作成中...
                    </div>
                  ) : (
                    'ユーザーを作成'
                  )}
                </button>
              </div>
            </form>
          </div>
          )}

          {/* 利用者一覧タブ */}
          {activeTab === 'list' && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
              <div className="mb-6">
                <h2 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">利用者一覧</h2>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                  登録された利用者の一覧と管理ができます
                </p>
              </div>

              {/* フィルター */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-6">
                <div className="flex items-center space-x-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      ステータス
                    </label>
                    <select
                      value={filters.status || ''}
                      onChange={(e) => handleFilterChange('status', e.target.value)}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-600 dark:text-white"
                    >
                      <option value="all">すべて</option>
                      <option value="active">アクティブ</option>
                      <option value="inactive">非アクティブ</option>
                      <option value="suspended">停止中</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      プラン
                    </label>
                    <select
                      value={filters.plan || ''}
                      onChange={(e) => handleFilterChange('plan', e.target.value)}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-600 dark:text-white"
                    >
                      <option value="all">すべて</option>
                      <option value="trial">トライアル</option>
                      <option value="annual">年額プラン</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      利用形態
                    </label>
                    <select
                      value={filters.usage || ''}
                      onChange={(e) => handleFilterChange('usage', e.target.value)}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-600 dark:text-white"
                    >
                      <option value="all">すべて</option>
                      <option value="solo">ソロ利用</option>
                      <option value="team">チーム利用</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* エラーメッセージ */}
              {userError && (
                <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm text-red-800">{userError}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* 利用者一覧テーブル */}
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          利用者情報
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          プラン・利用形態
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          ステータス
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          登録日
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                          最終ログイン
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {loadingUsers ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center">
                            <div className="flex items-center justify-center">
                              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                            </div>
                          </td>
                        </tr>
                      ) : users && users.length > 0 ? (
                        users.map((user: any) => (
                          <tr 
                            key={user.uid} 
                            className={`hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer ${
                              selectedUser?.uid === user.uid ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                            }`}
                            onClick={() => handleUserSelect(user)}
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="h-10 w-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                                  <span className="text-sm font-medium text-white">
                                    {user.displayName?.charAt(0)?.toUpperCase() || 'U'}
                                  </span>
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-medium text-gray-900 dark:text-white">
                                    {user.displayName}
                                  </div>
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {user.email}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="space-y-1">
                                <div className="text-sm text-gray-900 dark:text-white">
                                  {user.plan === 'trial' ? '14日間トライアル' : '1年本契約'}
                                </div>
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                  {user.usage === 'solo' ? 'ソロ利用' : 'チーム利用'}
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                user.status === 'active' 
                                  ? 'bg-green-100 text-green-800' 
                                  : user.status === 'inactive'
                                  ? 'bg-gray-100 text-gray-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {user.status === 'active' ? 'アクティブ' : user.status === 'inactive' ? '非アクティブ' : '停止中'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              {user.addedAt ? new Date(user.addedAt).toLocaleDateString('ja-JP') : '-'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                              {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('ja-JP') : '未ログイン'}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
                            利用者が登録されていません
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ページネーション */}
              {pagination && pagination.totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <div className="text-sm text-gray-700 dark:text-gray-300">
                    全 {pagination.total} 件中 {((pagination.page - 1) * pagination.limit) + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)} 件
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page <= 1}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      前へ
                    </button>
                    <span className="px-3 py-2 text-sm text-gray-700 dark:text-gray-300">
                      {pagination.page} / {pagination.totalPages}
                    </span>
                    <button
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page >= pagination.totalPages}
                      className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      次へ
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 詳細・編集タブ */}
          {activeTab === 'detail' && (
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-8">
              <div className="mb-6">
                <h2 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">詳細・編集</h2>
                <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                  利用者の詳細情報の表示と編集ができます
                </p>
              </div>

              {!selectedUser ? (
                <div className="text-center py-12">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                    利用者一覧タブで利用者を選択してください
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* 成功メッセージ */}
                  {editSuccess && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <p className="text-sm text-green-800">{editSuccess}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* エラーメッセージ */}
                  {editError && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                          </svg>
                        </div>
                        <div className="ml-3">
                          <p className="text-sm text-red-800">{editError}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 選択された利用者情報 */}
                  <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                        選択された利用者: {selectedUser.displayName}
                      </h3>
                      <div className="flex space-x-2">
                        {!isEditing ? (
                          <button
                            onClick={handleEdit}
                            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors duration-200"
                          >
                            編集
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={handleSaveEdit}
                              disabled={editLoading}
                              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                            >
                              {editLoading ? '保存中...' : '保存'}
                            </button>
                            <button
                              onClick={handleCancelEdit}
                              disabled={editLoading}
                              className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                            >
                              キャンセル
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* 基本情報 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          表示名
                        </label>
                        {isEditing ? (
                          <input
                            type="text"
                            name="displayName"
                            value={editFormData.displayName || ''}
                            onChange={handleEditInputChange}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                          />
                        ) : (
                          <p className="text-sm text-gray-900 dark:text-white">{selectedUser.displayName}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          メールアドレス
                        </label>
                        {isEditing ? (
                          <input
                            type="email"
                            name="email"
                            value={editFormData.email || ''}
                            onChange={handleEditInputChange}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                          />
                        ) : (
                          <p className="text-sm text-gray-900 dark:text-white">{selectedUser.email}</p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          プラン
                        </label>
                        {isEditing ? (
                          <select
                            name="plan"
                            value={editFormData.plan || ''}
                            onChange={handleEditInputChange}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="trial">14日間トライアル</option>
                            <option value="annual">1年本契約</option>
                          </select>
                        ) : (
                          <p className="text-sm text-gray-900 dark:text-white">
                            {selectedUser.plan === 'trial' ? '14日間トライアル' : '1年本契約'}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          利用形態
                        </label>
                        {isEditing ? (
                          <select
                            name="usage"
                            value={editFormData.usage || ''}
                            onChange={handleEditInputChange}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="solo">ソロ利用</option>
                            <option value="team">チーム利用</option>
                          </select>
                        ) : (
                          <p className="text-sm text-gray-900 dark:text-white">
                            {selectedUser.usage === 'solo' ? 'ソロ利用' : 'チーム利用'}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          ステータス
                        </label>
                        {isEditing ? (
                          <select
                            name="status"
                            value={editFormData.status || ''}
                            onChange={handleEditInputChange}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                          >
                            <option value="active">アクティブ</option>
                            <option value="inactive">非アクティブ</option>
                            <option value="suspended">停止中</option>
                          </select>
                        ) : (
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            selectedUser.status === 'active' 
                              ? 'bg-green-100 text-green-800' 
                              : selectedUser.status === 'inactive'
                              ? 'bg-gray-100 text-gray-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {selectedUser.status === 'active' ? 'アクティブ' : selectedUser.status === 'inactive' ? '非アクティブ' : '停止中'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* チーム情報（チーム利用の場合） */}
                    {selectedUser.usage === 'team' && (
                      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                        <h4 className="text-md font-medium text-gray-900 dark:text-white mb-3">チーム情報</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              チーム名
                            </label>
                            {isEditing ? (
                              <input
                                type="text"
                                name="teamName"
                                value={editFormData.teamInfo?.teamName || ''}
                                onChange={handleEditInputChange}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                              />
                            ) : (
                              <p className="text-sm text-gray-900 dark:text-white">{selectedUser.teamInfo?.teamName || '-'}</p>
                            )}
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              チーム人数
                            </label>
                            {isEditing ? (
                              <input
                                type="number"
                                name="teamSize"
                                value={editFormData.teamInfo?.teamSize || ''}
                                onChange={handleEditInputChange}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-600 dark:text-white"
                              />
                            ) : (
                              <p className="text-sm text-gray-900 dark:text-white">{selectedUser.teamInfo?.teamSize || '-'}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                                         {/* その他の情報 */}
                     <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                       <h4 className="text-md font-medium text-gray-900 dark:text-white mb-3">その他の情報</h4>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div>
                           <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                             登録日
                           </label>
                           <p className="text-sm text-gray-900 dark:text-white">
                             {selectedUser.addedAt ? new Date(selectedUser.addedAt).toLocaleDateString('ja-JP') : '-'}
                           </p>
                         </div>

                         <div>
                           <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                             最終ログイン
                           </label>
                           <p className="text-sm text-gray-900 dark:text-white">
                             {selectedUser.lastLoginAt ? new Date(selectedUser.lastLoginAt).toLocaleDateString('ja-JP') : '未ログイン'}
                           </p>
                         </div>

                         <div>
                           <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                             UID
                           </label>
                           <p className="text-sm text-gray-500 dark:text-gray-400 font-mono">{selectedUser.uid}</p>
                         </div>
                       </div>
                     </div>

                     {/* SNS契約 */}
                     <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
                       <div className="flex items-center justify-between mb-4">
                         <h4 className="text-lg font-medium text-gray-900 dark:text-white">SNS契約</h4>
                       </div>
                       
                       {isEditing ? (
                         <div className="space-y-4">
                           <p className="text-sm text-gray-600 dark:text-gray-400">利用可能なSNSを選択してください（最大4つまで）</p>
                           <div className="grid grid-cols-2 gap-4">
                             {SNS_OPTIONS.map((sns) => (
                               <label key={sns.value} className="flex items-center space-x-3 p-3 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
                                 <input
                                   type="checkbox"
                                   checked={editFormData.sns?.includes(sns.value) || false}
                                   onChange={(e) => handleEditSNSChange(sns.value as any, e.target.checked)}
                                   className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                                 />
                                 <div className={`w-6 h-6 ${sns.color} rounded flex items-center justify-center`}>
                                   <span className="text-white text-xs font-bold">
                                     {sns.label.charAt(0)}
                                   </span>
                                 </div>
                                 <span className="text-sm font-medium text-gray-900 dark:text-white">
                                   {sns.label}
                                 </span>
                               </label>
                             ))}
                           </div>
                           {editError && editError.includes('SNS') && (
                             <p className="text-red-600 dark:text-red-400 text-sm">{editError}</p>
                           )}
                         </div>
                       ) : (
                         <div className="flex flex-wrap gap-2">
                           {selectedUser.sns && selectedUser.sns.length > 0 ? (
                             selectedUser.sns.map((sns: string) => {
                               const snsOption = SNS_OPTIONS.find(opt => opt.value === sns)
                               return (
                                 <span key={sns} className="inline-flex items-center space-x-2 px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-full text-sm">
                                   <div className={`w-4 h-4 ${snsOption?.color} rounded flex items-center justify-center`}>
                                     <span className="text-white text-xs font-bold">
                                       {snsOption?.label.charAt(0)}
                                     </span>
                                   </div>
                                   <span>{snsOption?.label}</span>
                                 </span>
                               )
                             })
                           ) : (
                             <p className="text-sm text-gray-500 dark:text-gray-400">SNSが選択されていません</p>
                           )}
                         </div>
                       )}
                     </div>

                     {/* AI設定 */}
                     {selectedUser.sns && selectedUser.sns.length > 0 && (
                       <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
                         <div className="flex items-center justify-between mb-4">
                           <h4 className="text-lg font-medium text-gray-900 dark:text-white">AI設定</h4>
                           <div className="flex space-x-2">
                             {!isEditingAI ? (
                               <>
                                 <button
                                   onClick={handleEditAI}
                                   className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm font-medium transition-colors duration-200"
                                 >
                                   AI設定編集
                                 </button>
                                 {(!selectedUser.aiProfiles || Object.keys(selectedUser.aiProfiles).length === 0) && (
                                   <button
                                     onClick={handleFixAIProfiles}
                                     className="px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg text-sm font-medium transition-colors duration-200"
                                   >
                                     AI設定初期化
                                   </button>
                                 )}
                               </>
                             ) : (
                               <>
                                 <button
                                   onClick={handleSaveAIEdit}
                                   disabled={aiEditLoading}
                                   className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                                 >
                                   {aiEditLoading ? '保存中...' : '保存'}
                                 </button>
                                 <button
                                   onClick={handleCancelAIEdit}
                                   disabled={aiEditLoading}
                                   className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
                                 >
                                   キャンセル
                                 </button>
                               </>
                             )}
                           </div>
                         </div>

                         {/* AI設定成功メッセージ */}
                         {aiEditSuccess && (
                           <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-4">
                             <div className="flex">
                               <div className="flex-shrink-0">
                                 <svg className="h-5 w-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                                   <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                 </svg>
                               </div>
                               <div className="ml-3">
                                 <p className="text-sm text-green-800">{aiEditSuccess}</p>
                               </div>
                             </div>
                           </div>
                         )}

                         {/* AI設定エラーメッセージ */}
                         {aiEditError && (
                           <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
                             <div className="flex">
                               <div className="flex-shrink-0">
                                 <svg className="h-5 w-5 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                                   <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                 </svg>
                               </div>
                               <div className="ml-3">
                                 <p className="text-sm text-red-800">{aiEditError}</p>
                               </div>
                             </div>
                           </div>
                         )}

                         <div className="space-y-6">
                           {selectedUser.sns.map((sns: string) => {
                             const snsLabel = {
                               instagram: 'Instagram',
                               x: 'X (Twitter)',
                               tiktok: 'TikTok',
                               youtube: 'YouTube'
                             }[sns]
                             
                             const aiProfile = selectedUser.aiProfiles?.[sns] || {}
                             
                             return (
                               <div key={sns} className="bg-white dark:bg-gray-600 rounded-lg p-4 border border-gray-200 dark:border-gray-500">
                                 <h5 className="text-md font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                                   <span className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg flex items-center justify-center mr-2">
                                     <span className="text-xs text-white font-bold">{sns.charAt(0).toUpperCase()}</span>
                                   </span>
                                   {snsLabel} AI設定
                                 </h5>
                                 
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                   <div>
                                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                       事業形態
                                     </label>
                                     {isEditingAI ? (
                                       <input
                                         type="text"
                                         value={aiFormData[sns]?.businessType || ''}
                                         onChange={(e) => handleAIInputChange(sns, 'businessType', e.target.value)}
                                         placeholder="例：美容院、ECサイト、飲食店"
                                         className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                                       />
                                     ) : (
                                       <p className="text-sm text-gray-900 dark:text-white">
                                         {aiProfile.businessType || '-'}
                                       </p>
                                     )}
                                   </div>

                                   <div>
                                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                       ターゲット層
                                     </label>
                                     {isEditingAI ? (
                                       <input
                                         type="text"
                                         value={aiFormData[sns]?.targetAudience || ''}
                                         onChange={(e) => handleAIInputChange(sns, 'targetAudience', e.target.value)}
                                         placeholder="例：20-30代女性、ビジネスパーソン"
                                         className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                                       />
                                     ) : (
                                       <p className="text-sm text-gray-900 dark:text-white">
                                         {aiProfile.targetAudience || '-'}
                                       </p>
                                     )}
                                   </div>

                                   <div className="md:col-span-2">
                                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                       コンテンツ戦略
                                     </label>
                                     {isEditingAI ? (
                                       <textarea
                                         value={aiFormData[sns]?.contentStrategy || ''}
                                         onChange={(e) => handleAIInputChange(sns, 'contentStrategy', e.target.value)}
                                         placeholder="例：美容のコツ、お客様の声、スタッフ紹介"
                                         rows={3}
                                         className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                                       />
                                     ) : (
                                       <p className="text-sm text-gray-900 dark:text-white">
                                         {aiProfile.contentStrategy || '-'}
                                       </p>
                                     )}
                                   </div>

                                   <div className="md:col-span-2">
                                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                       課題・悩み
                                     </label>
                                     {isEditingAI ? (
                                       <textarea
                                         value={aiFormData[sns]?.painPoints || ''}
                                         onChange={(e) => handleAIInputChange(sns, 'painPoints', e.target.value)}
                                         placeholder="例：投稿ネタが尽きる、エンゲージメントが低い"
                                         rows={3}
                                         className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                                       />
                                     ) : (
                                       <p className="text-sm text-gray-900 dark:text-white">
                                         {aiProfile.painPoints || '-'}
                                       </p>
                                     )}
                                   </div>

                                   <div>
                                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                       チーム体制
                                     </label>
                                     {isEditingAI ? (
                                       <input
                                         type="text"
                                         value={aiFormData[sns]?.teamStructure || ''}
                                         onChange={(e) => handleAIInputChange(sns, 'teamStructure', e.target.value)}
                                         placeholder="例：1人、2-3人、5人以上"
                                         className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                                       />
                                     ) : (
                                       <p className="text-sm text-gray-900 dark:text-white">
                                         {aiProfile.teamStructure || '-'}
                                       </p>
                                     )}
                                   </div>

                                   <div>
                                     <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                       目標・KPI
                                     </label>
                                     {isEditingAI ? (
                                       <input
                                         type="text"
                                         value={aiFormData[sns]?.goals || ''}
                                         onChange={(e) => handleAIInputChange(sns, 'goals', e.target.value)}
                                         placeholder="例：フォロワー1000人、月間エンゲージメント率5%"
                                         className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 dark:bg-gray-600 dark:text-white"
                                       />
                                     ) : (
                                       <p className="text-sm text-gray-900 dark:text-white">
                                         {aiProfile.goals || '-'}
                                       </p>
                                     )}
                                   </div>
                                 </div>
                               </div>
                             )
                           })}
                         </div>
                       </div>
                     )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* チーム管理タブ */}
          {activeTab === 'teams' && (
            <div className="space-y-6">
              <TeamManagement
                onTeamSelect={setSelectedTeam}
                onAccessTool={(team) => {
                  setSelectedTeam(team)
                  setShowAdminAccess(true)
                }}
                onInviteMember={(team) => {
                  setSelectedTeam(team)
                  setShowTeamInvite(true)
                }}
              />
            </div>
          )}
        </div>

        {/* 運営側ツールアクセスモーダル */}
        {showAdminAccess && selectedTeam && (
          <AdminToolAccess
            team={selectedTeam}
            onClose={() => {
              setShowAdminAccess(false)
              setSelectedTeam(null)
            }}
          />
        )}

        {/* チームメンバー招待モーダル */}
        {showTeamInvite && selectedTeam && (
          <TeamInviteModal
            team={selectedTeam}
            onClose={() => {
              setShowTeamInvite(false)
              setSelectedTeam(null)
            }}
          />
        )}
      </AdminLayout>
    </ProtectedRoute>
  )
}
