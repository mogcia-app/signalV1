'use client'

import React, { useState, useEffect } from 'react'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import { auth } from '@/lib/firebase'

interface TeamMember {
  uid: string
  email: string
  displayName: string
  role: 'admin' | 'member'
  joinedAt: string
  lastLoginAt?: string
  isCurrentUser: boolean
}

export default function TeamMembers() {
  const { user, userInfo } = useToolAuth()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (userInfo?.usage === 'team') {
      fetchTeamMembers()
    } else {
      setLoading(false)
    }
  }, [userInfo])

  const fetchTeamMembers = async () => {
    try {
      const firebaseUser = auth.currentUser
      if (!firebaseUser) {
        console.log('No Firebase user found')
        setError('ログインが必要です')
        setLoading(false)
        return
      }

      console.log('Firebase user found:', firebaseUser.uid)
      const idToken = await firebaseUser.getIdToken()
      console.log('ID token length:', idToken.length)
      console.log('ID token preview:', idToken.substring(0, 50) + '...')
      
      const response = await fetch('/api/tool/team-members', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })
      
      console.log('Response status:', response.status)
      console.log('Response headers:', Object.fromEntries(response.headers.entries()))

      if (response.ok) {
        const data = await response.json()
        setMembers(data.members || [])
      } else {
        let errorData
        try {
          errorData = await response.json()
        } catch (parseError) {
          errorData = { error: `HTTP ${response.status}: ${response.statusText}` }
        }
        console.error('Team members API error:', errorData)
        console.error('Response status:', response.status)
        console.error('Response headers:', Object.fromEntries(response.headers.entries()))
        console.error('Full error response:', JSON.stringify(errorData, null, 2))
        
        // 詳細なエラーメッセージを構築
        let errorMessage = `チームメンバーの取得に失敗しました: ${errorData.error || 'Unknown error'}`
        if (errorData.details) {
          errorMessage += `\n詳細: ${JSON.stringify(errorData.details, null, 2)}`
        }
        setError(errorMessage)
      }
    } catch (err) {
      console.error('Network error:', err)
      setError(`ネットワークエラーが発生しました: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  // ソロ利用の場合は何も表示しない
  if (userInfo?.usage !== 'team') {
    return null
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">チームメンバー</h3>
        <div className="flex items-center justify-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-3">チームメンバー</h3>
        <div className="text-center py-4">
          <p className="text-red-600 text-sm">{error}</p>
          <button
            onClick={fetchTeamMembers}
            className="mt-2 text-blue-600 hover:text-blue-800 text-sm"
          >
            再試行
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold text-gray-900">チームメンバー</h3>
        <span className="text-sm text-gray-500">{members.length}名</span>
      </div>

      {members.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-gray-500 text-sm">チームメンバーが見つかりません</p>
        </div>
      ) : (
        <div className="space-y-3">
          {members.map((member) => (
            <div
              key={member.uid}
              className={`flex items-center space-x-3 p-3 rounded-lg ${
                member.isCurrentUser 
                  ? 'bg-blue-50 border border-blue-200' 
                  : 'bg-gray-50 border border-gray-200'
              }`}
            >
              {/* アバター */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
                member.isCurrentUser 
                  ? 'bg-blue-600' 
                  : member.role === 'admin' 
                    ? 'bg-purple-600' 
                    : 'bg-gray-600'
              }`}>
                {member.displayName.charAt(0).toUpperCase()}
              </div>

              {/* メンバー情報 */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className={`text-sm font-medium truncate ${
                    member.isCurrentUser ? 'text-blue-900' : 'text-gray-900'
                  }`}>
                    {member.displayName}
                    {member.isCurrentUser && (
                      <span className="ml-2 text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                        あなた
                      </span>
                    )}
                  </p>
                  {member.role === 'admin' && (
                    <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full">
                      管理者
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">{member.email}</p>
                <div className="flex items-center space-x-2 mt-1">
                  <p className="text-xs text-gray-400">
                    参加: {new Date(member.joinedAt).toLocaleDateString('ja-JP')}
                  </p>
                  {member.lastLoginAt && (
                    <p className="text-xs text-gray-400">
                      最終ログイン: {new Date(member.lastLoginAt).toLocaleDateString('ja-JP')}
                    </p>
                  )}
                </div>
              </div>

              {/* オンライン状態（将来拡張用） */}
              <div className="flex-shrink-0">
                <div className={`w-3 h-3 rounded-full ${
                  member.lastLoginAt && 
                  new Date(member.lastLoginAt).getTime() > Date.now() - 24 * 60 * 60 * 1000
                    ? 'bg-green-400' 
                    : 'bg-gray-300'
                }`} title={
                  member.lastLoginAt && 
                  new Date(member.lastLoginAt).getTime() > Date.now() - 24 * 60 * 60 * 1000
                    ? '最近アクティブ' 
                    : 'オフライン'
                } />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* チーム情報 */}
      <div className="mt-4 pt-3 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <span>チーム名: {userInfo?.teamInfo?.teamName}</span>
          <span>プラン: {userInfo?.plan === 'trial' ? 'トライアル' : '年間契約'}</span>
        </div>
      </div>
    </div>
  )
}
