/*
 * スケジュールページ - 将来使用予定のためコメントアウト
 * プランデータが作成された後に有効化予定
 */

'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import ToolLayout from '../../components/ToolLayout'
import { useToolAuth } from '../../../../contexts/ToolAuthContext'

function InstagramSchedulePageContent() {
  // タブ状態管理
  const [activeTab, setActiveTab] = useState<'story' | 'feed' | 'reel'>('feed')
  
  // AI生成状態管理
  const [isGenerating, setIsGenerating] = useState(false)
  const [scheduleGenerated, setScheduleGenerated] = useState(false)

  // planページから取得したデータの状態管理
  const [planData, setPlanData] = useState<any>(null)
  const [isLoadingPlan, setIsLoadingPlan] = useState(true)
  const [planError, setPlanError] = useState('')

  // 認証フック
  const { user, getIdToken } = useToolAuth()

  // 投稿数調整の状態管理
  const [postingSettings, setPostingSettings] = useState({
    monthlyGoal: null as number | null,  // planページから動的に取得（初期値はnull）
    formatDistribution: {
      feed: 40,                 // フィード配分（%）
      reel: 35,                 // リール配分（%）
      story: 25                 // ストーリー配分（%）
    },
    postsPerWeek: {             // 週間投稿数
      feed: 4,                  // フィード週4回
      reel: 3,                  // リール週3回
      story: 3                  // ストーリー週3回
    },
    scheduleDensity: 'medium' as 'low' | 'medium' | 'high'
  })

  // カレンダー用の状態管理
  const [currentDate, setCurrentDate] = useState(new Date())
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth())
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())

  // 月の切り替え時に年月を更新
  useEffect(() => {
    setCurrentMonth(currentDate.getMonth())
    setCurrentYear(currentDate.getFullYear())
  }, [currentDate])

  // 統一プランデータAPIからデータを取得
  useEffect(() => {
    const fetchPlanData = async () => {
      if (!user) return

      setIsLoadingPlan(true)
      try {
        const idToken = await getIdToken()
        if (!idToken) {
          throw new Error('認証トークンの取得に失敗しました')
        }
        const response = await fetch('/api/tool/instagram/plan-data', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${idToken}`
          }
        })

        if (!response.ok) {
          throw new Error('プランデータの取得に失敗しました')
        }

        const data = await response.json()
        console.log('🔍 スケジュールページ - プランデータ取得結果:', data)
        
        if (data.success) {
          console.log('🔍 プランデータ詳細:', {
            hasData: !!data.data,
            hasPostingSettings: !!data.data?.postingSettings,
            monthlyGoal: data.data?.postingSettings?.monthlyGoal,
            planInfo: data.data?.planInfo
          })
          
          setPlanData(data.data)
          
          // 投稿設定をplanデータで更新
          setPostingSettings(prev => {
            const newSettings = {
              ...prev,
              monthlyGoal: data.data.postingSettings.monthlyGoal,
              formatDistribution: data.data.postingSettings.formatDistribution,
              postsPerWeek: data.data.postingSettings.postsPerWeek || prev.postsPerWeek
            }
            console.log('🔍 投稿設定更新:', {
              oldMonthlyGoal: prev.monthlyGoal,
              newMonthlyGoal: newSettings.monthlyGoal,
              postingSettings: data.data.postingSettings
            })
            return newSettings
          })
          
          console.log('✅ スケジュールページ - プランデータ設定完了:', {
            monthlyGoal: data.data.postingSettings.monthlyGoal,
            formatDistribution: data.data.postingSettings.formatDistribution
          })
        } else {
          console.log('❌ スケジュールページ - プランデータ取得失敗:', data.message)
        }
      } catch (error) {
        console.error('プランデータ取得エラー:', error)
        setPlanError(error instanceof Error ? error.message : 'プランデータの取得に失敗しました')
      } finally {
        setIsLoadingPlan(false)
      }
    }

    fetchPlanData()
  }, [user])

  // ページネーション状態管理
  const [currentPage, setCurrentPage] = useState(1)
  const postsPerPage = 14

  // モーダル状態管理
  const [showModal, setShowModal] = useState(false)
  const [selectedPost, setSelectedPost] = useState<any>(null)

  // タブデータ
  const tabs = [
    { 
      id: 'story', 
      label: 'ストーリー', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      ), 
      color: 'bg-green-500' 
    },
    { 
      id: 'feed', 
      label: 'フィード', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ), 
      color: 'bg-blue-500' 
    },
    { 
      id: 'reel', 
      label: 'リール', 
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      ), 
      color: 'bg-purple-500' 
    }
  ]


  // 投稿数調整のハンドラー
  const handlePostingSettingsChange = (field: string, value: number | string) => {
    if (field === 'monthlyGoal') {
      setPostingSettings(prev => ({
        ...prev,
        monthlyGoal: typeof value === 'number' ? value : parseInt(value) || 0
      }))
    } else if (field === 'feed' || field === 'reel' || field === 'story') {
      // 形式別配分の調整（合計100%になるように自動調整）
      const newDistribution = { ...postingSettings.formatDistribution }
      const numValue = typeof value === 'number' ? value : parseInt(value) || 0
      
      if (field === 'feed') {
        newDistribution.feed = Math.max(0, Math.min(100, numValue))
        const remaining = 100 - newDistribution.feed
        newDistribution.reel = Math.round(remaining * 0.6)
        newDistribution.story = remaining - newDistribution.reel
      } else if (field === 'reel') {
        newDistribution.reel = Math.max(0, Math.min(100, numValue))
        const remaining = 100 - newDistribution.reel
        newDistribution.feed = Math.round(remaining * 0.7)
        newDistribution.story = remaining - newDistribution.feed
      } else if (field === 'story') {
        newDistribution.story = Math.max(0, Math.min(100, numValue))
        const remaining = 100 - newDistribution.story
        newDistribution.feed = Math.round(remaining * 0.7)
        newDistribution.reel = remaining - newDistribution.feed
      }
      
      setPostingSettings(prev => ({
        ...prev,
        formatDistribution: newDistribution
      }))
    } else if (field === 'scheduleDensity') {
      setPostingSettings(prev => ({
        ...prev,
        scheduleDensity: value as 'low' | 'medium' | 'high'
      }))
    }
  }

  // 投稿密度の説明
  const getDensityDescription = (density: string) => {
    switch (density) {
      case 'low':
        return '1日1-2投稿（月30-60投稿）'
      case 'medium':
        return '1日3-4投稿（月90-120投稿）'
      case 'high':
        return '1日5-10投稿（月150-300投稿）'
      default:
        return ''
    }
  }

  // 計算された投稿数
  const calculatedPosts = {
    feed: postingSettings.monthlyGoal ? Math.round(postingSettings.monthlyGoal * postingSettings.formatDistribution.feed / 100) : 0,
    reel: postingSettings.monthlyGoal ? Math.round(postingSettings.monthlyGoal * postingSettings.formatDistribution.reel / 100) : 0,
    story: postingSettings.monthlyGoal ? Math.round(postingSettings.monthlyGoal * postingSettings.formatDistribution.story / 100) : 0
  }

  // BFFを活用したスケジュールデータ生成
  const generateRAGBasedScheduleData = async () => {
    if (!user || !planData) {
      return generateBasicFallbackSchedule()
    }

    // 一時的にRAG検索をスキップしてAIフォールバックのみを使用
    console.log('⚠️ RAG検索を一時的にスキップしてAIフォールバックを使用します')
    return await generateAIFallbackSchedule()
  }

  // フロントエンドでは重い処理を削除し、BFFのAPI呼び出しのみに簡素化

  // AI出力フォールバック用のスケジュール生成
  const generateAIFallbackSchedule = async () => {
    if (!user || !planData) {
      return generateBasicFallbackSchedule()
    }

    try {
      const idToken = await getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }
      
      // AI出力でスケジュール生成
      const aiResponse = await fetch('/api/tool/instagram/schedule/ai-fallback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          userId: user.id,
          planData: planData,
          postingSettings: postingSettings
        })
      })

      if (!aiResponse.ok) {
        throw new Error('AIフォールバック生成に失敗しました')
      }

      const aiResult = await aiResponse.json()
      if (!aiResult.success) {
        throw new Error(aiResult.error || 'AIフォールバック生成に失敗しました')
      }

      return aiResult.data
    } catch (error) {
      console.error('AIフォールバック生成エラー:', error)
      return generateBasicFallbackSchedule()
    }
  }

  // 基本的なフォールバック（業界非依存）
  const generateBasicFallbackSchedule = () => {
    const totalDays = 31
    
    return {
      story: Array.from({ length: totalDays }, (_, i) => ({
        day: i + 1,
        content: i % 3 === 0 ? '今日のハイライト' : 
                 i % 3 === 1 ? '商品・サービス紹介' : 'ライフスタイル',
        hashtags: '#Signal #日常 #ライフスタイル',
        expectedKPI: '-',
        status: 'planned',
        timing: '09:00',
        purpose: '基本配信'
      })),
      feed: Array.from({ length: totalDays }, (_, i) => ({
        day: i + 1,
        content: i % 4 === 0 ? '新商品・サービス紹介' : 
                 i % 4 === 1 ? 'ハウツー記事' : 
                 i % 4 === 2 ? 'お客様の声' : 'キャンペーン告知',
        hashtags: '#Signal #情報発信 #ハウツー',
        expectedKPI: '-',
        status: 'planned',
        timing: '12:00',
        purpose: '基本配信'
      })),
      reel: Array.from({ length: totalDays }, (_, i) => ({
        day: i + 1,
        content: i % 5 === 0 ? 'ハウツー動画' : 
                 i % 5 === 1 ? '商品・サービスレビュー' : 
                 i % 5 === 2 ? 'ライフスタイル' : 
                 i % 5 === 3 ? 'Q&A' : 'トレンド',
        hashtags: '#Signal #リール #トレンド',
        expectedKPI: '-',
        status: 'planned',
        timing: '18:00',
        purpose: '基本配信'
      }))
    }
  }

  // 重い処理はBFFに移行済み - フロントエンドは軽量化完了

  // スケジュールデータの状態管理
  const [scheduleData, setScheduleData] = useState<any>(null)
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false)
  
  // プロンプトテンプレートの状態管理
  const [promptTemplates, setPromptTemplates] = useState<any>(null)
  const [showPromptTemplates, setShowPromptTemplates] = useState(false)
  
  // カレンダー・改善ポイントの状態管理
  const [calendarData, setCalendarData] = useState<any>(null)
  const [improvementPoints, setImprovementPoints] = useState<any>(null)

  // プロンプトテンプレートを取得
  const fetchPromptTemplates = async () => {
    if (!user) return

    try {
      const idToken = await getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }
      const response = await fetch(`/api/tool/instagram/schedule/prompt-templates?userId=${user.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setPromptTemplates(result.data)
        }
      }
    } catch (error) {
      console.error('プロンプトテンプレート取得エラー:', error)
    }
  }

  // カレンダーデータと改善ポイントを取得
  const fetchCalendarData = async () => {
    if (!user || !planData) return

    try {
      const idToken = await getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }
      const response = await fetch('/api/tool/instagram/schedule/calendar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          userId: user.id,
          planData: planData,
          currentDate: currentDate.toISOString()
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          console.log('📅 カレンダーデータ取得成功:', result.data.calendar)
          setCalendarData(result.data.calendar)
          setImprovementPoints(result.data.improvementPoints)
        }
      } else {
        console.error('カレンダーデータ取得失敗:', response.status)
      }
    } catch (error) {
      console.error('カレンダーデータ取得エラー:', error)
    }
  }

  // スケジュールデータを生成
  useEffect(() => {
    const generateSchedule = async () => {
      if (!user || !planData) return
      
      setIsGeneratingSchedule(true)
      try {
        const data = await generateRAGBasedScheduleData()
        setScheduleData(data)
      } catch (error) {
        console.error('スケジュール生成エラー:', error)
        const fallbackData = generateBasicFallbackSchedule()
        setScheduleData(fallbackData)
      } finally {
        setIsGeneratingSchedule(false)
      }
    }

    generateSchedule()
  }, [user, planData])

  // カレンダーデータを取得
  useEffect(() => {
    if (user && planData) {
      fetchCalendarData()
    }
  }, [user, planData, currentDate])

  // 現在のページの投稿を取得
  const getCurrentPagePosts = () => {
    if (!scheduleData) return []
    const startIndex = (currentPage - 1) * postsPerPage
    const endIndex = startIndex + postsPerPage
    return scheduleData[activeTab]?.slice(startIndex, endIndex) || []
  }

  // 総ページ数を計算
  const totalPages = scheduleData ? Math.ceil(scheduleData[activeTab]?.length / postsPerPage) : 0

  // 投稿クリック時のモーダル表示
  const handlePostClick = (post: any, postNumber: number) => {
    setSelectedPost({ ...post, postNumber })
    setShowModal(true)
  }

  // モーダルを閉じる
  const closeModal = () => {
    setShowModal(false)
    setSelectedPost(null)
  }



  // 簡素化されたAI推論データ生成（BFFで処理済みのデータを使用）
  const getAIReasoning = (post: any, postType: string) => {
    // BFFで生成されたデータをそのまま使用
    return {
      titleReasoning: post.titleReasoning || '共感→価値→ギフト紹介の流れで、保存訴求を重視した構成',
      contentStrategy: post.contentStrategy || '冒頭で興味を引き、中盤で価値を提供、最後に行動を促す',
      targetAudience: planData?.planInfo?.targetAudience || 'ターゲット層',
      postingTiming: post.timing ? `${post.timing}が最適` : '朝9時（通勤時間帯）、夕方6時（帰宅時間帯）が最適'
    }
  }

  // RAGベースのAI生成ボタンの処理
  const handleAIGenerate = async () => {
    if (!user || !planData) {
      alert('planデータが必要です')
      return
    }

    setIsGenerating(true)
    try {
      // RAGシステムを活用したスケジュール生成
      const ragBasedData = await generateRAGBasedScheduleData()
      setScheduleData(ragBasedData)
      setScheduleGenerated(true)
      setCurrentPage(1) // 生成後は1ページ目に戻る
      
      // プロンプトテンプレートとカレンダーデータも取得
      await Promise.all([
        fetchPromptTemplates(),
        fetchCalendarData()
      ])
      
      console.log('✅ RAGベーススケジュール生成成功:', ragBasedData)
      
      // 必要に応じてサーバーに保存
      try {
        const idToken = await getIdToken()
        if (!idToken) {
          throw new Error('認証トークンの取得に失敗しました')
        }
        await fetch('/api/tool/instagram/schedule', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            action: 'save_schedule',
            scheduleData: ragBasedData,
            postingSettings: postingSettings
          })
        })
      } catch (saveError) {
        console.warn('スケジュール保存エラー（処理は継続）:', saveError)
      }
    } catch (error) {
      console.error('❌ RAGスケジュール生成エラー:', error)
      // フォールバックとして基本的なスケジュールを生成
      const fallbackData = generateBasicFallbackSchedule()
      setScheduleData(fallbackData)
      setScheduleGenerated(true)
      setCurrentPage(1)
      console.log('🔄 フォールバックスケジュールを生成しました')
    } finally {
      setIsGenerating(false)
    }
  }

  // 月の切り替え機能
  const changeMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev)
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1)
      } else {
        newDate.setMonth(newDate.getMonth() + 1)
      }
      return newDate
    })
  }

  // 今日の日付を取得
  const today = new Date()
  const isToday = (day: number) => {
    return today.getDate() === day && 
           today.getMonth() === currentMonth && 
           today.getFullYear() === currentYear
  }

  // 月の日数を取得
  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate()
  }

  // 月の開始曜日を取得
  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay()
  }

  // プランで取得した期間を取得（BFFから取得したデータを使用）
  const getPlanPeriod = () => {
    return calendarData?.planPeriod || 31
  }

  // プラン期間の表示名を取得（BFFから取得したデータを使用）
  const getPlanPeriodDisplay = () => {
    return calendarData?.planPeriodDisplay || '1ヶ月'
  }

  // 改善ポイントの日付かどうかを判定（プラン期間内のみ）
  const isImprovementDay = (day: number) => {
    const planPeriod = getPlanPeriod()
    if (day > planPeriod) return false
    
    // 木曜日（4）と日曜日（0）を改善ポイントとする
    const date = new Date(currentYear, currentMonth, day)
    const dayOfWeek = date.getDay()
    return dayOfWeek === 4 || dayOfWeek === 0
  }

  // 月間振り返りの日付かどうかを判定（プラン期間内のみ）
  const isMonthlyReviewDay = (day: number) => {
    const planPeriod = getPlanPeriod()
    if (day > planPeriod) return false
    
    // 月初（1日）、月中（15日）、月末（プラン期間の最終日）を振り返り日とする
    return day === 1 || day === 15 || day === planPeriod
  }

  // カレンダーの日付配列を取得（BFFから取得したデータを使用）
  const getCalendarDays = () => {
    return calendarData?.days || []
  }

  // 投稿タイプに応じた色とアイコン
  const getPostTypeStyle = (type: 'story' | 'feed' | 'reel') => {
    switch (type) {
      case 'story':
        return { bg: 'bg-green-100', border: 'border-green-300', text: 'text-green-800' }
      case 'feed':
        return { bg: 'bg-blue-100', border: 'border-blue-300', text: 'text-blue-800' }
      case 'reel':
        return { bg: 'bg-purple-100', border: 'border-purple-300', text: 'text-purple-800' }
    }
  }

  return (
    <div className="space-y-8">
      {/* ヘッダーセクション */}
      <div className="bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 rounded-2xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">投稿スケジュール</h1>
            <p className="text-white/90 text-lg">AIが生成した戦略的な投稿スケジュール</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">📅</div>
            <div className="text-white/80">スケジュール</div>
          </div>
        </div>
      </div>

      <main className="schedule-page">
        {/* Plan内容表示 */}
        <div className="plan-content-display bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 flex items-center">
              <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg p-2 mr-3">
                📋
              </span>
              Plan内容（戦略データ）
              {planData?.isRecommended && (
                <span className="ml-2 inline-block px-2 py-1 bg-orange-100 text-orange-700 text-xs rounded-full">
                  <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  おすすめ投稿数で調整済み
                </span>
              )}
            </h2>
            <Link 
              href="/tool/instagram/plan" 
              className="inline-flex items-center px-4 py-2 bg-[#ff8a15] hover:bg-[#e67a0d] text-white text-sm font-medium rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              計画設定に戻る
            </Link>
          </div>
          
          {isLoadingPlan ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#ff8a15] mx-auto mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">planデータを読み込み中...</p>
            </div>
          ) : planError ? (
            <div className="text-center py-8">
              <p className="text-red-600 dark:text-red-400 mb-4">{planError}</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                planページで計画を作成してから再度お試しください
              </p>
            </div>
          ) : planData ? (
            <div>
              <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>デバッグ情報:</strong> プランデータ取得成功 - {JSON.stringify(planData, null, 2)}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="font-medium text-slate-700 dark:text-slate-300 mb-2">ブランド名</h3>
                <p className="text-slate-800 dark:text-slate-200">{planData.planInfo.brandName}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="text-xl font-bold text-[#ff8a15] mb-2">
                  {planData.postingSettings.monthlyGoal || '未設定'}投稿/月
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">月間目標</p>
                {planData.isRecommended && (
                  <p className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                    おすすめ投稿数で調整済み
                  </p>
                )}
                {/* デバッグ情報 */}
                <div className="mt-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded text-xs">
                  <p className="text-yellow-700 dark:text-yellow-300">
                    <strong>デバッグ:</strong> monthlyGoal = {planData.postingSettings.monthlyGoal || 'null'}
                  </p>
                </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="font-medium text-slate-700 dark:text-slate-300 mb-2">ターゲット層</h3>
                <p className="text-slate-800 dark:text-slate-200">{planData.planInfo.targetAudience}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="font-medium text-slate-700 dark:text-slate-300 mb-2">戦略</h3>
                <p className="text-slate-800 dark:text-slate-200">{planData.planInfo.strategy}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="font-medium text-slate-700 dark:text-slate-300 mb-2">注力商品</h3>
                <p className="text-slate-800 dark:text-slate-200">{planData.planInfo.focusProducts}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="font-medium text-slate-700 dark:text-slate-300 mb-2">KPI</h3>
                <p className="text-slate-800 dark:text-slate-200">{planData.planInfo.kpi}</p>
              </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-yellow-600 text-2xl">⚠️</span>
              </div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                プランデータが取得できません
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-4">
                planページで計画を作成してから再度お試しください
              </p>
              <Link 
                href="/tool/instagram/plan" 
                className="inline-flex items-center px-4 py-2 bg-[#ff8a15] hover:bg-[#e67a0d] text-white text-sm font-medium rounded-lg transition-colors duration-200"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                計画設定に移動
              </Link>
            </div>
          )}
        </div>

        {/* planページの設定を表示 */}
        <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200">
              <svg className="w-6 h-6 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              planページの設定
            </h2>
            <Link 
              href="/tool/instagram/plan" 
              className="inline-flex items-center px-4 py-2 bg-[#ff8a15] hover:bg-[#e67a0d] text-white text-sm font-medium rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
            >
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              計画設定に戻る
            </Link>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            planページで設定した投稿戦略が自動的に反映されます
          </p>
          
          {planData ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="font-medium text-slate-900 dark:text-white mb-2">
                  <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  投稿設定
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  月間目標: <span className="font-medium">{postingSettings.monthlyGoal}投稿</span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  フィード: <span className="font-medium">{postingSettings.formatDistribution.feed}%</span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  リール: <span className="font-medium">{postingSettings.formatDistribution.reel}%</span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  ストーリー: <span className="font-medium">{postingSettings.formatDistribution.story}%</span>
                </p>
              </div>
              
              <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                <h3 className="font-medium text-slate-900 dark:text-white mb-2">
                  <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  戦略情報
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  ブランド: <span className="font-medium">{planData.brandName}</span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  ターゲット: <span className="font-medium">{planData.targetAudience}</span>
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  戦略: <span className="font-medium">{planData.strategy}</span>
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-slate-500 dark:text-slate-400">
                planページで戦略を設定してください
              </p>
            </div>
          )}
        </div>

        {/* AI生成ボタン */}
        <div className="ai-generation-section mb-8 text-center">
          <button
            onClick={handleAIGenerate}
            disabled={isGenerating}
            className={`px-8 py-4 rounded-lg font-semibold text-lg transition-all ${
              isGenerating 
                ? 'bg-slate-400 cursor-not-allowed' 
                : 'bg-[#ff8a15] hover:bg-orange-600 hover:scale-105'
            } text-white shadow-lg`}
          >
            {isGenerating ? (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                <span>AI生成中...</span>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <span>🤖</span>
                <span>AIで投稿スケジュールを生成</span>
              </div>
            )}
          </button>
          {scheduleGenerated && (
            <div className="mt-4 space-y-2">
              <p className="text-green-600 dark:text-green-400 text-sm">
                ✅ AIが投稿スケジュールを生成しました！
              </p>
              {promptTemplates && (
                <button
                  onClick={() => setShowPromptTemplates(!showPromptTemplates)}
                  className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white text-sm rounded-lg transition-colors"
                >
                  {showPromptTemplates ? 'プロンプトテンプレートを隠す' : 'プロンプトテンプレートを表示'}
                </button>
              )}
            </div>
          )}
        </div>

         {/* 統計情報 */}
         {scheduleGenerated && (
          <div className="stats-section mt-4 mb-2 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
              <div className="text-2xl font-bold text-[#ff8a15]">{postingSettings.monthlyGoal}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">総投稿数</div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
              <div className="text-2xl font-bold text-blue-600">{calculatedPosts.feed}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">フィード投稿</div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
              <div className="text-2xl font-bold text-purple-600">{calculatedPosts.reel}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">リール投稿</div>
            </div>
            <div className="bg-white dark:bg-slate-800 rounded-lg p-4 shadow-sm border border-slate-200 dark:border-slate-700 text-center">
              <div className="text-2xl font-bold text-green-600">{calculatedPosts.story}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">ストーリー投稿</div>
            </div>
          </div>
        )}

        {/* プロンプトテンプレート表示 */}
        {showPromptTemplates && promptTemplates && (
          <div className="prompt-templates-section mb-8">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
                <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                プロンプトテンプレート
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                成功パターンから生成されたプロンプトテンプレートとAI生成テンプレートを表示します
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* ストーリー */}
                <div className="space-y-3">
                  <h4 className="font-medium text-green-600 dark:text-green-400 flex items-center">
                    <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
                    ストーリー
                  </h4>
                  <div className="space-y-2">
                    {promptTemplates.story?.map((template: any, index: number) => (
                      <div key={index} className="p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-xs px-2 py-1 rounded ${
                            template.category === 'successful' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {template.category === 'successful' ? '成功パターン' : 'AI生成'}
                          </span>
                          {template.kpi > 0 && (
                            <span className="text-xs text-slate-500">KPI: {template.kpi}</span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{template.prompt}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* フィード */}
                <div className="space-y-3">
                  <h4 className="font-medium text-blue-600 dark:text-blue-400 flex items-center">
                    <span className="w-3 h-3 bg-blue-500 rounded-full mr-2"></span>
                    フィード
                  </h4>
                  <div className="space-y-2">
                    {promptTemplates.feed?.map((template: any, index: number) => (
                      <div key={index} className="p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-xs px-2 py-1 rounded ${
                            template.category === 'successful' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {template.category === 'successful' ? '成功パターン' : 'AI生成'}
                          </span>
                          {template.kpi > 0 && (
                            <span className="text-xs text-slate-500">KPI: {template.kpi}</span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{template.prompt}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* リール */}
                <div className="space-y-3">
                  <h4 className="font-medium text-purple-600 dark:text-purple-400 flex items-center">
                    <span className="w-3 h-3 bg-purple-500 rounded-full mr-2"></span>
                    リール
                  </h4>
                  <div className="space-y-2">
                    {promptTemplates.reel?.map((template: any, index: number) => (
                      <div key={index} className="p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-xs px-2 py-1 rounded ${
                            template.category === 'successful' 
                              ? 'bg-green-100 text-green-800' 
                              : 'bg-blue-100 text-blue-800'
                          }`}>
                            {template.category === 'successful' ? '成功パターン' : 'AI生成'}
                          </span>
                          {template.kpi > 0 && (
                            <span className="text-xs text-slate-500">KPI: {template.kpi}</span>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{template.prompt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* タブ切り替え */}
        <div className="tabs-section mt-4 mb-6">
          <div className="flex space-x-1 bg-slate-100 dark:bg-slate-700 p-1 rounded-lg">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as 'story' | 'feed' | 'reel')}
                className={`flex-1 flex items-center justify-center space-x-2 px-4 py-3 rounded-md font-medium transition-all ${
                  activeTab === tab.id
                    ? `${tab.color} text-white shadow-md`
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        

        {/* ローディング状態 */}
        {isGeneratingSchedule && (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#ff8a15] mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">
              RAGシステムで過去の戦略データを分析中...
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-500 mt-2">
              あなたの成功パターンを学習して最適なスケジュールを生成しています
            </p>
          </div>
        )}

        {/* 2カラムレイアウト: エクセル表 + カレンダー */}
        {scheduleGenerated && !isGeneratingSchedule && (
          <div className="schedule-layout grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* 左カラム: エクセル表形式 */}
            <div className="schedule-table-section">
              <div className="schedule-table-container bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="p-6 border-b border-slate-200 dark:border-slate-600">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                        {tabs.find(t => t.id === activeTab)?.label} 投稿スケジュール（1月）
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                        各投稿をクリックすると詳細情報が表示されます
                      </p>
                    </div>
                    <Link 
                      href="/tool/instagram/lab"
                      className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-medium rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                      ラボで実験
                    </Link>
                  </div>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-slate-50 dark:bg-slate-700">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-600">
                          番号
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-600">
                          投稿内容
                        </th>
                        <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300 border-r border-slate-200 dark:border-slate-600">
                          ハッシュタグ
                        </th>

                        <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                          アクション
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-600">
                      {getCurrentPagePosts().map((post: any, index: number) => (
                        <tr 
                          key={post.day} 
                          className="hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          onClick={() => handlePostClick(post, (currentPage - 1) * postsPerPage + index + 1)}
                        >
                          <td className="px-4 py-3 border-r border-slate-200 dark:border-slate-600">
                            <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                              {(currentPage - 1) * postsPerPage + index + 1}
                            </div>
                          </td>
                          <td className="px-4 py-3 border-r border-slate-200 dark:border-slate-600">
                            <div className="text-sm text-slate-800 dark:text-slate-200">
                              {post.content}
                            </div>
                          </td>
                          <td className="px-4 py-3 border-r border-slate-200 dark:border-slate-600">
                            <div className="text-sm text-slate-600 dark:text-slate-400">
                              {post.hashtags}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                              getPostTypeStyle(activeTab).bg
                            } ${getPostTypeStyle(activeTab).text}`}>
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="ml-1">詳細</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ページネーション */}
                {totalPages > 1 && (
                  <div className="pagination mt-4 flex justify-center space-x-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      ←
                    </button>
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 rounded-md text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      →
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 右カラム: 期間カレンダー */}
            <div className="calendar-section">
              <div className="period-calendar bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                    <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    {calendarData?.isMonthly ? '月間カレンダー' : `${calendarData?.planPeriodDisplay || getPlanPeriodDisplay()}カレンダー`}
                  </h3>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => changeMonth('prev')}
                      className="p-2 text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-100 transition-colors duration-200"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    </button>
                    <span className="text-lg font-medium text-slate-700 dark:text-slate-300 min-w-[120px] text-center">
                      {calendarData?.isMonthly 
                        ? `${calendarData.year}年 ${calendarData.month + 1}月`
                        : `${calendarData?.planPeriodDisplay || getPlanPeriodDisplay()}期間 (${calendarData?.year || currentYear}年${(calendarData?.month || currentMonth) + 1}月開始)`
                      }
                    </span>
                    <button
                      onClick={() => changeMonth('next')}
                      className="p-2 text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-100 transition-colors duration-200"
                    >
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </button>
                    <button
                      onClick={() => {
                        setCurrentDate(new Date())
                        setCurrentMonth(new Date().getMonth())
                        setCurrentYear(new Date().getFullYear())
                      }}
                      className="px-3 py-1 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
                    >
                      今日
                    </button>
                  </div>
                </div>
                
                {/* カレンダーヘッダー */}
                <div className="calendar-header grid grid-cols-7 gap-1 mb-2">
                  {['日', '月', '火', '水', '木', '金', '土'].map((day) => (
                    <div key={day} className="text-center text-sm font-medium text-slate-600 dark:text-slate-400 py-2">
                      {day}
                    </div>
                  ))}
                </div>
                
                {/* カレンダーグリッド */}
                <div className="calendar-grid grid grid-cols-7 gap-1">
                  {(calendarData?.days || []).map((dayData: any, index: number) => {
                    // 投稿予定の確認（期間内のみ）
                    const hasPost = dayData.isCurrentMonth && scheduleData?.[activeTab]?.some((post: any) => post.day === dayData.day)
                    
                    return (
                      <div
                        key={`${dayData.month}-${dayData.day}-${index}`}
                        className={`calendar-day min-h-[60px] p-2 border border-slate-200 dark:border-slate-600 rounded text-center relative ${
                          !dayData.isCurrentMonth ? 'opacity-40' : ''
                        } ${isToday(dayData.day) && dayData.isCurrentMonth ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/20' : ''}`}
                      >
                        <div className={`text-sm font-medium mb-1 ${
                          dayData.isCurrentMonth 
                            ? 'text-slate-800 dark:text-slate-200' 
                            : 'text-slate-400 dark:text-slate-500'
                        }`}>
                          {dayData.day}
                          {dayData.monthIndex !== undefined && dayData.monthIndex !== currentMonth && (
                            <div className="text-xs text-slate-500">
                              {dayData.monthIndex + 1}月
                            </div>
                          )}
                        </div>
                        
                        {/* 投稿予定の表示 */}
                        {hasPost && (
                          <div className={`w-2 h-2 rounded-full mx-auto mb-1 ${
                            activeTab === 'feed' ? 'bg-blue-500' :
                            activeTab === 'reel' ? 'bg-purple-500' :
                            'bg-green-500'
                          }`}></div>
                        )}
                        
                        {/* 改善ポイントのアイコン（プラン期間内の現在の月のみ） */}
                        {dayData.isCurrentMonth && isImprovementDay(dayData.day) && (
                          <div className="absolute top-1 right-1">
                            <span className="text-xs bg-yellow-100 text-yellow-800 px-1 py-0.5 rounded">
                              <svg className="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            </span>
                          </div>
                        )}
                        
                        {/* 月間振り返りのアイコン（プラン期間内の現在の月のみ） */}
                        {dayData.isCurrentMonth && isMonthlyReviewDay(dayData.day) && (
                          <div className="absolute bottom-1 right-1">
                            <span className="text-xs bg-blue-100 text-blue-800 px-1 py-0.5 rounded">
                              <svg className="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </span>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
                
                {/* カレンダー凡例 */}
                <div className="calendar-legend mt-4 space-y-3">
                  <div className="text-center text-sm font-medium text-slate-700 dark:text-slate-300">
                    プラン期間: {calendarData?.planPeriodDisplay || getPlanPeriodDisplay()} ({calendarData?.planPeriod || getPlanPeriod()}日間)
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-blue-500 rounded"></div>
                      <span className="text-slate-600 dark:text-slate-400">フィード投稿</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-purple-500 rounded"></div>
                      <span className="text-slate-600 dark:text-slate-400">リール投稿</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-green-500 rounded"></div>
                      <span className="text-slate-600 dark:text-slate-400">ストーリー投稿</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <svg className="w-3 h-3 text-yellow-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      <span className="text-slate-600 dark:text-slate-400">改善ポイント</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <svg className="w-3 h-3 text-blue-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-slate-600 dark:text-slate-400">月間振り返り</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 改善ポイント・注意ラベル */}
              {improvementPoints && (
                <div className="improvement-points bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
                    <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {improvementPoints.title}
                  </h3>
                
                <div className="space-y-4">
                  {/* 毎週チェック項目 */}
                  <div className="weekly-checkpoints">
                    <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center">
                      <svg className="w-4 h-4 text-blue-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      {improvementPoints?.weeklyCheckpoints?.title || '毎週チェック項目'}
                    </h4>
                    <div className="space-y-2">
                      {(improvementPoints?.weeklyCheckpoints?.items || [
                        { icon: '🔄', text: '毎週木曜: 投稿振り返り・改善ポイント特定' },
                        { icon: '📊', text: '毎週日曜: パフォーマンス分析・投稿タイミング調整' }
                      ]).map((item: any, index: number) => (
                        <div key={index} className="flex items-center space-x-2 text-sm">
                          <span className="text-yellow-600">{item.icon}</span>
                          <span className="text-slate-600 dark:text-slate-400">{item.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 隔週チェック項目 */}
                  <div className="biweekly-checkpoints">
                    <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center">
                      <svg className="w-4 h-4 text-purple-500 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      隔週チェック項目
                    </h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2 text-sm">
                        <svg className="w-3 h-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                        <span className="text-slate-600 dark:text-slate-400">2週に1回: コンテンツ最適化・ハッシュタグ戦略見直し</span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="text-orange-600">🎯</span>
                        <span className="text-slate-600 dark:text-slate-400">2週に1回: ターゲット層分析・競合分析</span>
                      </div>
                    </div>
                  </div>

                  {/* 期間チェック項目 */}
                  <div className="period-checkpoints">
                    <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center">
                      <span className="text-red-500 mr-2">📈</span>
                      {getPlanPeriod() <= 31 ? '月間チェック項目' : `${getPlanPeriodDisplay()}期間チェック項目`}
                    </h4>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="text-red-600">📋</span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {getPlanPeriod() <= 31 ? '月初' : '期間開始'}: 計画見直し・戦略調整
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="text-indigo-600">🔍</span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {getPlanPeriod() <= 31 ? '月中' : '期間中間'}: 中間振り返り・軌道修正
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 text-sm">
                        <span className="text-pink-600">📊</span>
                        <span className="text-slate-600 dark:text-slate-400">
                          {getPlanPeriod() <= 31 ? '月末' : '期間終了'}: 期間振り返り・次期計画策定
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 注意ラベル */}
                  <div className="attention-labels mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg">
                    <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
                      ⚠️ 重要な注意点
                    </h4>
                    <div className="space-y-2 text-sm text-yellow-700 dark:text-yellow-300">
                      <p>• 2周目で伸び悩んだら計画を見直しましょう</p>
                      <p>• 毎週木曜は投稿振り返りの日です</p>
                      <p>• {getPlanPeriod() <= 31 ? '月末' : '期間終了時'}は戦略の見直しタイミングです</p>
                      <p>• パフォーマンスが悪い週は翌週の戦略を調整しましょう</p>
                      {getPlanPeriod() > 31 && (
                        <p>• {getPlanPeriodDisplay()}期間中は定期的な進捗確認が重要です</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              )}
            </div>
          </div>
        )}

        {/* 未生成時の表示 */}
        {!scheduleGenerated && (
          <div className="empty-state text-center py-16">
            <div className="text-6xl mb-4">📅</div>
            <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-2">
              スケジュールが生成されていません
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              上記の「AIで投稿スケジュールを生成」ボタンを押すと、<br />
              planページの戦略をもとに月間投稿スケジュールが自動生成されます
            </p>
          </div>
        )}

       

                 {/* 投稿詳細モーダル */}
         {showModal && selectedPost && (
           <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
             <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-md max-h-[80vh] overflow-hidden">
               {/* モーダルヘッダー */}
               <div className="p-4 border-b border-slate-200 dark:border-slate-600">
                 <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200">
                   📊 投稿詳細 #{selectedPost.postNumber}
                 </h3>
               </div>
               
               {/* モーダルコンテンツ（スクロール可能） */}
               <div className="p-4 overflow-y-auto max-h-[calc(80vh-120px)]">
                 {/* 基本情報 */}
                 <div className="mb-4">
                   <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-2">基本情報</h4>
                   <div className="space-y-2 text-sm">
                     <p className="text-slate-600 dark:text-slate-400">
                       <span className="font-medium">投稿日:</span> {selectedPost.day}日
                     </p>
                     <p className="text-slate-600 dark:text-slate-400">
                       <span className="font-medium">内容:</span> {selectedPost.content}
                     </p>
                     <p className="text-slate-600 dark:text-slate-400">
                       <span className="font-medium">ハッシュタグ:</span> {selectedPost.hashtags}
                     </p>
                   </div>
                 </div>



                 {/* AI推論 */}
                 <div className="mb-4">
                   <h4 className="font-medium text-slate-700 dark:text-slate-300 mb-3">🤖 AI推論</h4>
                   <div className="bg-slate-50 dark:bg-slate-700 p-3 rounded-lg space-y-2">
                     <p className="text-xs text-slate-600 dark:text-slate-400">
                       <span className="font-medium">タイトル根拠:</span> {getAIReasoning(selectedPost, activeTab).titleReasoning}
                     </p>
                     <p className="text-xs text-slate-600 dark:text-slate-400">
                       <span className="font-medium">コンテンツ戦略:</span> {getAIReasoning(selectedPost, activeTab).contentStrategy}
                     </p>
                     <p className="text-xs text-slate-600 dark:text-slate-400">
                       <span className="font-medium">ターゲット層:</span> {getAIReasoning(selectedPost, activeTab).targetAudience}
                     </p>
                     <p className="text-xs text-slate-600 dark:text-slate-400">
                       <span className="font-medium">投稿タイミング:</span> {getAIReasoning(selectedPost, activeTab).postingTiming}
                     </p>
                   </div>
                 </div>
               </div>
               
               {/* モーダルフッター */}
               <div className="p-4 border-t border-slate-200 dark:border-slate-600 flex justify-end">
                 <button
                   onClick={closeModal}
                   className="px-4 py-2 bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-md hover:bg-slate-300 dark:hover:bg-slate-500 transition-colors"
                 >
                   閉じる
                 </button>
               </div>
             </div>
           </div>
         )}
      </main>
  )
}

// 将来使用予定のためコメントアウト
/*
export default function InstagramSchedulePage() {
  return (
    <ToolLayout 
      title="Instagram スケジュール" 
      subtitle="AIが生成した投稿スケジュールを管理しましょう"
    >
      <InstagramSchedulePageContent />
    </ToolLayout>
  )
}
*/

// 一時的にプレースホルダーページを表示
export default function InstagramSchedulePage() {
  return (
    <ToolLayout 
      title="Instagram スケジュール" 
      subtitle="この機能は準備中です"
    >
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-yellow-600 text-3xl">🚧</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
            スケジュール機能は準備中です
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            プランデータが作成された後に利用可能になります
          </p>
          <Link 
            href="/tool/instagram/plan" 
            className="inline-flex items-center px-6 py-3 bg-[#ff8a15] hover:bg-[#e67a0d] text-white font-medium rounded-lg transition-colors duration-200"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            計画設定に移動
          </Link>
        </div>
      </div>
    </ToolLayout>
  )
}