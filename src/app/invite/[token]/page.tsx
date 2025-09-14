'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
// （任意）もし “ログイン中ならサインアウト” したい場合は以下を使う
// import { auth } from '@/lib/firebase'

interface InviteData {
  email: string
  displayName: string
  plan: string
  usage: string
  sns: string[]
  tempPassword: string
  teamInfo?: { 
    teamName: string
    teamSize: number
    teamId: string
    role: string
  }
  expiresAt: string
}

export default function InvitePage() {
  const params = useParams()
  const router = useRouter()
  const token = params.token as string

  const [inviteData, setInviteData] = useState<InviteData | null>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [isValidating, setIsValidating] = useState(true)

  useEffect(() => {
    if (token) validateInvite()
    // （任意）招待受理は未ログインが前提にしたい場合はサインアウト
    // auth.signOut().catch(() => {})
  }, [token])

  const validateInvite = async () => {
    setIsValidating(true)
    setError('')
    try {
      // ✅ ダミーではなくサーバーAPIから取得
      const res = await fetch(`/api/invite/${token}`, { cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data?.error || '招待リンクが無効です')
      }
      setInviteData(data as InviteData)
      // 一時パスワードを事前入力
      if (data.tempPassword) {
        setPassword(data.tempPassword)
        setConfirmPassword(data.tempPassword)
      }
    } catch (err: any) {
      setInviteData(null)
      setError(err.message || '招待リンクが無効です')
    } finally {
      setIsValidating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      if (password.length < 8) throw new Error('パスワードは8文字以上で入力してください')
      if (password !== confirmPassword) throw new Error('パスワードが一致しません')

      // ✅ 受理APIはトークン付きのルートに
      const res = await fetch(`/api/invite/${token}/accept`, {
        method: 'POST',
        // ここはフォームPOSTでもOK。API側の実装に合わせて。
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // サーバ側で token と招待レコード email の一致を検証すること
          password,
        }),
      })
      const result = await res.json()
      if (!res.ok) throw new Error(result?.message || 'アカウント登録に失敗しました')

      setSuccess('アカウント登録が完了しました！ログインページに移動します…')
      setTimeout(() => router.push('/tool/login'), 1500)
    } catch (err: any) {
      setError(err.message || 'アカウント登録に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  if (isValidating) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600">招待リンクを確認中...</p>
        </div>
      </div>
    )
  }

  if (error && !inviteData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">エラー</h3>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!inviteData) return null

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div>
          <div className="mx-auto h-12 w-12 bg-blue-600 rounded-full flex items-center justify-center">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">アカウント登録</h2>
          <p className="mt-2 text-center text-sm text-gray-600">パスワードを設定してアカウントを有効化してください</p>
        </div>

        {success ? (
          <div className="bg-green-50 border border-green-200 rounded-md p-4">
            <p className="text-sm font-medium text-green-800">{success}</p>
          </div>
        ) : (
          <>
            {/* ✅ APIから受けた email を表示（読み取り専用） */}
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4 text-sm text-blue-800">
              <p><strong>メールアドレス:</strong> {inviteData.email}</p>
              <p><strong>表示名:</strong> {inviteData.displayName}</p>
              <p><strong>プラン:</strong> {inviteData.plan === 'trial' ? '14日間トライアル' : '1年本契約'}</p>
              <p><strong>利用形態:</strong> {inviteData.usage === 'solo' ? 'ソロ利用' : 'チーム利用'}</p>
              {inviteData.usage === 'team' && inviteData.teamInfo && (
                <p><strong>チーム名:</strong> {inviteData.teamInfo.teamName}</p>
              )}
              <p><strong>選択SNS:</strong> {inviteData.sns.join(', ')}</p>
            </div>

            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700">パスワード</label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    required
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="8文字以上で入力してください"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">パスワード（確認）</label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    required
                    className="mt-1 block w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    placeholder="パスワードを再入力してください"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-md p-4">
                  <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
              )}

              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2 px-4 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                >
                  {isLoading ? '登録中...' : 'アカウントを有効化'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}