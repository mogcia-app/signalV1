'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import AdminLayout from '../../components/AdminLayout'

interface ManualData {
  salesProcesses: { id: string; title: string; content: string }[]
  salesScripts: { id: string; title: string; content: string }[]
  faqs: { id: string; question: string; answer: string }[]
  templates: { id: string; title: string; content: string; category: string }[]
  templateCategories: { id: string; name: string; description: string }[]
}

export default function SalesManualPage() {
  const { user } = useAuth()
  const [manualData, setManualData] = useState<ManualData>({
    salesProcesses: [],
    salesScripts: [],
    faqs: [],
    templates: [],
    templateCategories: []
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'processes' | 'scripts' | 'faqs' | 'templates'>('processes')
  const [isEditMode, setIsEditMode] = useState(false)

  useEffect(() => {
    fetchManualData()
  }, [])

  const fetchManualData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/manual/content', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setManualData(data)
      } else {
        setError('データの取得に失敗しました')
      }
    } catch (error) {
      console.error('マニュアルデータ取得エラー:', error)
      setError('データの取得に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const idToken = await user?.getIdToken()
      if (!idToken) return

      const response = await fetch('/api/admin/manual/update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(manualData)
      })

      if (response.ok) {
        setSuccess('マニュアルが正常に保存されました')
        setIsEditMode(false)
        setTimeout(() => setSuccess(null), 3000)
      } else {
        setError('保存に失敗しました')
      }
    } catch (error) {
      console.error('マニュアル保存エラー:', error)
      setError('保存に失敗しました')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <AdminLayout title="営業マニュアル">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600"></div>
        </div>
      </AdminLayout>
    )
  }

  return (
    <AdminLayout title="営業マニュアル">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">営業マニュアル</h1>
            <p className="mt-1 text-sm text-gray-600">
              営業プロセス、スクリプト、FAQ、テンプレートを管理します
            </p>
          </div>
          
          <div className="flex space-x-3">
            {isEditMode ? (
              <>
                <button
                  onClick={handleSave}
                  disabled={loading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? '保存中...' : '保存'}
                </button>
                <button
                  onClick={() => {
                    setIsEditMode(false)
                    fetchManualData()
                  }}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  キャンセル
                </button>
              </>
            ) : (
              <button
                onClick={() => setIsEditMode(true)}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                編集モード
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-600">{success}</p>
        </div>
      )}

      {/* タブ */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('processes')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'processes'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            営業プロセス
          </button>
          <button
            onClick={() => setActiveTab('scripts')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'scripts'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            営業スクリプト
          </button>
          <button
            onClick={() => setActiveTab('faqs')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'faqs'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            FAQ
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'templates'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            テンプレート管理
          </button>
        </nav>
      </div>

      {/* タブコンテンツ */}
      <div className="space-y-6">
        {activeTab === 'processes' && (
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">営業プロセス</h2>
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">営業プロセスの内容がここに表示されます</p>
            </div>
          </div>
        )}

        {activeTab === 'scripts' && (
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">営業スクリプト</h2>
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">営業スクリプトの内容がここに表示されます</p>
            </div>
          </div>
        )}

        {activeTab === 'faqs' && (
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">よくある質問</h2>
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">FAQの内容がここに表示されます</p>
            </div>
          </div>
        )}

        {activeTab === 'templates' && (
          <div>
            <h2 className="text-lg font-medium text-gray-900 mb-4">テンプレート管理</h2>
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-500">テンプレートの内容がここに表示されます</p>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}

