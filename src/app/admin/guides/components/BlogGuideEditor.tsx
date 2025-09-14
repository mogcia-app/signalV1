'use client'

import React, { useState, useRef } from 'react'

interface BlogContent {
  type: 'text' | 'heading' | 'image' | 'subheading'
  content: string
  id: string
  imageUrl?: string
  imageAlt?: string
}

interface BlogGuideEditorProps {
  initialContent?: BlogContent[]
  onSave: (content: BlogContent[], metadata: any) => void
  onClose: () => void
  isEditing?: boolean
}

export default function BlogGuideEditor({ 
  initialContent = [], 
  onSave, 
  onClose, 
  isEditing = false 
}: BlogGuideEditorProps) {
  const [content, setContent] = useState<BlogContent[]>(
    initialContent.length > 0 ? initialContent : [
      { type: 'heading', content: '', id: '1' }
    ]
  )
  
  const [metadata, setMetadata] = useState({
    title: '',
    category: '',
    description: '',
    thumbnail: '',
    published: false,
    publishStartDate: '',
    publishEndDate: ''
  })
  
  const [uploadingImages, setUploadingImages] = useState<Set<string>>(new Set())
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 新しいブロックを追加
  const addBlock = (type: BlogContent['type'], afterId?: string) => {
    const newBlock: BlogContent = {
      type,
      content: '',
      id: Date.now().toString()
    }
    
    if (afterId) {
      const index = content.findIndex(block => block.id === afterId)
      const newContent = [...content]
      newContent.splice(index + 1, 0, newBlock)
      setContent(newContent)
    } else {
      setContent([...content, newBlock])
    }
  }

  // ブロックの内容を更新
  const updateBlock = (id: string, updates: Partial<BlogContent>) => {
    setContent(content.map(block => 
      block.id === id ? { ...block, ...updates } : block
    ))
  }

  // ブロックを削除
  const deleteBlock = (id: string) => {
    if (content.length > 1) {
      setContent(content.filter(block => block.id !== id))
    }
  }

  // ブロックを上に移動
  const moveBlockUp = (id: string) => {
    const index = content.findIndex(block => block.id === id)
    if (index > 0) {
      const newContent = [...content]
      [newContent[index], newContent[index - 1]] = [newContent[index - 1], newContent[index]]
      setContent(newContent)
    }
  }

  // ブロックを下に移動
  const moveBlockDown = (id: string) => {
    const index = content.findIndex(block => block.id === id)
    if (index < content.length - 1) {
      const newContent = [...content]
      [newContent[index], newContent[index + 1]] = [newContent[index + 1], newContent[index]]
      setContent(newContent)
    }
  }

  // 画像アップロード
  const handleImageUpload = async (file: File, blockId: string) => {
    setUploadingImages(prev => new Set(prev).add(blockId))
    
    try {
      const formData = new FormData()
      formData.append('image', file)
      
      const response = await fetch('/api/admin/upload-image', {
        method: 'POST',
        body: formData
      })
      
      if (response.ok) {
        const result = await response.json()
        updateBlock(blockId, {
          imageUrl: result.url,
          imageAlt: file.name.split('.')[0]
        })
      } else {
        alert('画像のアップロードに失敗しました')
      }
    } catch (error) {
      console.error('画像アップロードエラー:', error)
      alert('画像のアップロードに失敗しました')
    } finally {
      setUploadingImages(prev => {
        const newSet = new Set(prev)
        newSet.delete(blockId)
        return newSet
      })
    }
  }

  // サムネイル画像アップロード
  const handleThumbnailUpload = async (file: File) => {
    try {
      const formData = new FormData()
      formData.append('image', file)
      
      const response = await fetch('/api/admin/upload-image', {
        method: 'POST',
        body: formData
      })
      
      if (response.ok) {
        const result = await response.json()
        setMetadata(prev => ({ ...prev, thumbnail: result.url }))
      } else {
        alert('サムネイル画像のアップロードに失敗しました')
      }
    } catch (error) {
      console.error('サムネイルアップロードエラー:', error)
      alert('サムネイル画像のアップロードに失敗しました')
    }
  }

  // 保存
  const handleSave = () => {
    if (!metadata.title || !metadata.category || !metadata.description) {
      alert('タイトル、カテゴリ、説明は必須です')
      return
    }
    
    onSave(content, metadata)
  }

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-4 mx-auto p-5 border w-11/12 md:w-4/5 lg:w-3/4 xl:w-2/3 shadow-lg rounded-md bg-white max-h-[95vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-semibold text-gray-900">
            {isEditing ? 'ガイド編集' : 'ガイド作成'} - ブログ形式
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="space-y-6">
          {/* メタデータ */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="text-lg font-medium mb-4">基本情報</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  タイトル *
                </label>
                <input
                  type="text"
                  value={metadata.title || ''}
                  onChange={(e) => setMetadata(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="ガイドのタイトルを入力"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  カテゴリ *
                </label>
                <input
                  type="text"
                  value={metadata.category || ''}
                  onChange={(e) => setMetadata(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="例: Instagram運用"
                />
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  説明 *
                </label>
                <textarea
                  value={metadata.description || ''}
                  onChange={(e) => setMetadata(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="ガイドの概要を入力"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  サムネイル画像
                </label>
                <div className="flex items-center space-x-4">
                  {metadata.thumbnail && (
                    <img 
                      src={metadata.thumbnail} 
                      alt="サムネイル" 
                      className="w-20 h-20 object-cover rounded-md"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleThumbnailUpload(file)
                    }}
                    className="text-sm"
                  />
                </div>
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="published"
                  checked={metadata.published}
                  onChange={(e) => setMetadata(prev => ({ ...prev, published: e.target.checked }))}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="published" className="ml-2 block text-sm text-gray-900">
                  公開する
                </label>
              </div>
            </div>
          </div>

          {/* ブログコンテンツ */}
          <div>
            <h4 className="text-lg font-medium mb-4">コンテンツ</h4>
            <div className="space-y-4">
              {content.map((block, index) => (
                <div key={block.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm text-gray-500">
                        {block.type === 'heading' && '見出し'}
                        {block.type === 'subheading' && '小見出し'}
                        {block.type === 'text' && '本文'}
                        {block.type === 'image' && '画像'}
                      </span>
                      <div className="flex space-x-1">
                        <button
                          onClick={() => moveBlockUp(block.id)}
                          disabled={index === 0}
                          className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => moveBlockDown(block.id)}
                          disabled={index === content.length - 1}
                          className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-50"
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => deleteBlock(block.id)}
                          className="p-1 text-red-400 hover:text-red-600"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </div>

                  {block.type === 'heading' && (
                    <input
                      type="text"
                      value={block.content || ''}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      className="w-full text-2xl font-bold border-none outline-none"
                      placeholder="見出しを入力"
                    />
                  )}

                  {block.type === 'subheading' && (
                    <input
                      type="text"
                      value={block.content || ''}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      className="w-full text-xl font-semibold border-none outline-none"
                      placeholder="小見出しを入力"
                    />
                  )}

                  {block.type === 'text' && (
                    <textarea
                      value={block.content || ''}
                      onChange={(e) => updateBlock(block.id, { content: e.target.value })}
                      rows={4}
                      className="w-full border-none outline-none resize-none"
                      placeholder="本文を入力"
                    />
                  )}

                  {block.type === 'image' && (
                    <div className="space-y-2">
                      {block.imageUrl ? (
                        <div className="relative">
                          <img 
                            src={block.imageUrl} 
                            alt={block.imageAlt || '画像'} 
                            className="max-w-full h-auto rounded-lg"
                          />
                          <input
                            type="text"
                            value={block.imageAlt || ''}
                            onChange={(e) => updateBlock(block.id, { imageAlt: e.target.value })}
                            className="w-full mt-2 text-sm border border-gray-300 rounded px-2 py-1"
                            placeholder="画像の説明（alt text）"
                          />
                        </div>
                      ) : (
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                          {uploadingImages.has(block.id) ? (
                            <div className="text-gray-500">アップロード中...</div>
                          ) : (
                            <div>
                              <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0]
                                  if (file) handleImageUpload(file, block.id)
                                }}
                                className="hidden"
                              />
                              <button
                                onClick={() => fileInputRef.current?.click()}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                画像をアップロード
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* ブロック追加ボタン */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => addBlock('heading')}
                className="px-3 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
              >
                + 見出し
              </button>
              <button
                onClick={() => addBlock('subheading')}
                className="px-3 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700"
              >
                + 小見出し
              </button>
              <button
                onClick={() => addBlock('text')}
                className="px-3 py-2 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700"
              >
                + 本文
              </button>
              <button
                onClick={() => addBlock('image')}
                className="px-3 py-2 bg-purple-600 text-white text-sm rounded-md hover:bg-purple-700"
              >
                + 画像
              </button>
            </div>
          </div>

          {/* 保存ボタン */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
            >
              キャンセル
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              {isEditing ? '更新' : '作成'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
