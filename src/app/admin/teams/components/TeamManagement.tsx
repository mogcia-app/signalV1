'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'

interface TeamMember {
  uid: string
  email: string
  displayName: string
  role: 'owner' | 'admin' | 'member'
  status: 'active' | 'pending' | 'suspended'
  joinedAt: Date
  lastLoginAt?: Date
}

interface Team {
  teamId: string
  teamName: string
  owner: {
    uid: string
    email: string
    displayName: string
  }
  members: TeamMember[]
  plan: 'trial' | 'annual'
  sns: string[]
  createdAt: Date
  status: 'active' | 'suspended'
}

interface TeamManagementProps {
  onTeamSelect: (team: Team) => void
  onAccessTool: (team: Team) => void
  onInviteMember: (team: Team) => void
}

export default function TeamManagement({ onTeamSelect, onAccessTool, onInviteMember }: TeamManagementProps) {
  const { user } = useAuth()
  const [teams, setTeams] = useState<Team[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null)
  const [deletingUser, setDeletingUser] = useState<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{
    userId: string
    userName: string
    teamId: string
  } | null>(null)

  // ユーザー削除関数
  const deleteUser = async (userId: string, teamId: string) => {
    try {
      setDeletingUser(userId)
      console.log('🔍 ユーザー削除開始:', { userId, teamId })
      
      if (!user) {
        throw new Error('認証が必要です')
      }
      
      const idToken = await user.getIdToken()
      
      const response = await fetch('/api/admin/teams/delete-user', {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ userId, teamId })
      })
      
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'ユーザー削除に失敗しました')
      }
      
      const result = await response.json()
      console.log('✅ ユーザー削除成功:', result)
      
      // チーム一覧を再取得
      await fetchTeams()
      
      // 選択中のチームを更新
      if (selectedTeam && selectedTeam.teamId === teamId) {
        const updatedTeam = teams.find(t => t.teamId === teamId)
        if (updatedTeam) {
          setSelectedTeam(updatedTeam)
        }
      }
      
      setShowDeleteConfirm(null)
      
    } catch (error: any) {
      console.error('❌ ユーザー削除エラー:', error)
      setError(error.message || 'ユーザー削除に失敗しました')
    } finally {
      setDeletingUser(null)
    }
  }

  // チーム一覧を取得
  const fetchTeams = async () => {
    try {
      setLoading(true)
      setError('')
      
      if (!user) {
        throw new Error('ユーザーがログインしていません')
      }

      const idToken = await user.getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }

      console.log('Fetching teams with token:', idToken.substring(0, 20) + '...')

      const response = await fetch('/api/admin/teams', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      console.log('Teams API response status:', response.status)

      if (!response.ok) {
        const errorData = await response.json()
        console.error('Teams API error:', errorData)
        throw new Error(`チーム一覧の取得に失敗しました: ${errorData.error || 'Unknown error'}`)
      }

      const result = await response.json()
      console.log('Teams API result:', result)
      setTeams(result.teams || [])
    } catch (err: any) {
      console.error('Fetch teams error:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }


  useEffect(() => {
    if (user) {
      console.log('Current user:', {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName
      })
      fetchTeams()
    }
  }, [user])

  const handleTeamSelect = (team: Team) => {
    setSelectedTeam(team)
    onTeamSelect(team)
  }

  const handleAccessTool = (team: Team) => {
    onAccessTool(team)
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      active: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      suspended: 'bg-red-100 text-red-800'
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status as keyof typeof styles]}`}>
        {status === 'active' ? 'アクティブ' : status === 'pending' ? '保留中' : '停止中'}
      </span>
    )
  }

  const getRoleBadge = (role: string) => {
    const styles = {
      owner: 'bg-purple-100 text-purple-800',
      admin: 'bg-blue-100 text-blue-800',
      member: 'bg-gray-100 text-gray-800'
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[role as keyof typeof styles]}`}>
        {role === 'owner' ? 'オーナー' : role === 'admin' ? '管理者' : 'メンバー'}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">チーム一覧を読み込み中...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <p className="text-red-800 mb-3">{error}</p>
        {error.includes('Admin access required') && (
          <div className="mb-3">
            <p className="text-sm text-red-700 mb-2">
              管理者権限が設定されていません。管理者追加ページで管理者権限を設定してください。
            </p>
            <a
              href="/admin/add-admin"
              className="inline-block px-4 py-2 bg-red-600 text-white text-sm rounded-md hover:bg-red-700 mr-2"
            >
              管理者追加ページへ
            </a>
          </div>
        )}
        <button
          onClick={fetchTeams}
          className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
        >
          再試行
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">チーム管理</h2>
        <div className="text-sm text-gray-500">
          {teams.length}チーム
        </div>
      </div>

      {teams.length === 0 ? (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-gray-400 text-2xl">👥</span>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">チームがありません</h3>
          <p className="text-gray-500">チーム利用のユーザーが登録されていません</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((team) => (
            <div
              key={team.teamId}
              className={`bg-white rounded-lg border-2 p-6 cursor-pointer transition-all duration-200 hover:shadow-lg ${
                selectedTeam?.teamId === team.teamId
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => handleTeamSelect(team)}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{team.teamName}</h3>
                  <p className="text-sm text-gray-500">{team.owner.displayName}</p>
                </div>
                {getStatusBadge(team.status)}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">メンバー数</span>
                  <span className="font-medium">{team.members.length}人</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">プラン</span>
                  <span className="font-medium">
                    {team.plan === 'trial' ? 'トライアル' : '年間契約'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">SNS</span>
                  <div className="flex space-x-1">
                    {team.sns.map((sns) => (
                      <span
                        key={sns}
                        className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs"
                      >
                        {sns}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t">
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleAccessTool(team)
                      }}
                      className="px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors"
                    >
                      ツールアクセス
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onInviteMember(team)
                      }}
                      className="px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700 transition-colors"
                    >
                      メンバー招待
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleTeamSelect(team)
                      }}
                      className="px-3 py-2 bg-gray-100 text-gray-700 text-sm rounded-md hover:bg-gray-200 transition-colors"
                    >
                      詳細
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedTeam && (
        <div className="mt-8 bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {selectedTeam.teamName} - メンバー一覧
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    メンバー
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    役割
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ステータス
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    最終ログイン
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    アクション
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {selectedTeam.members.map((member) => (
                  <tr key={member.uid}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {member.displayName}
                        </div>
                        <div className="text-sm text-gray-500">{member.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getRoleBadge(member.role)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(member.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {member.lastLoginAt
                        ? new Date(member.lastLoginAt).toLocaleDateString('ja-JP')
                        : '未ログイン'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {member.role !== 'owner' && (
                        <button
                          onClick={() => setShowDeleteConfirm({
                            userId: member.uid,
                            userName: member.displayName,
                            teamId: selectedTeam.teamId
                          })}
                          disabled={deletingUser === member.uid}
                          className="text-red-600 hover:text-red-900 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {deletingUser === member.uid ? '削除中...' : '削除'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 削除確認モーダル */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div className="flex items-center mb-4">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-medium text-gray-900">ユーザーを削除しますか？</h3>
              </div>
            </div>
            
            <div className="mb-6">
              <p className="text-sm text-gray-500 mb-2">
                以下のユーザーを削除しようとしています：
              </p>
              <div className="bg-gray-50 rounded-md p-3">
                <p className="font-medium text-gray-900">{showDeleteConfirm.userName}</p>
                <p className="text-sm text-gray-500">この操作は取り消せません</p>
              </div>
            </div>
            
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                キャンセル
              </button>
              <button
                onClick={() => deleteUser(showDeleteConfirm.userId, showDeleteConfirm.teamId)}
                disabled={deletingUser === showDeleteConfirm.userId}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deletingUser === showDeleteConfirm.userId ? '削除中...' : '削除する'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
