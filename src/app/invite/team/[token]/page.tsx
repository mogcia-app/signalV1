'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'

interface TeamInvite {
  teamName: string
  email: string
  displayName: string
  role: 'admin' | 'member'
  plan: string
  sns: string[]
  tempPassword: string
  expiresAt: string
}

export default function TeamInvitePage() {
  const params = useParams()
  const router = useRouter()
  const [invite, setInvite] = useState<TeamInvite | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    const fetchInvite = async () => {
      try {
        const response = await fetch(`/api/invite/team/${params.token}`)
        const data = await response.json()

        if (response.ok) {
          setInvite(data.invite)
          // 一時パスワードを事前入力
          if (data.invite.tempPassword) {
            setPassword(data.invite.tempPassword)
            setConfirmPassword(data.invite.tempPassword)
          }
        } else {
          setError(data.error || '招待情報の取得に失敗しました')
        }
      } catch (err) {
        setError('ネットワークエラーが発生しました')
      } finally {
        setLoading(false)
      }
    }

    if (params.token) {
      fetchInvite()
    }
  }, [params.token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      setError('パスワードが一致しません')
      return
    }

    if (password.length < 8) {
      setError('パスワードは8文字以上で入力してください')
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const response = await fetch(`/api/invite/team/${params.token}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
        // 3秒後にログインページにリダイレクト
        setTimeout(() => {
          router.push('/tool/login')
        }, 3000)
      } else {
        setError(data.error || 'アカウント作成に失敗しました')
      }
    } catch (err) {
      setError('ネットワークエラーが発生しました')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">招待情報を読み込み中...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-600 text-2xl">❌</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            招待エラー
          </h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => router.push('/tool/login')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            ログインページに戻る
          </button>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-green-600 text-2xl">✅</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            登録完了！
          </h3>
          <p className="text-gray-600 mb-4">
            {invite?.teamName}のチームメンバーとして登録が完了しました
          </p>
          <p className="text-sm text-gray-500">
            3秒後にログインページに移動します...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
            <span className="text-white text-2xl">👥</span>
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
            チーム招待
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {invite?.teamName}から招待されています
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow-xl rounded-lg border border-gray-200">
          {/* 招待情報 */}
          <div className="mb-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">招待情報</h3>
            <div className="space-y-1 text-sm text-blue-800">
              <p><strong>チーム名:</strong> {invite?.teamName}</p>
              <p><strong>メールアドレス:</strong> {invite?.email}</p>
              <p><strong>表示名:</strong> {invite?.displayName}</p>
              <p><strong>役割:</strong> {invite?.role === 'admin' ? '管理者' : 'メンバー'}</p>
              <p><strong>プラン:</strong> {invite?.plan === 'trial' ? 'トライアル' : '年間契約'}</p>
              <p><strong>利用可能SNS:</strong> {invite?.sns.join(', ')}</p>
            </div>
          </div>

          {/* 一時パスワード情報 */}
          {invite?.tempPassword && (
            <div className="mb-6 p-4 bg-green-50 rounded-lg">
              <h3 className="font-semibold text-green-900 mb-2">ログイン情報</h3>
              <div className="space-y-2 text-sm text-green-800">
                <p><strong>一時パスワード:</strong> <code className="bg-green-100 px-2 py-1 rounded">{invite.tempPassword}</code></p>
                <p className="text-xs text-green-600">
                  ※ このパスワードは事前に設定されています。必要に応じて変更できます。
                </p>
              </div>
            </div>
          )}

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                パスワード
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                placeholder="8文字以上のパスワードを入力"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                パスワード確認
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                required
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                placeholder="パスワードを再入力"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-md p-4">
                <p className="text-sm font-medium text-red-800">{error}</p>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {isSubmitting ? (
                  <div className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    登録中...
                  </div>
                ) : (
                  'チームに参加する'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
