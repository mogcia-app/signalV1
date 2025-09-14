'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import { auth } from '@/lib/firebase'
import ToolLayout from '@/app/tool/components/ToolLayout'

interface Guide {
  id: string
  title: string
  thumbnail?: string
  createdAt: string
  updatedAt: string
  status: 'draft' | 'published'
  author: {
    uid: string
    displayName: string
    email: string
  }
}

function GuideListPageContent() {
  const router = useRouter()
  const { user, userInfo, loading: authLoading } = useToolAuth()
  const [guides, setGuides] = useState<Guide[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!authLoading) {
      fetchGuides()
    }
  }, [authLoading, user])

  const fetchGuides = async () => {
    try {
      if (!user) {
        setError('ログインが必要です')
        setLoading(false)
        return
      }

      const firebaseUser = auth.currentUser
      if (!firebaseUser) {
        setError('Firebase認証エラーが発生しました')
        setLoading(false)
        return
      }

      const idToken = await firebaseUser.getIdToken()
      console.log('ガイド取得 - ユーザーID:', user.id)
      console.log('ガイド取得 - ID Token長:', idToken.length)
      
      const response = await fetch('/api/tool/guides', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setGuides(data.guides || [])
      } else {
        const errorData = await response.json()
        setError(`ガイドの取得に失敗しました: ${errorData.error || 'Unknown error'}`)
      }
    } catch (err) {
      console.error('Network error:', err)
      setError(`ネットワークエラーが発生しました: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600">
          {authLoading ? '認証中...' : 'ガイドを読み込み中...'}
        </span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="text-center py-12">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">エラーが発生しました</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={fetchGuides}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            再試行
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* デバッグ情報 */}
      <div className="mb-4 p-3 bg-gray-100 rounded text-sm">
        <p><strong>認証状態:</strong> {user ? 'ログイン済み' : '未ログイン'}</p>
        {user && (
          <>
            <p><strong>ユーザーID:</strong> {user.id}</p>
            <p><strong>メール:</strong> {user.email}</p>
            <p><strong>名前:</strong> {user.name}</p>
            <p><strong>プラン:</strong> {user.plan}</p>
          </>
        )}
      </div>
      
      {/* ガイド一覧 */}
      {guides.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">📚</div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">ガイドがありません</h2>
            <p className="text-gray-600 mb-6">まだガイドが作成されていません。</p>
            <p className="text-gray-500 text-sm">管理者が作成したガイドがここに表示されます。</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {guides.map((guide) => (
            <div
              key={guide.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => router.push(`/tool/instagram/guide/${guide.id}`)}
            >
              {/* サムネイル */}
              {guide.thumbnail ? (
                <div className="aspect-video bg-gray-200">
                  <img
                    src={guide.thumbnail}
                    alt={guide.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="aspect-video bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
                  <div className="text-4xl text-gray-400">📄</div>
                </div>
              )}

              {/* コンテンツ */}
              <div className="p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    guide.status === 'published' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {guide.status === 'published' ? '公開中' : '下書き'}
                  </span>
                </div>
                
                <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                  {guide.title}
                </h3>
                
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <span>{guide.author.displayName}</span>
                  <span>{new Date(guide.createdAt).toLocaleDateString('ja-JP')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* フッター */}
      <div className="mt-12 text-center">
        <div className="inline-flex items-center space-x-4 text-sm text-gray-500">
          <span>合計 {guides.length} 件のガイド</span>
          <span>•</span>
          <span>最終更新: {guides.length > 0 ? new Date(guides[0].updatedAt).toLocaleDateString('ja-JP') : 'なし'}</span>
        </div>
      </div>
    </div>
  )
}

export default function GuideListPage() {
  return (
    <ToolLayout 
      title="Instagramガイド" 
      subtitle="管理者が作成したInstagram運用ガイドを閲覧できます"
    >
      <GuideListPageContent />
    </ToolLayout>
  )
}