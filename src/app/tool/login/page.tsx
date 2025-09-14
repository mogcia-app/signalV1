'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from '@/lib/firebase'
import { useToolAuth, ToolAuthProvider } from '@/contexts/ToolAuthContext'
import ToolLayout from '../components/ToolLayout'

function LoginPageContent() {
  const router = useRouter()
  const { user } = useToolAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // 自動リダイレクトは削除してセキュリティを強化

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      await signInWithEmailAndPassword(auth, email, password)
      // ログイン成功時は明示的にリダイレクト
      router.push('/tool')
    } catch (err: any) {
      console.error('ログインエラー:', err)
      
      // Firebase Auth エラーメッセージの日本語化
      switch (err.code) {
        case 'auth/user-not-found':
          setError('このメールアドレスのユーザーが見つかりません')
          break
        case 'auth/wrong-password':
          setError('パスワードが正しくありません')
          break
        case 'auth/invalid-email':
          setError('メールアドレスの形式が正しくありません')
          break
        case 'auth/user-disabled':
          setError('このアカウントは無効化されています')
          break
        case 'auth/too-many-requests':
          setError('ログイン試行回数が多すぎます。しばらく待ってから再試行してください')
          break
        default:
          setError('ログインに失敗しました。メールアドレスとパスワードを確認してください')
      }
    } finally {
      setIsLoading(false)
    }
  }

  // ログイン済みの場合でもログインフォームを表示（セキュリティ強化）

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-16 w-16 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full flex items-center justify-center shadow-lg">
            <svg className="h-10 w-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
          <h2 className="mt-6 text-center text-3xl font-bold text-gray-900">
            Signal Tool にログイン
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            SNS分析・管理ツールにアクセスして、あなたのコンテンツを最適化しましょう
          </p>
        </div>

        {/* 既にログイン済みの場合の通知 */}
        {user && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm text-blue-800">
                  現在 <strong>{user.email}</strong> としてログイン済みです
                </p>
              </div>
              <div className="ml-3 flex space-x-2">
                <button
                  type="button"
                  onClick={() => router.push('/tool')}
                  className="text-sm bg-green-100 hover:bg-green-200 text-green-800 font-medium py-1 px-3 rounded"
                >
                  ツールへ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    signOut(auth)
                    setEmail('')
                    setPassword('')
                    setError('')
                  }}
                  className="text-sm bg-blue-100 hover:bg-blue-200 text-blue-800 font-medium py-1 px-3 rounded"
                >
                  ログアウト
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white py-8 px-6 shadow-xl rounded-lg border border-gray-200">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                  メールアドレス
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  placeholder="your@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  パスワード
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                  placeholder="パスワードを入力してください"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    ログイン中...
                  </div>
                ) : (
                  'ログイン'
                )}
              </button>
            </div>

            <div className="text-center">
              <p className="text-sm text-gray-600">
                パスワードを忘れた場合は、管理者にお問い合わせください
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <ToolAuthProvider>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <LoginPageContent />
      </div>
    </ToolAuthProvider>
  )
}

