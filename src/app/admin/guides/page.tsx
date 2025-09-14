'use client'

import React, { useState, useEffect } from 'react'
import AdminLayout from '../components/AdminLayout'
import { useAuth } from '@/contexts/AuthContext'
import BlogGuideEditor from './components/BlogGuideEditor'

interface BlogContent {
  type: 'text' | 'heading' | 'image' | 'subheading'
  content: string
  id: string
  imageUrl?: string
  imageAlt?: string
}

interface Guide {
  id: string
  title: string
  category: string
  description: string
  content: BlogContent[] // ブログ形式のコンテンツ
  thumbnail?: string
  href: string
  features: string[]
  published: boolean
  publishStartDate?: string
  publishEndDate?: string
  createdAt: string
  updatedAt: string
  createdBy: string
}

export default function GuidesPage() {
  const { user } = useAuth()
  const [guides, setGuides] = useState<Guide[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingGuide, setEditingGuide] = useState<Guide | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  // ガイド一覧を取得
  useEffect(() => {
    const fetchGuides = async () => {
      if (!user) return
      
      try {
        setLoading(true)
        const idToken = await user.getIdToken()
        const response = await fetch('/api/admin/guides', {
          headers: {
            'Authorization': `Bearer ${idToken}`,
          },
        })
        const result = await response.json()
        
        if (result.success) {
          setGuides(result.data)
        } else {
          setError('ガイドの取得に失敗しました')
        }
      } catch (err) {
        console.error('ガイド取得エラー:', err)
        setError('ガイドの取得に失敗しました')
      } finally {
        setLoading(false)
      }
    }
    
    fetchGuides()
  }, [user])

  // ガイド作成・編集（ブログ形式）
  const handleSaveGuide = async (blogContent: BlogContent[], metadata: any) => {
    if (!user) return
    
    try {
      const url = editingGuide ? '/api/admin/guides' : '/api/admin/guides'
      const method = editingGuide ? 'PUT' : 'POST'
      const idToken = await user.getIdToken()
      
      const guideData = {
        ...(editingGuide ? { id: editingGuide.id } : {}),
        title: metadata.title,
        category: metadata.category,
        description: metadata.description,
        content: blogContent,
        thumbnail: metadata.thumbnail,
        href: `/tool/instagram/guide/${editingGuide?.id || 'new'}`,
        features: [], // ブログ形式では使用しない
        published: metadata.published,
        publishStartDate: metadata.publishStartDate,
        publishEndDate: metadata.publishEndDate
      }
      
      const response = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`,
        },
        body: JSON.stringify(guideData)
      })
      
      const result = await response.json()
      
      if (result.success) {
        if (editingGuide) {
          setGuides(guides.map(g => g.id === editingGuide.id ? result.data : g))
        } else {
          setGuides([result.data, ...guides])
        }
        setShowModal(false)
        setEditingGuide(null)
      } else {
        alert('保存に失敗しました: ' + result.error)
      }
    } catch (err) {
      console.error('ガイド保存エラー:', err)
      alert('保存に失敗しました')
    }
  }

  // ガイド削除
  const handleDeleteGuide = async (id: string) => {
    if (!user) return
    if (!confirm('このガイドを削除しますか？')) return
    
    try {
      const idToken = await user.getIdToken()
      const response = await fetch(`/api/admin/guides?id=${id}`, { 
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      })
      const result = await response.json()
      
      if (result.success) {
        setGuides(guides.filter(g => g.id !== id))
      } else {
        alert('削除に失敗しました: ' + result.error)
      }
    } catch (err) {
      console.error('ガイド削除エラー:', err)
      alert('削除に失敗しました')
    }
  }

  // フィルタリング
  const filteredGuides = selectedCategory === 'all' 
    ? guides 
    : guides.filter(guide => guide.category === selectedCategory)

  const categories = ['all', ...Array.from(new Set(guides.map(guide => guide.category)))]

  return (
    <AdminLayout title="ガイド管理">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 via-rose-600 to-pink-600 dark:from-red-400 dark:via-rose-400 dark:to-pink-400 bg-clip-text text-transparent">ガイド管理</h1>
            <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
              ユーザーガイドの作成・編集・公開管理ができます
            </p>
          </div>
          <button 
            onClick={() => setShowModal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors duration-200"
          >
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            ガイド作成
          </button>
        </div>
      </div>

      {/* カテゴリフィルター */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                selectedCategory === category
                  ? 'bg-red-100 text-red-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {category === 'all' ? 'すべて' : category}
            </button>
          ))}
        </div>
      </div>

      {/* ガイド一覧 */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  タイトル
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  カテゴリ
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ステータス
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  更新日
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-red-600"></div>
                      <span className="ml-2 text-gray-600">読み込み中...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-red-600">
                    {error}
                  </td>
                </tr>
              ) : filteredGuides.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    ガイドがありません
                  </td>
                </tr>
              ) : (
                filteredGuides.map((guide) => (
                  <tr key={guide.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 bg-gradient-to-r from-green-500 to-blue-500 rounded-lg flex items-center justify-center">
                          <span className="text-sm font-medium text-white">📖</span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{guide.title}</div>
                          <div className="text-sm text-gray-500">{guide.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        {guide.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        guide.published 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {guide.published ? '公開中' : '非公開'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(guide.updatedAt).toLocaleDateString('ja-JP')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => {
                            setEditingGuide(guide)
                            setShowModal(true)
                          }}
                          className="text-red-600 hover:text-red-900 transition-colors duration-200"
                        >
                          編集
                        </button>
                        <button 
                          onClick={() => handleDeleteGuide(guide.id)}
                          className="text-red-600 hover:text-red-900 transition-colors duration-200"
                        >
                          削除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ブログ形式ガイド作成・編集モーダル */}
      {showModal && (
        <BlogGuideEditor
          initialContent={editingGuide?.content || []}
          onSave={handleSaveGuide}
          onClose={() => {
            setShowModal(false)
            setEditingGuide(null)
          }}
          isEditing={!!editingGuide}
        />
      )}
    </AdminLayout>
  )
}

