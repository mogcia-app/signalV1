'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ToolLayout from '../../components/ToolLayout'
import FeedbackModal from './components/FeedbackModal'

export default function InstagramLabPage() {
  // フォーム状態管理
  const [formData, setFormData] = useState({
    postType: 'reel',
    postCategory: '',
    postDate: '',
    postTime: '',
    videoLength: '15',
    postTitle: '',
    postContent: '',
    postHashtags: '',
    aiHint: ''
  })

  // UI状態管理
  const [showVideoLength, setShowVideoLength] = useState(false)
  const [showCharCount, setShowCharCount] = useState(false)
  const [charCount, setCharCount] = useState(0)
  const [isGeneratingAI, setIsGeneratingAI] = useState(false)
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [aiPostResult, setAiPostResult] = useState({
    text: '',
    tags: '',
    type: '出力待ち...',
    date: '出力待ち...',
    reasoning: ['出力待ち...'],
    feedback: '出力待ち...',
    imageSuggestion: ['出力待ち...'],
    generatedImages: [] as Array<{
      url: string
      prompt: string
      description: string
    }>
  })

  // テンプレート管理
  const [templates, setTemplates] = useState({
    start: ['こんにちは、Signal.です✨', '今日も素敵な一日を✨', 'こんばんは、Signal.です✨'],
    end: ['ーーーーー Signal. 渋谷駅から徒歩5分', 'お気軽にお立ち寄りください', 'ご来店お待ちしております✨'],
    tags: ['#Signal', '#手作りスイーツ', '#渋谷', '#コーヒー']
  })

  const { user } = useAuth()



  // テンプレート保存状態
  const [isSavingTemplate, setIsSavingTemplate] = useState(false)
  const [templateMessage, setTemplateMessage] = useState('')
  const [isAutoSaving, setIsAutoSaving] = useState(false)
  const [autoSaveMessage, setAutoSaveMessage] = useState('')

  // 投稿タイプ変更時の処理
  useEffect(() => {
    setShowVideoLength(['reel', 'short'].includes(formData.postType))
    setShowCharCount(formData.postType === 'text')
  }, [formData.postType])

  // 文字数カウント
  useEffect(() => {
    setCharCount(formData.postContent.length)
  }, [formData.postContent])

  // フォーム入力ハンドラー
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // 投稿保存
  const handleSavePost = () => {
    console.log('投稿を保存:', formData)
    // TODO: API呼び出し
  }

  // スケジュールに追加
  const handleAddToSchedule = () => {
    console.log('スケジュールに追加:', formData)
    // TODO: スケジュールAPI呼び出し
  }

  // テンプレートを保存
  const handleSaveTemplate = async () => {
    if (!user) return
    
    setIsSavingTemplate(true)
    setTemplateMessage('')
    
    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/templates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(templates)
      })

      if (response.ok) {
        setTemplateMessage('✅ テンプレートが保存されました')
        setTimeout(() => setTemplateMessage(''), 3000)
      } else {
        setTemplateMessage('❌ テンプレートの保存に失敗しました')
      }
    } catch (error) {
      console.error('テンプレート保存エラー:', error)
      setTemplateMessage('❌ エラーが発生しました')
    } finally {
      setIsSavingTemplate(false)
    }
  }

  // テンプレートを取得
  const handleLoadTemplate = async () => {
    if (!user) return
    
    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/templates', {
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success && result.data) {
          setTemplates(result.data)
        }
      }
    } catch (error) {
      console.error('テンプレート取得エラー:', error)
    }
  }

  // 自動保存用のデバウンス処理
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // 自動保存関数
  const handleAutoSave = async (newTemplates: typeof templates) => {
    if (!user) return
    
    console.log('🔄 自動保存をスケジュール:', newTemplates)
    
    // 既存のタイマーをクリア
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }

    // 500ms後に自動保存を実行
    autoSaveTimeoutRef.current = setTimeout(async () => {
      console.log('💾 自動保存開始:', newTemplates)
      setIsAutoSaving(true)
      setAutoSaveMessage('💾 自動保存中...')
      
      try {
        const idToken = await user.getIdToken()
        const response = await fetch('/api/tool/instagram/templates', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify(newTemplates)
        })

        if (response.ok) {
          console.log('✅ 自動保存成功:', newTemplates)
          setAutoSaveMessage('✅ 自動保存完了')
          setTimeout(() => setAutoSaveMessage(''), 2000)
        } else {
          console.log('❌ 自動保存失敗 - レスポンス:', response.status)
          setAutoSaveMessage('❌ 自動保存失敗')
          setTimeout(() => setAutoSaveMessage(''), 3000)
        }
      } catch (error) {
        console.error('❌ 自動保存エラー:', error)
        setAutoSaveMessage('❌ 自動保存エラー')
        setTimeout(() => setAutoSaveMessage(''), 3000)
      } finally {
        setIsAutoSaving(false)
      }
    }, 500)
  }

  // コンポーネントマウント時にテンプレートを読み込み
  useEffect(() => {
    if (user) {
      handleLoadTemplate()
    }
  }, [user])

  // クリーンアップ処理
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [])

  // AI生成（初回）
  const handleGeneratePostFromAI = async () => {
    await generatePostWithFeedback()
  }

  // AI生成（フィードバック付き）
  const generatePostWithFeedback = async (feedback?: any) => {
    if (!user) {
      console.error('ユーザーが認証されていません')
      return
    }

    setIsGeneratingAI(true)
    console.log('AI生成開始:', formData, feedback ? 'フィードバック付き' : '初回')
    
    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/ai-generate-post', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          ...formData,
          templates: templates,
          feedback: feedback
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          console.log('✅ AI生成成功:', result.data)
          setAiPostResult(result.data)
        } else {
          console.error('❌ AI生成失敗:', result.error)
          // エラー時のフォールバック
          setAiPostResult({
            text: 'AI生成に失敗しました。もう一度お試しください。',
            tags: '#エラー #再試行',
            type: 'エラー',
            date: new Date().toLocaleDateString('ja-JP'),
            reasoning: ['AI生成サービスでエラーが発生しました'],
            feedback: 'しばらく時間をおいてから再度お試しください。',
            imageSuggestion: ['エラーが解決するまで待機してください'],
            generatedImages: []
          })
        }
      } else {
        console.error('❌ API呼び出し失敗:', response.status)
        throw new Error(`API呼び出し失敗: ${response.status}`)
      }
    } catch (error) {
      console.error('❌ AI生成エラー:', error)
      // エラー時のフォールバック
      setAiPostResult({
        text: 'AI生成中にエラーが発生しました。もう一度お試しください。',
        tags: '#エラー #再試行',
        type: 'エラー',
        date: new Date().toLocaleDateString('ja-JP'),
        reasoning: ['ネットワークエラーまたはサーバーエラーが発生しました'],
        feedback: 'インターネット接続を確認してから再度お試しください。',
        imageSuggestion: ['エラーが解決するまで待機してください'],
        generatedImages: []
      })
    } finally {
      setIsGeneratingAI(false)
    }
  }

  // フィードバックモーダルを開く
  const handleOpenFeedbackModal = () => {
    setShowFeedbackModal(true)
  }

  // フィードバックを送信して再生成
  const handleFeedbackSubmit = (feedback: any) => {
    setShowFeedbackModal(false)
    generatePostWithFeedback(feedback)
  }



  // テンプレート追加
  const handleAddTemplate = (type: 'start' | 'end' | 'tag') => {
    const inputId = `new${type.charAt(0).toUpperCase() + type.slice(1)}Template`
    const input = document.getElementById(inputId) as HTMLInputElement | HTMLTextAreaElement
    if (input && input.value.trim()) {
      setTemplates(prev => ({
        ...prev,
     
[type === 'tag' ? 'tags' : type]: [...prev[type === 'tag' ? 'tags' : type], input.value.trim()]
      }))
      input.value = ''
    }
  }



  return (
    

      <ToolLayout 
        title="Instagram ラボ" 
        subtitle=" Instagram投稿の分析結果をもとに改善提案を確認し、ネタの作成・保存まで行えます。"
      >
  

      <div className="space-y-8">
        {/* ヘッダーセクション */}
        <div className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-2xl p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">投稿ラボ</h1>
              <p className="text-white/90 text-lg">AIと一緒に魅力的な投稿を作成しよう</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">AI</div>
              <div className="text-white/80">アシスト</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左カラム */}
          <section className="space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
              
              {/* STEP 1：投稿の基本情報 */}
              <div className="space-y-4">
                <h2 className="text-xl font-bold mb-6 text-slate-800 dark:text-slate-200 flex items-center">
                  <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg p-2 mr-3">
                    📝
                  </span>
                  投稿の基本情報
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="postType" className="block text-sm font-medium mb-1">投稿タイプ</label>
                    <select
                      id="postType"
                      name="postType"
                      value={formData.postType}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    >
                      <option value="reel">リール</option>
                      <option value="feed">フィード</option>
                      <option value="story">ストーリー</option>
                      <option value="short">ショート動画</option>
                      <option value="text">テキスト（Xなど）</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="postCategory" className="block text-sm font-medium mb-1">投稿カテゴリ（目的・構成）</label>
                    <select
                      id="postCategory"
                      name="postCategory"
                      value={formData.postCategory}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    >
                      <option value="">--選択してください--</option>
                      <optgroup label="📢 告知・販促系">
                        <option value="promotion">キャンペーン・セール告知</option>
                        <option value="new_product">新商品／サービス紹介</option>
                      </optgroup>
                      <optgroup label="📷 裏側・ストーリー系">
                        <option value="behind_scene">制作の裏側・こだわり</option>
                        <option value="my_story">創業ストーリー・想い</option>
                      </optgroup>
                      <optgroup label="🎓 解説・レビュー系">
                        <option value="how_to">使い方・解説ハウツー</option>
                        <option value="review">レビュー・お客様の声</option>
                        <option value="compare">比較・選び方</option>
                      </optgroup>
                      <optgroup label="🎉 イベント系">
                        <option value="event">イベント告知・参加報告</option>
                      </optgroup>
                      <optgroup label="🔄 定番・ルーティン系">
                        <option value="routine">ルーティン／定番投稿</option>
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="postDate" className="block text-sm font-medium mb-1">想定投稿日</label>
                    <input
                      type="date"
                      id="postDate"
                      name="postDate"
                      value={formData.postDate}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label htmlFor="postTime" className="block text-sm font-medium mb-1">投稿時間（任意）</label>
                    <input
                      type="time"
                      id="postTime"
                      name="postTime"
                      value={formData.postTime}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>
                </div>

                {showVideoLength && (
                  <div id="videoLengthGroup">
                    <label htmlFor="videoLength" className="block text-sm font-medium mb-1">動画の長さ</label>
                    <select
                      id="videoLength"
                      name="videoLength"
                      value={formData.videoLength}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    >
                      <option value="15">〜15秒</option>
                      <option value="30">〜30秒</option>
                      <option value="60">〜60秒</option>
                      <option value="90">〜90秒</option>
                    </select>
                  </div>
                )}

                {/* AI生成ボタン */}
                <div className="mb-6">
                  <button
                    type="button"
                    onClick={handleGeneratePostFromAI}
                    disabled={isGeneratingAI}
                    className={`w-full bg-gradient-to-r from-[#ff8a15] to-orange-600 hover:from-orange-600 hover:to-[#ff8a15] text-white px-6 py-3 rounded-lg transition-all duration-300 flex items-center justify-center space-x-2 font-medium shadow-lg hover:shadow-xl ${
                      isGeneratingAI ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {isGeneratingAI ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>AI生成中...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span>AIで投稿文を生成</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <label htmlFor="postTitle" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                    </svg>
                    投稿タイトル
                  </label>
                  <input
                    type="text"
                    id="postTitle"
                    name="postTitle"
                    value={formData.postTitle}
                    onChange={handleInputChange}
                    placeholder="AIが生成したタイトルを編集できます"
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label htmlFor="postContent" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    投稿本文
                  </label>
                  <textarea
                    id="postContent"
                    name="postContent"
                    rows={8}
                    style={{ resize: 'vertical', minHeight: '200px' }}
                    placeholder="AIが生成した投稿文を編集できます"
                    value={formData.postContent}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  />
                  {showCharCount && (
                    <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                      文字数: <span className="font-medium">{charCount}</span> / 140文字
                    </div>
                  )}
                </div>

                <div>
                  <label htmlFor="postHashtags" className="block text-sm font-medium mb-2 text-slate-700 dark:text-slate-300">
                    <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                    </svg>
                    ハッシュタグ
                  </label>
                  <input
                    type="text"
                    id="postHashtags"
                    name="postHashtags"
                    value={formData.postHashtags}
                    onChange={handleInputChange}
                    placeholder="AIが生成したハッシュタグを編集できます"
                    className="w-full px-4 py-3 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="lab-btn-group flex gap-3">
                  <button
                    className="lab-btn bg-[#ff8a15] hover:bg-orange-600 text-white px-4 py-2 rounded-md transition-colors flex items-center space-x-2"
                    onClick={handleSavePost}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                    </svg>
                    <span>保存</span>
                  </button>
                  <button
                    className="lab-btn bg-[#ff8a15] hover:bg-orange-600 text-white px-4 py-2 rounded-md transition-colors flex items-center space-x-2"
                    onClick={handleAddToSchedule}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>スケジュールに追加</span>
                  </button>
                </div>
              </div>

              {/* AI生成のヒント入力 */}
              <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600">
                <h3 className="text-sm font-medium mb-3 text-slate-700 dark:text-slate-300">
                  <svg className="w-4 h-4 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  AI生成のヒント（任意）
                </h3>
                <input
                  type="text"
                  id="aiHint"
                  name="aiHint"
                  value={formData.aiHint}
                  onChange={handleInputChange}
                  placeholder="例：親しみやすく・20代女性向け・夜の投稿"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              {/* AI生成結果（左側に表示） */}
              {aiPostResult.text && (
                <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
                  <h3 className="text-lg font-semibold mb-4 flex items-center text-blue-800 dark:text-blue-200">
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    AIが提案した投稿案
                  </h3>
                  
                  {/* 投稿プレビュー */}
                  <div className="bg-white dark:bg-slate-800 p-4 rounded-lg mb-4 border border-slate-200 dark:border-slate-600">
                    <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">
                      {aiPostResult.text}
                    </div>
                    {aiPostResult.tags && (
                      <div className="mt-3 text-xs text-blue-600 dark:text-blue-400">
                        {aiPostResult.tags}
                      </div>
                    )}
                  </div>

                  {/* 投稿情報 */}
                  <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                    <div>
                      <span className="font-medium text-slate-600 dark:text-slate-400">投稿タイプ:</span>
                      <span className="ml-2 text-slate-800 dark:text-slate-200">{aiPostResult.type}</span>
                    </div>
                    <div>
                      <span className="font-medium text-slate-600 dark:text-slate-400">推奨投稿日:</span>
                      <span className="ml-2 text-slate-800 dark:text-slate-200">
                        {aiPostResult.date && aiPostResult.date !== '出力待ち...' ? (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200">
                            📅 {aiPostResult.date}
                          </span>
                        ) : (
                          aiPostResult.date
                        )}
                      </span>
                    </div>
                  </div>

                  {/* 推論理由 */}
                  {aiPostResult.reasoning && aiPostResult.reasoning.length > 0 && (
                    <div className="mb-4">
                      <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2">🤔 なぜこの投稿文にしたか</h4>
                      <ul className="space-y-1">
                        {aiPostResult.reasoning.map((reason, index) => (
                          <li key={index} className="text-sm text-slate-600 dark:text-slate-400 flex items-start">
                            <span className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 改善提案 */}
                  {aiPostResult.feedback && (
                    <div className="mb-4">
                      <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2">💡 改善提案</h4>
                      <p className="text-sm text-slate-600 dark:text-slate-400 bg-yellow-50 dark:bg-yellow-900/20 p-3 rounded-lg">
                        {aiPostResult.feedback}
                      </p>
                    </div>
                  )}

                  {/* 生成された画像 */}
                  {aiPostResult.generatedImages && aiPostResult.generatedImages.length > 0 && (
                    <div className="mb-4">
                      <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-3">🎨 生成された画像</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {aiPostResult.generatedImages.map((image, index) => (
                          <div key={index} className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-600 overflow-hidden">
                            <div className="aspect-square relative">
                              <img
                                src={image.url}
                                alt={image.description}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement
                                  target.src = '/placeholder-image.png'
                                }}
                              />
                              <div className="absolute top-2 right-2">
                                <button
                                  onClick={() => {
                                    const link = document.createElement('a')
                                    link.href = image.url
                                    link.download = `instagram-image-${index + 1}.png`
                                    link.target = '_blank'
                                    link.click()
                                  }}
                                  className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-full transition-colors"
                                  title="画像をダウンロード"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                            <div className="p-3">
                              <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                                {image.description}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-500 truncate" title={image.prompt}>
                                プロンプト: {image.prompt}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 画像提案（テキストのみ） */}
                  {aiPostResult.imageSuggestion && aiPostResult.imageSuggestion.length > 0 && !aiPostResult.generatedImages?.length && (
                    <div className="mb-4">
                      <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2">📸 画像提案</h4>
                      <ul className="space-y-1">
                        {aiPostResult.imageSuggestion.map((suggestion, index) => (
                          <li key={index} className="text-sm text-slate-600 dark:text-slate-400 flex items-start">
                            <span className="w-2 h-2 bg-green-500 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                            {suggestion}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* アクションボタン */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setFormData(prev => ({
                          ...prev,
                          postContent: aiPostResult.text,
                          postHashtags: aiPostResult.tags
                        }))
                      }}
                      className="flex-1 bg-[#ff8a15] hover:bg-orange-600 text-white px-4 py-2 rounded-md transition-colors flex items-center justify-center space-x-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                      <span>この内容を使用</span>
                    </button>
                    <button
                      onClick={handleOpenFeedbackModal}
                      className="flex-1 bg-slate-500 hover:bg-slate-600 text-white px-4 py-2 rounded-md transition-colors flex items-center justify-center space-x-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      <span>フィードバック付き再生成</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* 右カラム */}
          <section className="lab-right space-y-6">
            
           

            {/* 定型フレーズ・ハッシュタグ */}
            <div className="lab-block bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">定型フレーズ・ハッシュタグ</h2>
              
              {/* 冒頭文テンプレート */}
              <div className="template-section mb-6">
                <h4 className="font-medium mb-2">冒頭文の例</h4>
                <div className="space-y-2 mb-3">
                  {templates.start.map((template, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={template}
                        onChange={(e) => {
                          const newStart = [...templates.start]
                          newStart[index] = e.target.value
                          const newTemplates = { ...templates, start: newStart }
                          setTemplates(newTemplates)
                          handleAutoSave(newTemplates)
                        }}
                        className="flex-1 px-2 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                      <button
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            postContent: template + '\n\n' + prev.postContent
                          }))
                        }}
                        className="px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                        title="このフレーズを投稿本文の冒頭に追加"
                      >
                        本文に追加
                      </button>
                      <button
                        onClick={() => {
                          if (templates.start.length > 1) {
                            const newStart = templates.start.filter((_, i) => i !== index)
                            const newTemplates = { ...templates, start: newStart }
                            setTemplates(newTemplates)
                            handleAutoSave(newTemplates)
                          }
                        }}
                        disabled={templates.start.length <= 1}
                        title={templates.start.length <= 1 ? '最低1つは必要です' : 'このフレーズを削除'}
                        className={`px-2 py-1 text-xs rounded transition-colors ${
                          templates.start.length <= 1
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-red-500 hover:bg-red-600'
                        } text-white`}
                      >
                        削除
                      </button>
                    </div>
                  ))}
                </div>
                <div className="template-form flex gap-2">
                  <input
                    type="text"
                    id="newStartTemplate"
                    placeholder="例：こんにちは、◯◯です✨"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                  <button
                    onClick={() => {
                      const input = document.getElementById('newStartTemplate') as HTMLInputElement
                      if (input && input.value.trim()) {
                        const newTemplates = { ...templates, start: [...templates.start, input.value.trim()] }
                        setTemplates(newTemplates)
                        handleAutoSave(newTemplates)
                        input.value = ''
                      }
                    }}
                    className="bg-[#ff8a15] hover:bg-orange-600 text-white px-3 py-2 rounded-md transition-colors"
                  >
                    ＋ 追加
                  </button>
                </div>
              </div>

              <div className="template-section mb-6">
                <h4 className="font-medium mb-2">末尾文の例</h4>
                <div className="space-y-2 mb-3">
                  {templates.end.map((template, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={template}
                        onChange={(e) => {
                          const newEnd = [...templates.end]
                          newEnd[index] = e.target.value
                          const newTemplates = { ...templates, end: newEnd }
                          setTemplates(newTemplates)
                          handleAutoSave(newTemplates)
                        }}
                        className="flex-1 px-2 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                      <button
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            postContent: prev.postContent + '\n\n' + template
                          }))
                        }}
                        className="px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                        title="このフレーズを投稿本文の末尾に追加"
                      >
                        本文に追加
                      </button>
                      <button
                        onClick={() => {
                          if (templates.end.length > 1) {
                            const newEnd = templates.end.filter((_, i) => i !== index)
                            const newTemplates = { ...templates, end: newEnd }
                            setTemplates(newTemplates)
                            handleAutoSave(newTemplates)
                          }
                        }}
                        disabled={templates.end.length <= 1}
                        title={templates.end.length <= 1 ? '最低1つは必要です' : 'このフレーズを削除'}
                        className={`px-2 py-1 text-xs rounded transition-colors ${
                          templates.end.length <= 1
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-red-500 hover:bg-red-600'
                        } text-white`}
                      >
                        削除
                      </button>
                    </div>
                  ))}
                </div>
                <div className="template-form flex gap-2">
                  <input
                    type="text"
                    id="newEndTemplate"
                    placeholder="例：ーーーーー Signal. 渋谷駅から徒歩5分"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                  <button
                    onClick={() => {
                      const input = document.getElementById('newEndTemplate') as HTMLInputElement
                      if (input && input.value.trim()) {
                        const newTemplates = { ...templates, end: [...templates.end, input.value.trim()] }
                        setTemplates(newTemplates)
                        handleAutoSave(newTemplates)
                        input.value = ''
                      }
                    }}
                    className="bg-[#ff8a15] hover:bg-orange-600 text-white px-3 py-2 rounded-md transition-colors"
                  >
                    ＋ 追加
                  </button>
                </div>
              </div>
              
              {/* 定番ハッシュタグ */}
              <div className="template-section">
                <h4 className="font-medium mb-2">定番ハッシュタグ</h4>
                <div className="space-y-2 mb-3">
                  {templates.tags.map((template, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={template}
                        onChange={(e) => {
                          const newTags = [...templates.tags]
                          newTags[index] = e.target.value
                          const newTemplates = { ...templates, tags: newTags }
                          setTemplates(newTemplates)
                          handleAutoSave(newTemplates)
                        }}
                        className="flex-1 px-2 py-1 text-xs border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                      <button
                        onClick={() => {
                          setFormData(prev => ({
                            ...prev,
                            postHashtags: prev.postHashtags ? prev.postHashtags + ' ' + template : template
                          }))
                        }}
                        className="px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded transition-colors"
                        title="このハッシュタグを投稿のハッシュタグ欄に追加"
                      >
                        本文に追加
                      </button>
                      <button
                        onClick={() => {
                          if (templates.tags.length > 1) {
                            const newTags = templates.tags.filter((_, i) => i !== index)
                            const newTemplates = { ...templates, tags: newTags }
                            setTemplates(newTemplates)
                            handleAutoSave(newTemplates)
                          }
                        }}
                        disabled={templates.tags.length <= 1}
                        title={templates.tags.length <= 1 ? '最低1つは必要です' : 'このフレーズを削除'}
                        className={`px-2 py-1 text-xs rounded transition-colors ${
                          templates.tags.length <= 1
                            ? 'bg-gray-400 cursor-not-allowed'
                            : 'bg-red-500 hover:bg-red-600'
                        } text-white`}
                      >
                        削除
                      </button>
                    </div>
                  ))}
                </div>
                <div className="template-form flex gap-2">
                  <input
                    type="text"
                    id="newTagTemplate"
                    placeholder="例：#Signal #手作りスイーツ"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                  <button
                    onClick={() => {
                      const input = document.getElementById('newTagTemplate') as HTMLInputElement
                      if (input && input.value.trim()) {
                        const newTemplates = { ...templates, tags: [...templates.tags, input.value.trim()] }
                        setTemplates(newTemplates)
                        handleAutoSave(newTemplates)
                        input.value = ''
                      }
                    }}
                    className="bg-[#ff8a15] hover:bg-orange-600 text-white px-3 py-2 rounded-md transition-colors"
                  >
                    ＋ 追加
                  </button>
                </div>
              </div>

              {/* 自動保存メッセージ */}
              {autoSaveMessage && (
                <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg border border-slate-200 dark:border-slate-600">
                  <div className="flex items-center space-x-2">
                    {isAutoSaving && (
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {autoSaveMessage}
                    </span>
                  </div>
                </div>
              )}
            </div>



          </section>
        </div>
      </main>

      {/* フィードバックモーダル */}
      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        onSubmit={handleFeedbackSubmit}
        previousResult={aiPostResult}
      />
    </ToolLayout>
  )
}