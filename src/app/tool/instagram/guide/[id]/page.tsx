'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import { auth } from '@/lib/firebase'
import ToolLayout from '@/app/tool/components/ToolLayout'

interface Guide {
  id: string
  title: string
  content: any[]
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

function GuideDetailPageContent() {
  const params = useParams()
  const router = useRouter()
  const { user, userInfo, loading: authLoading } = useToolAuth()
  const [guide, setGuide] = useState<Guide | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const guideId = params.id as string

  useEffect(() => {
    if (!authLoading && user && guideId && guideId !== 'new') {
      fetchGuide()
    } else if (guideId === 'new') {
      setError('ガイドの新規作成は管理者側で行ってください')
      setLoading(false)
    } else if (!authLoading && !user) {
      setError('ログインが必要です')
      setLoading(false)
    }
  }, [authLoading, user, guideId])

  const fetchGuide = async () => {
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
      console.log('ガイド詳細取得 - ユーザーID:', user.id)
      console.log('ガイド詳細取得 - ガイドID:', guideId)
      console.log('ガイド詳細取得 - ID Token長:', idToken.length)
      
      const response = await fetch(`/api/tool/guides/${guideId}`, {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setGuide(data.guide)
      } else {
        const errorData = await response.json()
        if (response.status === 404) {
          setError('ガイドが見つかりません')
        } else {
          setError(`ガイドの取得に失敗しました: ${errorData.error || 'Unknown error'}`)
        }
      }
    } catch (err) {
      console.error('Network error:', err)
      setError(`ネットワークエラーが発生しました: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setLoading(false)
    }
  }

  const renderContent = (content: any[]) => {
    return content.map((block, index) => {
      switch (block.type) {
        case 'heading':
          const HeadingTag = `h${block.level}` as keyof JSX.IntrinsicElements
          return (
            <HeadingTag key={index} className="font-bold text-gray-900 mb-4 mt-6 first:mt-0">
              {block.text}
            </HeadingTag>
          )
        
        case 'subheading':
          return (
            <h3 key={index} className="font-semibold text-gray-900 mb-3 mt-5 first:mt-0 text-lg">
              {block.content}
            </h3>
          )
        
        case 'text':
          return (
            <p key={index} className="text-gray-700 mb-4 leading-relaxed">
              {block.content}
            </p>
          )
        
        case 'paragraph':
          return (
            <p key={index} className="text-gray-700 mb-4 leading-relaxed">
              {block.text}
            </p>
          )
        
        case 'image':
          return (
            <div key={index} className="mb-6">
              <img
                src={block.imageUrl || block.url}
                alt={block.imageAlt || block.alt || ''}
                className="w-full rounded-lg shadow-sm border border-gray-200"
              />
              {(block.caption || block.imageAlt) && (
                <p className="text-sm text-gray-500 mt-2 text-center italic">
                  {block.caption || block.imageAlt}
                </p>
              )}
            </div>
          )
        
        case 'list':
          const ListTag = block.ordered ? 'ol' : 'ul'
          return (
            <ListTag key={index} className={`mb-4 ${block.ordered ? 'list-decimal' : 'list-disc'} list-inside`}>
              {block.items.map((item: string, itemIndex: number) => (
                <li key={itemIndex} className="text-gray-700 mb-1">
                  {item}
                </li>
              ))}
            </ListTag>
          )
        
        case 'quote':
          return (
            <blockquote key={index} className="border-l-4 border-blue-500 pl-4 py-2 mb-4 bg-blue-50 rounded-r-lg">
              <p className="text-gray-700 italic">
                {block.text}
              </p>
              {block.author && (
                <cite className="text-sm text-gray-500 mt-2 block">
                  — {block.author}
                </cite>
              )}
            </blockquote>
          )
        
        default:
          return (
            <div key={index} className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                未対応のコンテンツタイプ: {block.type}
              </p>
            </div>
          )
      }
    })
  }

  if (authLoading || loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">
            {authLoading ? '認証中...' : 'ガイドを読み込み中...'}
          </span>
        </div>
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
          <div className="space-x-4">
            <button
              onClick={() => router.back()}
              className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
            >
              戻る
            </button>
            {guideId === 'new' ? (
              <a
                href="/admin/guides"
                className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                管理者側でガイド作成
              </a>
            ) : (
              <button
                onClick={fetchGuide}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                再試行
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (!guide) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="text-center py-12">
          <div className="text-gray-400 text-6xl mb-4">📄</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-4">ガイドが見つかりません</h1>
          <p className="text-gray-600 mb-6">指定されたガイドは存在しないか、削除された可能性があります。</p>
          <button
            onClick={() => router.push('/tool/instagram/guide')}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            ガイド一覧に戻る
          </button>
        </div>
      </div>
    )
  }

  return (
    <div>
      {/* サムネイル */}
      {guide.thumbnail && (
        <div className="mb-8">
          <img
            src={guide.thumbnail}
            alt={guide.title}
            className="w-full h-64 object-cover rounded-lg shadow-sm border border-gray-200"
          />
        </div>
      )}

      {/* コンテンツ */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="prose prose-lg max-w-none">
          {guide.content && guide.content.length > 0 ? (
            renderContent(guide.content)
          ) : (
            <div className="text-center py-12">
              <div className="text-gray-400 text-4xl mb-4">📝</div>
              <p className="text-gray-500">コンテンツがありません</p>
            </div>
          )}
        </div>
      </div>

      {/* フッター */}
      <div className="mt-8 text-center">
        <div className="inline-flex items-center space-x-4 text-sm text-gray-500">
          <span>最終更新: {new Date(guide.updatedAt).toLocaleString('ja-JP')}</span>
          <span>•</span>
          <span>作成者: {guide.author.email}</span>
        </div>
      </div>
    </div>
  )
}

export default function GuideDetailPage() {
  const params = useParams()
  const guideId = params.id as string
  
  return (
    <ToolLayout 
      title={`ガイド詳細`} 
      subtitle="管理者が作成したInstagram運用ガイドの詳細を確認できます"
    >
      <GuideDetailPageContent />
    </ToolLayout>
  )
}
