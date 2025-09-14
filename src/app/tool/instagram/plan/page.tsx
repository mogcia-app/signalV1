'use client'

import React, { useState, useEffect } from 'react'
import { useToolAuth } from '@/contexts/ToolAuthContext'
import ToolLayout from '../../components/ToolLayout'

// CSSアニメーション用のスタイル
const fadeInAnimation = `
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(20px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .animate-fadeIn {
    animation: fadeIn 0.5s ease-out;
  }
`

function InstagramPlanPageContent() {
  const { user, getIdToken } = useToolAuth()
  
  // ユーザー情報とAI設定
  const [userInfo, setUserInfo] = useState<any>(null)
  const [isLoadingUserInfo, setIsLoadingUserInfo] = useState(false)
  
  // フォーム状態管理
  const [formData, setFormData] = useState({
    goalName: '',
    planPeriod: '1ヶ月',
    currentFollowers: '',
    followerGain: '',
    goalCategory: '',
    otherGoal: '',
    targetAudience: '',
    aiHelpRequest: '',
    pastLearnings: '',
    brandConcept: '',
    colorVisual: '',
    tone: '',
    weeklyFocus: '',
    feedFreq: '',
    reelFreq: '',
    storyFreq: '',
    saveGoal: '',
    likeGoal: '',
    reachGoal: '',
    referenceAccounts: '',
    hashtagStrategy: '',
    constraints: '',
    freeMemo: ''
  })

  // UI状態管理
  const [selectedStrategies, setSelectedStrategies] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [showAiAdvice, setShowAiAdvice] = useState(false)
  const [isAiLoading, setIsAiLoading] = useState(false)
  const [showToast, setShowToast] = useState(false)
  
  // シミュレーション関連の状態
  const [simulationResult, setSimulationResult] = useState<any>(null)
  const [isSimulating, setIsSimulating] = useState(false)
  const [simulationError, setSimulationError] = useState('')
  const [debugInfo, setDebugInfo] = useState<any>(null)
  
  // 投稿数選択状態
  const [selectedPostingPlan, setSelectedPostingPlan] = useState<'user' | 'recommended'>('user')
  const [recommendedSimulation, setRecommendedSimulation] = useState<any>(null)

  // AI診断関連の状態
  const [aiAdviceResult, setAiAdviceResult] = useState<any>(null)
  const [isAiProcessing, setIsAiProcessing] = useState(false)
  const [aiError, setAiError] = useState('')
  const [ragStats, setRagStats] = useState<any>(null)

  // 保存モーダル関連の状態
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // ユーザー情報取得
  useEffect(() => {
    const fetchUserInfo = async () => {
      if (!user) return

      setIsLoadingUserInfo(true)
      try {
        const idToken = await getIdToken()
        if (!idToken) {
          throw new Error('認証トークンの取得に失敗しました')
        }
        console.log('🔄 ユーザー情報取得開始...')
        
        const response = await fetch('/api/auth/user-info', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({ idToken })
        })
        
        console.log('📡 API応答:', response.status, response.statusText)

        if (!response.ok) {
          // POSTが失敗した場合、GETも試してみる
          console.log('📡 POST失敗、GETを試行中...')
          const getResponse = await fetch('/api/auth/user-info', {
            method: 'GET',
            headers: { 
              'Authorization': `Bearer ${idToken}`
            }
          })
          
          if (getResponse.ok) {
            console.log('✅ GET成功')
            const getResponseData = await getResponse.json()
            const getData = getResponseData.userInfo // APIレスポンスは { userInfo: ... } の形式
            if (getData) {
              setUserInfo(getData)
              
              // AI設定からフォームを自動入力
              const instagramAI = getData?.aiProfiles?.instagram
              if (instagramAI) {
                setFormData(prev => ({
                  ...prev,
                  brandConcept: prev.brandConcept || instagramAI.businessType || '',
                  targetAudience: prev.targetAudience || instagramAI.targetAudience || '',
                  aiHelpRequest: prev.aiHelpRequest || instagramAI.painPoints || '',
                  goalName: prev.goalName || instagramAI.goals || ''
                }))
              }
              return // 成功したので処理終了
            }
          }
          
          // 両方失敗した場合
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
        }

        const responseData = await response.json()
        const userData = responseData.userInfo // APIレスポンスは { userInfo: ... } の形式
        if (userData) {
          setUserInfo(userData)
          
          // AI設定からフォームを自動入力
          const instagramAI = userData?.aiProfiles?.instagram
          if (instagramAI) {
            setFormData(prev => ({
              ...prev,
              brandConcept: prev.brandConcept || instagramAI.businessType || '',
              targetAudience: prev.targetAudience || instagramAI.targetAudience || '',
              aiHelpRequest: prev.aiHelpRequest || instagramAI.painPoints || '',
              goalName: prev.goalName || instagramAI.goals || ''
            }))
          }
        }
      } catch (error) {
        console.error('ユーザー情報取得エラー:', error)
        // ユーザーにエラーを表示（オプション）
        if (error instanceof Error) {
          console.error('詳細:', error.message)
        }
      } finally {
        setIsLoadingUserInfo(false)
      }
    }

    fetchUserInfo()
  }, [user])

  // フォーム入力ハンドラー
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  // 戦略選択ハンドラー
  const handleStrategyToggle = (strategy: string) => {
    setSelectedStrategies(prev => 
      prev.includes(strategy)
        ? prev.filter(s => s !== strategy)
        : [...prev, strategy]
    )
  }

  // カテゴリ選択ハンドラー
  const handleCategoryToggle = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    )
  }

  // 現実性チェックとおすすめ投稿数を計算
  const calculateRealisticPlan = (currentFollowers: number, targetGain: number, period: string) => {
    const current = currentFollowers
    const gain = targetGain
    const months = period === '1ヶ月' ? 1 : period === '3ヶ月' ? 3 : period === '6ヶ月' ? 6 : 12
    
    // 現実的なフォロワー増加率（月間）
    let realisticMonthlyGain = 0
    let isRealistic = false
    
    if (current < 100) {
      // 100人未満の場合、月間5-15%増加が現実的
      realisticMonthlyGain = Math.round(current * 0.1)
      isRealistic = gain <= realisticMonthlyGain * months
    } else if (current < 1000) {
      // 100-1000人の場合、月間3-8%増加が現実的
      realisticMonthlyGain = Math.round(current * 0.05)
      isRealistic = gain <= realisticMonthlyGain * months
    } else if (current < 10000) {
      // 1000-10000人の場合、月間2-5%増加が現実的
      realisticMonthlyGain = Math.round(current * 0.03)
      isRealistic = gain <= realisticMonthlyGain * months
    } else {
      // 10000人以上の場合、月間1-3%増加が現実的
      realisticMonthlyGain = Math.round(current * 0.02)
      isRealistic = gain <= realisticMonthlyGain * months
    }
    
    // おすすめ投稿数（月間100-200投稿以内）
    const recommendedMonthlyPosts = Math.min(200, Math.max(100, Math.round(realisticMonthlyGain * 2)))
    
    // 投稿タイプ別の配分
    const feedRatio = 0.4  // フィード40%
    const reelRatio = 0.35 // リール35%
    const storyRatio = 0.25 // ストーリー25%
    
    const recommendedPosts = {
      monthly: recommendedMonthlyPosts,
      weekly: Math.round(recommendedMonthlyPosts / 4),
      daily: Math.round(recommendedMonthlyPosts / 30),
      byType: {
        feed: Math.round(recommendedMonthlyPosts * feedRatio),
        reel: Math.round(recommendedMonthlyPosts * reelRatio),
        story: Math.round(recommendedMonthlyPosts * storyRatio)
      }
    }
    
    return {
      isRealistic,
      realisticMonthlyGain,
      recommendedPosts,
      reason: current < 100 
        ? 'フォロワー数が少ない場合、急激な増加は困難です。段階的な成長を目指しましょう。'
        : current < 1000
        ? '中規模アカウントの場合、安定した成長率を維持することが重要です。'
        : '大規模アカウントの場合、小さな改善でも大きな効果が期待できます。'
    }
  }

  // 計画保存
  const handleSavePlan = async () => {
    if (!user || !simulationResult) {
      alert('保存に必要な情報が不足しています。まずシミュレーションを実行してください。')
      return
    }

    try {
      console.log('💾 planデータ保存開始')

      const idToken = await getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }
      
      // planデータを構築
      const planData = {
        planData: formData,
        simulation: selectedPostingPlan === 'recommended' && recommendedSimulation ? recommendedSimulation : simulationResult,
        selectedPostingPlan: selectedPostingPlan,
        recommendedSimulation: recommendedSimulation,
        aiStrategy: aiAdviceResult || null, // aiStrategyを追加（AI診断が完了していない場合はnull）
        createdAt: new Date().toISOString()
      }

      const response = await fetch('/api/tool/instagram/save-master-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(planData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'planデータの保存に失敗しました')
      }

      const data = await response.json()
      console.log('✅ planデータ保存成功:', data.contextId)

      // 成功メッセージ表示
      setShowToast(true)
      setTimeout(() => setShowToast(false), 3000)

    } catch (error) {
      console.error('❌ planデータ保存エラー:', error)
      alert(error instanceof Error ? error.message : 'planデータの保存に失敗しました')
    }
  }

  // シミュレーション実行
  const handleRunSimulation = async () => {
    console.log('=== シミュレーション実行開始 ===')
    console.log('user:', user)
    console.log('formData:', formData)
    console.log('selectedStrategies:', selectedStrategies)
    console.log('selectedCategories:', selectedCategories)
    
    if (!user) {
      console.error('ユーザーがログインしていません')
      setSimulationError('ログインが必要です')
      return
    }

    if (!formData.followerGain || !formData.planPeriod) {
      console.error('必要な入力が不足しています:', { followerGain: formData.followerGain, planPeriod: formData.planPeriod })
      setSimulationError('目標フォロワー数と期間を入力してください')
      return
    }

    if (!formData.currentFollowers) {
      console.error('現在のフォロワー数が未入力です')
      setSimulationError('現在のフォロワー数を入力してください')
      return
    }

    console.log('バリデーション通過、シミュレーション実行中...')
    setIsSimulating(true)
    setSimulationError('')
    setDebugInfo(null)

    try {
      const idToken = await getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }
      console.log('IDトークン取得成功')
      
      const requestData = {
        followerGain: parseInt(formData.followerGain, 10),
        currentFollowers: parseInt(formData.currentFollowers, 10) || 0,
        planPeriod: formData.planPeriod,
        goalCategory: formData.goalCategory,
        strategyValues: selectedStrategies,
        postCategories: selectedCategories,
        hashtagStrategy: formData.tone,
        referenceAccounts: formData.brandConcept
      }

      console.log('シミュレーション実行リクエストデータ:', requestData)
      
      // デバッグ情報を画面に表示
      setDebugInfo({
        step: 'リクエスト送信中',
        requestData: requestData,
        timestamp: new Date().toLocaleTimeString()
      })

      const response = await fetch('/api/tool/instagram/simulation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(requestData)
      })

      console.log('API レスポンス状態:', response.status)
      const result = await response.json()
      console.log('API レスポンス結果:', result)

      // デバッグ情報を更新
      setDebugInfo((prev: any) => ({
        ...prev,
        step: 'レスポンス受信',
        response: result,
        status: response.status
      }))

      if (result.success) {
        console.log('シミュレーション成功！結果をセット:', result.data)
        
        // 月間投稿数が100を超える場合の現実性チェック
        const monthlyPosts = result.data.monthlyPostCount || 0
        let isRealistic = true
        let recommendedSimulationData = null
        
        if (monthlyPosts > 100) {
          isRealistic = false
          
          // おすすめ投稿数（月間100以下）
          const recommendedMonthlyPosts = Math.min(100, Math.max(50, Math.round(monthlyPosts * 0.4)))
          
          // 投稿タイプ別の配分
          const feedRatio = 0.4  // フィード40%
          const reelRatio = 0.35 // リール35%
          const storyRatio = 0.25 // ストーリー25%
          
          // 現実的なフォロワー増加率（月間）
          const currentFollowers = parseInt(formData.currentFollowers) || 100
          let realisticMonthlyGain = 0
          
          if (currentFollowers < 100) {
            realisticMonthlyGain = Math.round(currentFollowers * 0.1)
          } else if (currentFollowers < 1000) {
            realisticMonthlyGain = Math.round(currentFollowers * 0.05)
          } else if (currentFollowers < 10000) {
            realisticMonthlyGain = Math.round(currentFollowers * 0.03)
          } else {
            realisticMonthlyGain = Math.round(currentFollowers * 0.02)
          }
          
          // ユーザーが指定した期間に基づく総フォロワー増加数
          const planPeriod = formData.planPeriod
          const months = planPeriod === '1ヶ月' ? 1 : planPeriod === '3ヶ月' ? 3 : planPeriod === '6ヶ月' ? 6 : 12
          const totalRealisticGain = realisticMonthlyGain * months
          
          recommendedSimulationData = {
            monthlyPostCount: recommendedMonthlyPosts,
            weeklyTarget: Math.round(realisticMonthlyGain / 4),
            monthlyTarget: realisticMonthlyGain,
            totalTargetGain: totalRealisticGain,
            postsPerWeek: {
              feed: Math.round(recommendedMonthlyPosts * feedRatio / 4),
              reel: Math.round(recommendedMonthlyPosts * reelRatio / 4),
              story: Math.round(recommendedMonthlyPosts * storyRatio / 4)
            },
            workloadMessage: '現実的な投稿数です',
            isRecommended: true
          }
          
          setRecommendedSimulation(recommendedSimulationData)
        }
        
        // シミュレーション結果に現実性情報を追加
        const enhancedResult = {
          ...result.data,
          isRealistic: isRealistic,
          recommendedSimulation: recommendedSimulationData
        }
        
        setSimulationResult(enhancedResult)
        setShowToast(true)
        setTimeout(() => setShowToast(false), 3000)
        
        // 成功時の最終デバッグ情報
        setDebugInfo((prev: any) => ({
          ...prev,
          step: '完了',
          improvementTipsCount: result.data?.improvementTips?.length || 0,
          improvementTips: result.data?.improvementTips || []
        }))
      } else {
        console.error('シミュレーション失敗:', result.error)
        setSimulationError(result.error || 'シミュレーションに失敗しました')
        
        // エラー時のデバッグ情報
        setDebugInfo((prev: any) => ({
          ...prev,
          step: 'エラー',
          error: result.error,
          details: result.details
        }))
      }
    } catch (error) {
      console.error('シミュレーションエラー:', error)
      setSimulationError('シミュレーション処理中にエラーが発生しました')
    } finally {
      console.log('シミュレーション処理終了')
      setIsSimulating(false)
    }
  }

  // AI診断開始
  const handleStartAiDiagnosis = async () => {
    console.log('🔍 AI診断ボタンがクリックされました')
    console.log('🔍 user:', user ? 'ログイン済み' : '未ログイン')
    console.log('🔍 formData:', formData)
    
    if (!user) {
      console.log('❌ 認証エラー')
      setAiError('ログインが必要です')
      return
    }

    // 必須項目のバリデーション（AI設定も考慮）
    const instagramAI = userInfo?.aiProfiles?.instagram
    const hasBrandConcept = formData.brandConcept || instagramAI?.businessType
    const hasTargetAudience = formData.targetAudience || instagramAI?.targetAudience
    
    if (!hasBrandConcept || !hasTargetAudience) {
      setAiError('ブランドコンセプトとターゲット層は必須です。AI設定で事前に設定するか、フォームに直接入力してください。')
      return
    }

    setIsAiLoading(true)
    setAiError('')

    try {
      console.log('🤖 AI診断開始')

      const idToken = await getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }
      
      // AI設定情報も含めてリクエストデータを構築
      const instagramAI = userInfo?.aiProfiles?.instagram
      const requestData = {
        brandConcept: formData.brandConcept,
        targetAudience: formData.targetAudience,
        goalName: formData.goalName,
        goalCategory: formData.goalCategory,
        planPeriod: formData.planPeriod,
        currentFollowers: parseInt(formData.currentFollowers) || 0,
        followerGain: parseInt(formData.followerGain) || 0,
        strategyValues: selectedStrategies,
        aiHelpRequest: formData.aiHelpRequest,
        pastLearnings: formData.pastLearnings,
        // AI設定情報を追加
        aiProfile: instagramAI ? {
          businessType: instagramAI.businessType,
          targetAudience: instagramAI.targetAudience,
          contentStrategy: instagramAI.contentStrategy,
          painPoints: instagramAI.painPoints,
          teamStructure: instagramAI.teamStructure,
          goals: instagramAI.goals
        } : null,
        // シミュレーション結果要約を追加
        simulationSummary: simulationResult ? {
          monthlyPostCount: simulationResult.monthlyPostCount,
          feasibilityLevel: simulationResult.feasibilityLevel,
          feasibilityBadge: simulationResult.feasibilityBadge,
          weeklyTarget: simulationResult.weeklyTarget,
          workloadMessage: simulationResult.workloadMessage
        } : null
      }

      console.log('📤 AI診断リクエストデータ:', requestData)

      const response = await fetch('/api/tool/instagram/ai-advice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(requestData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'AI診断に失敗しました')
      }

      const data = await response.json()
      console.log('✅ AI診断レスポンス:', data)

      if (data.success && data.aiAdvice) {
        setAiAdviceResult(data.aiAdvice)
        setRagStats(data.ragStats) // RAG統計を保存
        setShowAiAdvice(true)
        console.log('✅ AI診断完了:', data.aiAdvice.strategy?.title)
        console.log('🧠 RAG統計:', data.ragStats)
        console.log('🔍 strategy.content 型:', typeof data.aiAdvice.strategy?.content)
        console.log('🔍 strategy.content 値:', data.aiAdvice.strategy?.content)
      } else {
        throw new Error('AI診断の応答が不正です')
      }

    } catch (error) {
      console.error('❌ AI診断エラー:', error)
      setAiError(error instanceof Error ? error.message : 'AI診断に失敗しました')
    } finally {
      setIsAiLoading(false)
    }
  }

  // 戦略を保存して続行（マスターコンテキストとして保存）
  const handleSaveAdviceAndContinue = async () => {
    if (!user || !aiAdviceResult || !simulationResult) {
      setAiError('保存に必要な情報が不足しています')
      return
    }

    try {
      console.log('💾 マスターコンテキストとして保存開始')

      const idToken = await getIdToken()
      if (!idToken) {
        throw new Error('認証トークンの取得に失敗しました')
      }
      
      // マスターコンテキストデータを構築
      const masterContextData = {
        aiSettings: {
          businessType: userInfo?.aiProfiles?.instagram?.businessType || formData.brandConcept,
          targetAudience: formData.targetAudience,
          contentStrategy: selectedStrategies.join(', '),
          challenges: formData.aiHelpRequest,
          goals: formData.goalName
        },
        planData: formData,
        simulation: simulationResult,
        aiStrategy: aiAdviceResult,
        selectedPostingPlan: selectedPostingPlan,
        recommendedSimulation: recommendedSimulation
      }

      const response = await fetch('/api/tool/instagram/save-master-plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify(masterContextData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'マスターコンテキストの保存に失敗しました')
      }

      const data = await response.json()
      console.log('✅ マスターコンテキスト保存成功:', data.contextId)

      // 成功メッセージ表示
      setShowToast(true)
      setTimeout(() => setShowToast(false), 3000)

    } catch (error) {
      console.error('❌ マスターコンテキスト保存エラー:', error)
      setAiError(error instanceof Error ? error.message : 'マスターコンテキストの保存に失敗しました')
    }
  }

  // 現在の計画編集
  const handleEditCurrentPlan = () => {
    console.log('現在の計画を編集')
    // TODO: 編集モードの切り替え
  }

  // 現在の計画削除
  const handleDeleteCurrentPlan = () => {
    console.log('現在の計画を削除')
    // TODO: 削除確認と実行
  }

  return (
    <>
      {/* CSSアニメーションを挿入 */}
      <style jsx>{fadeInAnimation}</style>
      
      <div className="space-y-8">
        {/* ヘッダーセクション */}
        <div className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 rounded-2xl p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">KPI計画</h1>
              <p className="text-white/90 text-lg">目標を設定して戦略的なInstagram運用を始めよう</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">AI</div>
              <div className="text-white/80">サポート</div>
            </div>
          </div>
        </div>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 左カラム：計画作成 */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
              <div className="mb-6">
                <h3 className="text-xl font-bold mb-2 text-slate-800 dark:text-slate-200 flex items-center">
                  <span className="bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-lg p-2 mr-3">
                    📋
                  </span>
                  計画を立てる
                </h3>
              <p className="form-note text-sm text-slate-600 dark:text-slate-400">
                <span className="star-icon text-[#ff8a15]">★</span>はAIが参照するための必須項目です。具体的に記入するほど、精度の高いアドバイスが得られます。
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="goalName" className="block text-sm font-medium mb-1">計画タイトル</label>
                <input
                  type="text"
                  id="goalName"
                  name="goalName"
                  value={formData.goalName}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              {/* 必須ブロック */}
              <div>
                <label htmlFor="planPeriod" className="block text-sm font-medium mb-1">
                  <span className="star-icon text-[#ff8a15]">★</span>期間
                </label>
                <select
                  id="planPeriod"
                  name="planPeriod"
                  value={formData.planPeriod}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                >
                  <option value="1ヶ月">1ヶ月（おすすめ）</option>
                  <option value="3ヶ月">3ヶ月</option>
                  <option value="6ヶ月">6ヶ月</option>
                  <option value="1年">1年</option>
                </select>
                <p className="period-desc text-sm text-slate-500 mt-1">
                  この計画は <span className="font-medium">{formData.planPeriod}</span> 単位で運用されます
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="currentFollowers" className="block text-sm font-medium mb-1">
                    <span className="star-icon text-[#ff8a15]">★</span>現在のフォロワー数
                  </label>
                  <input
                    type="number"
                    id="currentFollowers"
                    name="currentFollowers"
                    value={formData.currentFollowers}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>

                <div>
                  <label htmlFor="followerGain" className="block text-sm font-medium mb-1">
                    <span className="star-icon text-[#ff8a15]">★</span>目標フォロワー数
                  </label>
                  <input
                    type="number"
                    id="followerGain"
                    name="followerGain"
                    value={formData.followerGain}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="goalCategorySelect" className="block text-sm font-medium mb-1">
                  <span className="star-icon text-[#ff8a15]">★</span>KPIカテゴリ
                </label>
                <select
                  id="goalCategorySelect"
                  name="goalCategory"
                  value={formData.goalCategory}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                >
                  <option value="">-- 選択してください --</option>
                  <option value="follower">フォロワー獲得</option>
                  <option value="engagement">エンゲージ促進</option>
                  <option value="like">いいねを増やす</option>
                  <option value="save">保存率向上</option>
                  <option value="reach">リーチを増やす</option>
                  <option value="impressions">インプレッションを増やす</option>
                  <option value="branding">ブランド認知を広める</option>
                  <option value="profile">プロフィール誘導</option>
                  <option value="other">その他</option>
                </select>
                {formData.goalCategory === 'other' && (
                  <input
                    type="text"
                    id="otherGoalInput"
                    name="otherGoal"
                    placeholder="その他の目標カテゴリ"
                    value={formData.otherGoal}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent mt-2"
                  />
                )}
              </div>

              {/* 戦略系 */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="star-icon text-[#ff8a15]">★</span>施策（複数選択可）
                </label>
                <div className="strategy-button-group flex flex-wrap gap-2">
                  {[
                    'フィード投稿強化', 'リール中心運用', 'ストーリーで交流を深める',
                    'UGC活用', 'キャンペーン実施', '広告実施', 'コメント促進',
                    'カルーセル導線設計', 'ハッシュタグ見直し'
                  ].map((strategy) => (
                    <span
                      key={strategy}
                      className={`strategy-option px-3 py-2 rounded-md cursor-pointer transition-colors ${
                        selectedStrategies.includes(strategy)
                          ? 'bg-[#ff8a15] text-white'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                      onClick={() => handleStrategyToggle(strategy)}
                    >
                      {strategy}
                    </span>
                  ))}
                </div>
              </div>

              {/* 投稿カテゴリ */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="star-icon text-[#ff8a15]">★</span>投稿カテゴリ
                </label>
                <div className="category-button-group flex flex-wrap gap-2">
                  {[
                    'ノウハウ', '実績紹介', '世界観', '興味喚起', '比較',
                    'お悩み解決', 'ビフォーアフター', '共感メッセージ',
                    'ユーザーの声', 'キャンペーン・お知らせ', 'トレンド活用'
                  ].map((category) => (
                    <span
                      key={category}
                      className={`category-option px-3 py-2 rounded-md cursor-pointer transition-colors ${
                        selectedCategories.includes(category)
                          ? 'bg-[#ff8a15] text-white'
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                      onClick={() => handleCategoryToggle(category)}
                    >
                      {category}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="brandConceptInput" className="block text-sm font-medium mb-1">
                  <span className="star-icon text-[#ff8a15]">★</span>ブランドコンセプト
                </label>
                <input
                  type="text"
                  id="brandConceptInput"
                  name="brandConcept"
                  value={formData.brandConcept}
                  onChange={handleInputChange}
                  placeholder="例：手作りアクセサリーブランド、オーガニック化粧品 など"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="targetAudienceInput" className="block text-sm font-medium mb-1">
                  <span className="star-icon text-[#ff8a15]">★</span>ターゲット層
                </label>
                <input
                  type="text"
                  id="targetAudienceInput"
                  name="targetAudience"
                  value={formData.targetAudience}
                  onChange={handleInputChange}
                  placeholder="例：SNS初心者の20〜30代女性 など"
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              <hr className="section-divider border-slate-200 dark:border-slate-600" />

              <div>
                <label className="block text-sm font-medium mb-2">投稿頻度（週あたり）</label>
                <div className="grid grid-cols-3 gap-4">
                  <input
                    type="number"
                    id="feedFreq"
                    name="feedFreq"
                    placeholder="フィード"
                    value={formData.feedFreq}
                    onChange={handleInputChange}
                    className="px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                  <input
                    type="number"
                    id="reelFreq"
                    name="reelFreq"
                    placeholder="リール"
                    value={formData.reelFreq}
                    onChange={handleInputChange}
                    className="px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                  <input
                    type="number"
                    id="storyFreq"
                    name="storyFreq"
                    placeholder="ストーリー"
                    value={formData.storyFreq}
                    onChange={handleInputChange}
                    className="px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="saveGoalInput" className="block text-sm font-medium mb-1">目標保存数</label>
                  <input
                    type="number"
                    id="saveGoalInput"
                    name="saveGoal"
                    value={formData.saveGoal}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
                <div>
                  <label htmlFor="likeGoalInput" className="block text-sm font-medium mb-1">目標いいね数</label>
                  <input
                    type="number"
                    id="likeGoalInput"
                    name="likeGoal"
                    value={formData.likeGoal}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
                <div>
                  <label htmlFor="reachGoalInput" className="block text-sm font-medium mb-1">目標リーチ数</label>
                  <input
                    type="number"
                    id="reachGoalInput"
                    name="reachGoal"
                    value={formData.reachGoal}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="aiHelpRequest" className="block text-sm font-medium mb-1">
                  <span className="star-icon text-[#ff8a15]">★</span>AIに相談したいこと
                </label>
                <textarea
                  id="aiHelpRequest"
                  name="aiHelpRequest"
                  value={formData.aiHelpRequest}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="pastLearnings" className="block text-sm font-medium mb-1">
                  <span className="star-icon text-[#ff8a15]">★</span>前回の振り返り・学び
                </label>
                <textarea
                  id="pastLearnings"
                  name="pastLearnings"
                  value={formData.pastLearnings}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="referenceAccounts" className="block text-sm font-medium mb-1">参考にするアカウント・競合</label>
                <textarea
                  id="referenceAccounts"
                  name="referenceAccounts"
                  value={formData.referenceAccounts}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="hashtagStrategy" className="block text-sm font-medium mb-1">ハッシュタグ戦略</label>
                <textarea
                  id="hashtagStrategy"
                  name="hashtagStrategy"
                  value={formData.hashtagStrategy}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="constraints" className="block text-sm font-medium mb-1">運用リソース・制約条件</label>
                <textarea
                  id="constraints"
                  name="constraints"
                  value={formData.constraints}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              <div>
                <label htmlFor="freeMemo" className="block text-sm font-medium mb-1">メモ・補足</label>
                <textarea
                  id="freeMemo"
                  name="freeMemo"
                  value={formData.freeMemo}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                />
              </div>

              {/* シミュレーション実行ボタン */}
              <div className="save-button-area pt-6">
                <button
                  id="runSimulationBtn"
                  onClick={handleRunSimulation}
                  disabled={isSimulating}
                  className="w-full bg-[#ff8a15] hover:bg-orange-600 disabled:bg-orange-300 text-white font-medium py-3 px-6 rounded-md transition-colors"
                >
                  {isSimulating ? 'シミュレーション中...' : 'シミュレーション実行'}
                </button>
              </div>
              
              {/* エラー表示 */}
              {simulationError && (
                <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-red-600 text-sm">{simulationError}</p>
                </div>
              )}

              {/* デバッグ情報表示 */}
              {debugInfo && (
                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
                  <h4 className="text-blue-800 font-medium mb-2">🔍 デバッグ情報</h4>
                  <div className="text-sm text-blue-700 space-y-2">
                    <p><strong>ステップ:</strong> {debugInfo.step}</p>
                    <p><strong>時刻:</strong> {debugInfo.timestamp}</p>
                    
                    {debugInfo.requestData && (
                      <div>
                        <strong>送信データ:</strong>
                        <pre className="mt-1 p-2 bg-blue-100 rounded text-xs overflow-x-auto">
                          {JSON.stringify(debugInfo.requestData, null, 2)}
                        </pre>
                      </div>
                    )}
                    
                    {debugInfo.status && (
                      <p><strong>レスポンス状態:</strong> {debugInfo.status}</p>
                    )}
                    
                    {debugInfo.error && (
                      <p className="text-red-600"><strong>エラー:</strong> {debugInfo.error}</p>
                    )}
                    
                    {debugInfo.improvementTipsCount !== undefined && (
                      <div>
                        <p><strong>改善提案数:</strong> {debugInfo.improvementTipsCount}</p>
                        {debugInfo.improvementTips && debugInfo.improvementTips.length > 0 && (
                          <div>
                            <strong>改善提案:</strong>
                            <ul className="mt-1 list-disc list-inside">
                              {debugInfo.improvementTips.map((tip: string, index: number) => (
                                <li key={index} className="text-xs">{tip}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {showToast && (
                <div id="toast" className="toast fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-md shadow-lg z-50">
                  保存しました！
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 右カラム：シミュレーション・計画・AIアドバイス */}
        <div className="kpi-right space-y-4">
          
          {/* 1. 投稿目標シミュレーション */}
          <section className="block ai-section bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm" id="growthSimulationSection">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <span className="mr-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3v18h18M9 9l3 3 3-3M9 15l3-3 3 3" />
                </svg>
              </span>目標達成シミュレーション
            </h3>
                          <div id="growthAdviceBox" className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                {simulationResult ? (
                  <div className="space-y-6">
                    {/* 現実性チェックとおすすめ表示 */}
                    {!simulationResult.isRealistic && recommendedSimulation && (
                      <div className="bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 p-6 rounded-xl border-l-4 border-orange-400 shadow-sm">
                        <div className="flex items-start space-x-4">
                          <div className="flex-shrink-0">
                            <div className="w-12 h-12 bg-orange-500 rounded-full flex items-center justify-center">
                              <span className="text-white text-xl">⚠️</span>
                            </div>
                          </div>
                          <div className="flex-1">
                            <h4 className="text-lg font-bold text-orange-800 dark:text-orange-200 mb-3">
                              目標が現実的ではありません
                            </h4>
                            <p className="text-sm text-orange-700 dark:text-orange-300 mb-4 leading-relaxed">
                              {simulationResult.realisticPlan?.reason}
                            </p>
                            
                            {/* 投稿数選択 */}
                            <div className="space-y-4">
                              <div className="flex items-center space-x-6">
                                <label className="flex items-center cursor-pointer group">
                                  <input
                                    type="radio"
                                    name="postingPlan"
                                    value="user"
                                    checked={selectedPostingPlan === 'user'}
                                    onChange={() => setSelectedPostingPlan('user')}
                                    className="mr-3 w-4 h-4 text-orange-600 border-gray-300 focus:ring-orange-500"
                                  />
                                  <span className="text-sm font-medium group-hover:text-orange-700 transition-colors">
                                    自分の目標で進める
                                  </span>
                                </label>
                                <label className="flex items-center cursor-pointer group">
                                  <input
                                    type="radio"
                                    name="postingPlan"
                                    value="recommended"
                                    checked={selectedPostingPlan === 'recommended'}
                                    onChange={() => setSelectedPostingPlan('recommended')}
                                    className="mr-3 w-4 h-4 text-orange-600 border-gray-300 focus:ring-orange-500"
                                  />
                                  <span className="text-sm font-medium text-orange-700 dark:text-orange-300 group-hover:text-orange-800 transition-colors">
                                    <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                    </svg>
                                    おすすめに従う
                                  </span>
                                </label>
                              </div>
                              
                              {/* おすすめ内容表示 */}
                              {selectedPostingPlan === 'recommended' && (
                                <div className="bg-white dark:bg-slate-600 p-4 rounded-lg shadow-sm border border-orange-200 dark:border-orange-800">
                                  <div className="text-center mb-4">
                                    <div className="text-2xl font-bold text-orange-600 mb-1">
                                      {recommendedSimulation.monthlyPostCount}投稿/月
                                    </div>
                                    <div className="text-sm text-slate-600 dark:text-slate-400">
                                      現実的な投稿数
                                    </div>
                                  </div>
                                  
                                  {/* 投稿数の詳細調整 */}
                                  <div className="mb-4 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
                                    <h5 className="font-medium text-slate-800 dark:text-slate-200 mb-3 text-center">
                                      📝 投稿数の詳細調整
                                    </h5>
                                    <div className="grid grid-cols-3 gap-3">
                                      {/* フィード調整 */}
                                      <div className="text-center">
                                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                                          フィード
                                        </label>
                                        <input
                                          type="number"
                                          min="1"
                                          max="20"
                                          value={recommendedSimulation.postsPerWeek.feed}
                                          onChange={(e) => {
                                            const newValue = Math.max(1, Math.min(20, parseInt(e.target.value) || 1))
                                            setRecommendedSimulation((prev: any) => ({
                                              ...prev,
                                              postsPerWeek: {
                                                ...prev.postsPerWeek,
                                                feed: newValue
                                              }
                                            }))
                                          }}
                                          className="w-full px-2 py-1 text-sm border border-slate-300 rounded text-center"
                                        />
                                        <div className="text-xs text-slate-500 mt-1">回/週</div>
                                      </div>
                                      
                                      {/* リール調整 */}
                                      <div className="text-center">
                                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                                          リール
                                        </label>
                                        <input
                                          type="number"
                                          min="1"
                                          max="20"
                                          value={recommendedSimulation.postsPerWeek.reel}
                                          onChange={(e) => {
                                            const newValue = Math.max(1, Math.min(20, parseInt(e.target.value) || 1))
                                            setRecommendedSimulation((prev: any) => ({
                                              ...prev,
                                              postsPerWeek: {
                                                ...prev.postsPerWeek,
                                                reel: newValue
                                              }
                                            }))
                                          }}
                                          className="w-full px-2 py-1 text-sm border border-slate-300 rounded text-center"
                                        />
                                        <div className="text-xs text-slate-500 mt-1">回/週</div>
                                      </div>
                                      
                                      {/* ストーリー調整 */}
                                      <div className="text-center">
                                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                                          ストーリー
                                        </label>
                                        <input
                                          type="number"
                                          min="1"
                                          max="20"
                                          value={recommendedSimulation.postsPerWeek.story}
                                          onChange={(e) => {
                                            const newValue = Math.max(1, Math.min(20, parseInt(e.target.value) || 1))
                                            setRecommendedSimulation((prev: any) => ({
                                              ...prev,
                                              postsPerWeek: {
                                                ...prev.postsPerWeek,
                                                story: newValue
                                              }
                                            }))
                                          }}
                                          className="w-full px-2 py-1 text-sm border border-slate-300 rounded text-center"
                                        />
                                        <div className="text-xs text-slate-500 mt-1">回/週</div>
                                      </div>
                                    </div>
                                    
                                    {/* 調整後の月間投稿数表示 */}
                                    <div className="mt-3 text-center p-2 bg-orange-100 dark:bg-orange-900/30 rounded">
                                      <div className="text-sm font-medium text-orange-800 dark:text-orange-200">
                                        調整後: {(recommendedSimulation.postsPerWeek.feed + recommendedSimulation.postsPerWeek.reel + recommendedSimulation.postsPerWeek.story) * 4.33}投稿/月
                                      </div>
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-3 gap-4 text-sm">
                                    <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                      <div className="font-medium text-blue-700 dark:text-blue-300 mb-1">フィード</div>
                                      <div className="text-lg font-bold text-blue-600">{recommendedSimulation.postsPerWeek.feed}回/週</div>
                                    </div>
                                    <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                      <div className="font-medium text-green-700 dark:text-green-300 mb-1">リール</div>
                                      <div className="text-lg font-bold text-green-600">{recommendedSimulation.postsPerWeek.reel}回/週</div>
                                    </div>
                                    <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                                      <div className="font-medium text-purple-700 dark:text-purple-300 mb-1">ストーリー</div>
                                      <div className="text-lg font-bold text-purple-600">{recommendedSimulation.postsPerWeek.story}回/週</div>
                                    </div>
                                  </div>
                                  <div className="text-center mt-4 p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                                    <div className="text-sm text-orange-700 dark:text-orange-300">
                                      月間目標: <span className="font-bold">+{recommendedSimulation.monthlyTarget}人</span>
                                    </div>
                                    <div className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                                      週間目標: {recommendedSimulation.weeklyTarget}人
                                    </div>
                                    <div className="text-xs text-orange-600 dark:text-orange-400 mt-1">
                                      期間内総目標: <span className="font-bold">+{recommendedSimulation.totalTargetGain}人</span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* メイン目標（横長） */}
                    <div className="text-center p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-800 shadow-sm">
                      <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-2">
                        {parseInt(formData.currentFollowers) + parseInt(formData.followerGain)}人
                      </div>
                      <div className="text-lg text-blue-700 dark:text-blue-300 mb-3">目標フォロワー数</div>
                      <div className="text-sm text-blue-600 dark:text-blue-400 mb-3 bg-white dark:bg-slate-600 px-4 py-2 rounded-full inline-block">
                        現在 {parseInt(formData.currentFollowers)}人 → 目標 {parseInt(formData.currentFollowers) + parseInt(formData.followerGain)}人（+{formData.followerGain}人）
                      </div>
                      <div className="text-base text-blue-800 dark:text-blue-200 font-medium">
                        📅 達成期限：{simulationResult.targetDate}
                      </div>
                      
                      {/* 現実性バッジ */}
                      {simulationResult.isRealistic !== undefined && (
                        <div className="mt-4">
                          <span className={`px-4 py-2 text-sm font-medium rounded-full shadow-sm ${
                            simulationResult.isRealistic
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border border-green-200'
                              : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 border border-orange-200'
                          }`}>
                            {simulationResult.isRealistic ? '✅ 現実的な目標' : '⚠️ 調整が必要'}
                          </span>
                        </div>
                      )}
                    </div>

                                      {/* サブKPI（2つ並び） */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="text-center p-6 bg-white dark:bg-slate-600 rounded-xl shadow-sm border border-slate-200 dark:border-slate-500">
                        <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                          {selectedPostingPlan === 'recommended' && recommendedSimulation 
                            ? recommendedSimulation.monthlyTarget 
                            : simulationResult.monthlyTarget}人/月
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">月間目標</div>
                      </div>
                      <div className="text-center p-6 bg-white dark:bg-slate-600 rounded-xl shadow-sm border border-slate-200 dark:border-slate-500">
                        <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                          {selectedPostingPlan === 'recommended' && recommendedSimulation 
                            ? recommendedSimulation.weeklyTarget 
                            : simulationResult.weeklyTarget}人/週
                        </div>
                        <div className="text-sm text-slate-600 dark:text-slate-400">週間目標</div>
                      </div>
                    </div>

                                      {/* 投稿計画テーブル */}
                    <div className="bg-white dark:bg-slate-600 rounded-xl overflow-hidden shadow-sm border border-slate-200 dark:border-slate-500">
                      <div className="bg-slate-100 dark:bg-slate-700 px-6 py-4">
                        <h4 className="text-lg font-semibold text-slate-900 dark:text-slate-100">週間投稿計画</h4>
                      </div>
                      <table className="w-full text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-600">
                          <tr>
                            <th className="px-6 py-4 text-left font-medium text-slate-700 dark:text-slate-300">投稿タイプ</th>
                            <th className="px-6 py-4 text-center font-medium text-slate-700 dark:text-slate-300">週間必要数</th>
                            <th className="px-6 py-4 text-center font-medium text-slate-700 dark:text-slate-300">フォロワー効果</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-t border-slate-200 dark:border-slate-500">
                            <td className="px-6 py-4">
                              <div className="flex items-center">
                                <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
                                <span className="font-medium">リール</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center font-bold text-lg">
                              {selectedPostingPlan === 'recommended' && recommendedSimulation 
                                ? recommendedSimulation.postsPerWeek.reel 
                                : simulationResult.postsPerWeek.reel}回
                            </td>
                            <td className="px-6 py-4 text-center text-green-600 font-medium">+3人/投稿</td>
                          </tr>
                          <tr className="border-t border-slate-200 dark:border-slate-500">
                            <td className="px-6 py-4">
                              <div className="flex items-center">
                                <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
                                <span className="font-medium">フィード</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center font-bold text-lg">
                              {selectedPostingPlan === 'recommended' && recommendedSimulation 
                                ? recommendedSimulation.postsPerWeek.feed 
                                : simulationResult.postsPerWeek.feed}回
                            </td>
                            <td className="px-6 py-4 text-center text-blue-600 font-medium">+2人/投稿</td>
                          </tr>
                          <tr className="border-t border-slate-200 dark:border-slate-500">
                            <td className="px-6 py-4">
                              <div className="flex items-center">
                                <div className="w-3 h-3 bg-purple-500 rounded-full mr-3"></div>
                                <span className="font-medium">ストーリー</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-center font-bold text-lg">
                              {selectedPostingPlan === 'recommended' && recommendedSimulation 
                                ? recommendedSimulation.postsPerWeek.story 
                                : simulationResult.postsPerWeek.story}回
                            </td>
                            <td className="px-6 py-4 text-center text-purple-600 font-medium">+1人/投稿</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                                      {/* 投稿負荷情報 */}
                    <div className="bg-gradient-to-r from-slate-100 to-slate-200 dark:from-slate-600 dark:to-slate-700 p-6 rounded-xl text-center shadow-sm border border-slate-200 dark:border-slate-500">
                      <div className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                        {selectedPostingPlan === 'recommended' && recommendedSimulation 
                          ? recommendedSimulation.monthlyPostCount 
                          : simulationResult.monthlyPostCount}投稿/月
                      </div>
                      <div className="text-base text-slate-700 dark:text-slate-300 mb-2">
                        📊 {selectedPostingPlan === 'recommended' && recommendedSimulation 
                          ? recommendedSimulation.workloadMessage 
                          : simulationResult.workloadMessage}
                      </div>
                      {selectedPostingPlan === 'recommended' && (
                        <div className="inline-block px-3 py-1 bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300 text-sm rounded-full font-medium">
                          💡 おすすめ投稿数で調整済み
                        </div>
                      )}
                    </div>

                    {/* メインアドバイス */}
                    <div className="bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-900/20 dark:to-yellow-900/20 p-6 rounded-xl border-l-4 border-orange-400 shadow-sm">
                      <div className="text-base text-orange-800 dark:text-orange-200 leading-relaxed">
                        {simulationResult.mainAdvice}
                      </div>
                    </div>

                                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">
                  <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2zM9 7a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V7zM15 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </div>
                    <p className="text-lg text-slate-600 dark:text-slate-400 mb-2">
                      シミュレーションを実行してください
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-500">
                      左側で目標を入力し、「シミュレーション実行」ボタンを押すと結果が表示されます
                    </p>
                  </div>
                )}
            </div>
          </section>

          {/* 2. 計画目標（AIに送信するデータ） */}
          <section className="block bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 flex items-center">
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  AIが参照する計画データ
            </h3>
            <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
              {(formData.brandConcept || userInfo?.aiProfiles?.instagram?.businessType) && 
               (formData.targetAudience || userInfo?.aiProfiles?.instagram?.targetAudience) ? (
                <div className="space-y-4">
                  {/* 基本情報（常時表示） */}
                  <div className="space-y-3">
                    <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
                      📋 基本情報
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="text-slate-600 dark:text-slate-400">ブランドコンセプト</span>
                        <div className="font-medium">
                          {formData.brandConcept || userInfo?.aiProfiles?.instagram?.businessType}
                          {userInfo?.aiProfiles?.instagram?.businessType && !formData.brandConcept && 
                            <span className="text-xs text-blue-500 ml-1">(AI設定)</span>}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-600 dark:text-slate-400">ターゲット層</span>
                        <div className="font-medium">
                          {formData.targetAudience || userInfo?.aiProfiles?.instagram?.targetAudience}
                          {userInfo?.aiProfiles?.instagram?.targetAudience && !formData.targetAudience && 
                            <span className="text-xs text-blue-500 ml-1">(AI設定)</span>}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-600 dark:text-slate-400">目標フォロワー増加</span>
                        <div className="font-medium">+{formData.followerGain || 0}人</div>
                      </div>
                      <div>
                        <span className="text-slate-600 dark:text-slate-400">計画期間</span>
                        <div className="font-medium">{formData.planPeriod}</div>
                      </div>
                    </div>
                  </div>

                  {/* シミュレーション結果（AIに送信される要約） */}
                  {simulationResult && (
                    <div className="border-t border-slate-200 dark:border-slate-600 pt-3">
                      <h4 className="font-semibold text-slate-900 dark:text-slate-100 text-sm mb-2">
                        📊 シミュレーション要約
                      </h4>
                      <div className="flex flex-wrap gap-2 text-xs mb-3">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 rounded">
                          {simulationResult.monthlyPostCount}投稿/月
                        </span>
                        <span className={`px-2 py-1 rounded ${
                          simulationResult.feasibilityLevel === 'challenging' 
                            ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                            : simulationResult.feasibilityLevel === 'realistic'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                        }`}>
                          {simulationResult.feasibilityBadge}
                        </span>
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 dark:bg-blue-900 dark:text-purple-200 rounded">
                          {simulationResult.weeklyTarget}人/週
                        </span>
                      </div>
                      
                      {/* この計画で保存ボタン */}
                      <button
                        onClick={handleSavePlan}
                        className="w-full bg-[#ff8a15] hover:bg-orange-600 text-white font-medium py-2 px-4 rounded-md transition-colors text-sm"
                      >
                        💾 この計画で保存
                      </button>
                    </div>
                  )}

                  {/* 詳細情報（折りたたみ） */}
                  <details className="border-t border-slate-200 dark:border-slate-600 pt-3">
                    <summary className="cursor-pointer font-semibold text-slate-900 dark:text-slate-100 text-sm hover:text-[#ff8a15]">
                      📝 詳細データを表示 ({Object.keys(userInfo?.aiProfiles?.instagram || {}).length + 5}項目)
                    </summary>
                    <div className="mt-3 space-y-2 text-xs">
                      {/* AI設定詳細 */}
                      {userInfo?.aiProfiles?.instagram && (
                        <div className="space-y-1">
                          <p><span className="font-medium">コンテンツ戦略:</span> {userInfo.aiProfiles.instagram.contentStrategy || '未設定'}</p>
                          <p><span className="font-medium">課題・痛み:</span> {userInfo.aiProfiles.instagram.painPoints || '未設定'}</p>
                          <p><span className="font-medium">チーム体制:</span> {userInfo.aiProfiles.instagram.teamStructure || '未設定'}</p>
                          <p><span className="font-medium">目標:</span> {userInfo.aiProfiles.instagram.goals || '未設定'}</p>
                        </div>
                      )}
                      {/* フォーム詳細 */}
                      <div className="space-y-1 border-t border-slate-300 dark:border-slate-600 pt-2">
                        <p><span className="font-medium">KPIカテゴリ:</span> {formData.goalCategory || '未設定'}</p>
                        <p><span className="font-medium">現在のフォロワー:</span> {formData.currentFollowers || 0}人</p>
                        <p><span className="font-medium">選択施策:</span> {selectedStrategies.join(', ') || '未選択'}</p>
                        <p><span className="font-medium">相談内容:</span> {formData.aiHelpRequest || '未入力'}</p>
                        <p><span className="font-medium">過去の学び:</span> {formData.pastLearnings || '未入力'}</p>
                      </div>
                    </div>
                  </details>
                </div>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  左側で計画を入力するか、AI設定を完了してください
                </p>
              )}
            </div>
          </section>

          {/* 3. AI診断セクション */}
          <section className="block ai-section bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm">
            <h3 className="ai-section-title text-lg font-semibold mb-2 flex items-center">
              {/* Lucide Bot アイコン */}
              <svg className="w-5 h-5 text-[#ff8a15] mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 8V4H8"/>
                <rect width="16" height="12" x="4" y="8" rx="2"/>
                <path d="M2 14h2"/>
                <path d="M20 14h2"/>
                <path d="M15 13v2"/>
                <path d="M9 13v2"/>
              </svg>
              AIによる投稿戦略アドバイス
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              目標や施策をもとに、AIが最適な方向性を提案します。
            </p>

            {!isAiLoading && (
              <button
                id="startAiDiagnosisBtn"
                onClick={handleStartAiDiagnosis}
                className="ai-trigger-btn w-full bg-[#ff8a15] hover:bg-orange-600 text-white font-medium py-3 px-6 rounded-md transition-all duration-300 mb-4 transform hover:scale-105"
              >
                ▶ AI戦略診断を開始する
              </button>
            )}

            {/* デバッグ情報 */}
            <div className="text-xs text-slate-500 mt-2">
              <p>認証状態: {user ? '✅ ログイン済み' : '❌ 未ログイン'}</p>
              <p>ブランドコンセプト: {formData.brandConcept || '未入力'} {userInfo?.aiProfiles?.instagram?.businessType && '(AI設定より自動入力)'}</p>
              <p>ターゲット層: {formData.targetAudience || '未入力'} {userInfo?.aiProfiles?.instagram?.targetAudience && '(AI設定より自動入力)'}</p>
              <p>AI設定: {userInfo?.aiProfiles?.instagram ? '✅ 利用可能' : '❌ 未設定'}</p>
              {isLoadingUserInfo && <p className="text-blue-500">ユーザー情報読み込み中...</p>}
              {aiError && <p className="text-red-500">エラー: {aiError}</p>}
            </div>
            
            {isAiLoading && (
              <div className="text-center py-8">
                <div className="inline-flex flex-col items-center space-y-4">
                  {/* パルスアニメーション */}
                  <div className="relative">
                    <div className="w-16 h-16 bg-[#ff8a15] rounded-full animate-ping opacity-20"></div>
                    <div className="absolute top-0 left-0 w-16 h-16 bg-[#ff8a15] rounded-full animate-pulse flex items-center justify-center">
                      {/* Lucide Bot アイコン */}
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 8V4H8"/>
                        <rect width="16" height="12" x="4" y="8" rx="2"/>
                        <path d="M2 14h2"/>
                        <path d="M20 14h2"/>
                        <path d="M15 13v2"/>
                        <path d="M9 13v2"/>
                      </svg>
                    </div>
                  </div>
                  
                  {/* プログレスバー */}
                  <div className="w-64 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div className="bg-[#ff8a15] h-2 rounded-full animate-pulse" style={{width: '70%'}}></div>
                  </div>
                  
                  {/* メッセージ */}
                  <div className="text-center">
                    <p className="text-slate-700 dark:text-slate-300 font-medium">AI戦略を生成中</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      あなたの情報を分析しています...
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* 診断出力エリア */}
            {showAiAdvice && aiAdviceResult && (
              <div id="aiPlanAdviceSection" className="ai-advice-section animate-fadeIn">
                {/* ヘッダー */}
                <div className="bg-gradient-to-r from-[#ff8a15] to-orange-600 rounded-t-lg p-4 text-white">
                  <div className="flex items-center space-x-3">
                    {/* Lucide Bot アイコン */}
                    <div className="bg-white/20 rounded-full p-2">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 8V4H8"/>
                        <rect width="16" height="12" x="4" y="8" rx="2"/>
                        <path d="M2 14h2"/>
                        <path d="M20 14h2"/>
                        <path d="M15 13v2"/>
                        <path d="M9 13v2"/>
                      </svg>
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">AI戦略提案</h4>
                      <p className="text-orange-100 text-sm">あなた専用の投稿戦略をご提案します</p>
                    </div>
                  </div>
                </div>
                
                {/* エラー表示 */}
                {aiError && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 mx-4 mt-4">
                    <p className="text-red-700 text-sm">{aiError}</p>
                  </div>
                )}
                
                <div className="advice-block bg-white dark:bg-slate-800 rounded-b-lg border border-slate-200 dark:border-slate-700 p-6 space-y-6">
                  {/* 全体戦略 */}
                  <div className="bg-slate-50 dark:bg-slate-700 rounded-lg p-4 border-l-4 border-[#ff8a15]">
                    <div className="flex items-center mb-3">
                      <span className="bg-[#ff8a15] text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">1</span>
                      <h5 className="font-semibold text-slate-900 dark:text-slate-100">{aiAdviceResult.strategy?.title || '全体戦略'}</h5>
                    </div>
                    <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {(() => {
                        const content = aiAdviceResult.strategy?.content
                        if (typeof content === 'string') {
                          return content.split('\n').map((line: string, index: number) => (
                            <p key={index} className="mb-1">
                              {line.replace(/^\d+[\).]?\s*/, '')}
                            </p>
                          ))
                        } else if (Array.isArray(content)) {
                          return content.map((line: string, index: number) => (
                            <p key={index} className="mb-1">
                              {String(line).replace(/^\d+[\).]?\s*/, '')}
                            </p>
                          ))
                        } else {
                          return <p>{String(content || '戦略情報が取得できませんでした')}</p>
                        }
                      })()}
                      {aiAdviceResult.strategy?.note && (
                        <div className="mt-3 p-3 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-md">
                          <p className="text-orange-800 dark:text-orange-200 text-sm">
                            <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                        </svg>
                        <strong>ポイント:</strong> {aiAdviceResult.strategy.note}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 投稿構成 */}
                  <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border-l-4 border-blue-500">
                    <div className="flex items-center mb-3">
                      <span className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold mr-2">2</span>
                      <h5 className="font-semibold text-slate-900 dark:text-slate-100">投稿構成の方向性</h5>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {aiAdviceResult.structureIntro || '構成情報が取得できませんでした'}
                    </p>
                  </div>

                  {/* カスタマージャーニー */}
                  <div>
                    <h5 className="font-medium mb-2">③ カスタマージャーニー別投稿戦略</h5>
                    <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
                      {Object.entries(aiAdviceResult.journeyMap || {}).map(([phase, data]: [string, any]) => (
                        <div key={phase} className="border-l-2 border-orange-300 pl-3">
                          <p className="font-medium">{phase}フェーズ</p>
                          <p className="text-xs text-slate-500">{data.目的}</p>
                          <ul className="text-xs mt-1 list-disc list-inside">
                            {data.投稿例?.map((example: string, index: number) => (
                              <li key={index}>{example}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 注意点 */}
                  <div>
                    <h5 className="font-medium mb-2">④ 注意点・成功のコツ</h5>
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      <div className="mb-2">
                        <strong className="text-green-600">やるべきこと:</strong>
                        <ul className="list-disc list-inside mt-1">
                          {aiAdviceResult.precaution?.do?.map((item: string, index: number) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-red-600">注意点:</strong>
                        <ul className="list-disc list-inside mt-1">
                          {aiAdviceResult.precaution?.dont?.map((item: string, index: number) => (
                            <li key={index}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* 世界観診断 */}
                  <div>
                    <h5 className="font-medium mb-2">⑤ 世界観診断</h5>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                      AIがあなたのブランド情報から分析した結果、Instagramでは以下のような世界観が最適です。
                    </p>

                    <ul className="border border-slate-200 dark:border-slate-600 rounded-lg p-4 space-y-3">
                      <li>
                        <strong>ブランドコンセプト：</strong><br />
                        <span className="text-slate-600 dark:text-slate-400">
                          {aiAdviceResult.worldView?.brandConcept || formData.brandConcept || '未設定'}
                        </span>
                      </li>
                      <li>
                        <strong>メインカラー：</strong>
                        <span className="text-slate-600 dark:text-slate-400 mr-2">
                          {aiAdviceResult.worldView?.mainColor || '#ff8a15'}
                        </span>
                        <span 
                          className="inline-block w-5 h-5 border border-slate-400 rounded align-middle"
                          style={{ backgroundColor: aiAdviceResult.worldView?.mainColor || '#ff8a15' }}
                        ></span>
                        {aiAdviceResult.worldView?.mainColorReason && (
                          <p className="text-xs text-slate-500 mt-1">
                            理由: {aiAdviceResult.worldView.mainColorReason}
                          </p>
                        )}
                      </li>
                      <li>
                        <strong>サブカラー：</strong>
                        <div className="inline-flex items-center space-x-2 ml-2">
                          {aiAdviceResult.worldView?.subColors?.map((color: string, index: number) => (
                            <span 
                              key={index}
                              className="w-4 h-4 border border-slate-400 rounded"
                              style={{ backgroundColor: color }}
                              title={color}
                            ></span>
                          ))}
                        </div>
                      </li>
                      <li>
                        <strong>推奨フォント：</strong>
                        <span className="text-slate-600 dark:text-slate-400">
                          {aiAdviceResult.worldView?.font || '未設定'}
                        </span>
                        {aiAdviceResult.worldView?.fontReason && (
                          <p className="text-xs text-slate-500 mt-1">
                            理由: {aiAdviceResult.worldView.fontReason}
                          </p>
                        )}
                      </li>
                      <li>
                        <strong>文章トーン：</strong>
                        <span className="text-slate-600 dark:text-slate-400">
                          {aiAdviceResult.worldView?.tone || formData.tone || '未設定'}
                        </span>
                        {aiAdviceResult.worldView?.toneReason && (
                          <p className="text-xs text-slate-500 mt-1">
                            理由: {aiAdviceResult.worldView.toneReason}
                          </p>
                        )}
                      </li>
                    </ul>
                  </div>

                  {/* フィード投稿提案 */}
                  <div>
                    <h5 className="font-medium mb-2">⑥ フィード投稿提案</h5>
                    <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
                      {aiAdviceResult.feedPosts?.map((post: any, index: number) => (
                        <div key={index} className="border-l-2 border-blue-300 pl-3">
                          <p className="font-medium">{post.type}</p>
                          <p className="text-xs text-slate-500">
                            ジャーニー: {post.journeyStage} | 目標: {post.goal}
                          </p>
                          <p className="text-xs">{post.reason}</p>
                        </div>
                      )) || (
                        <p>フィード投稿の提案がありません</p>
                      )}
                    </div>
                  </div>

                  {/* リール投稿提案 */}
                  <div>
                    <h5 className="font-medium mb-2">⑦ リール投稿提案</h5>
                    <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
                      {aiAdviceResult.reelPosts?.map((post: any, index: number) => (
                        <div key={index} className="border-l-2 border-green-300 pl-3">
                          <p className="font-medium">{post.type}</p>
                          <p className="text-xs text-slate-500">
                            ジャーニー: {post.journeyStage} | 目標: {post.goal}
                          </p>
                          <p className="text-xs">{post.reason}</p>
                        </div>
                      )) || (
                        <p>リール投稿の提案がありません</p>
                      )}
                    </div>
                  </div>

                  {/* ストーリー投稿提案 */}
                  <div>
                    <h5 className="font-medium mb-2">⑧ ストーリー投稿提案</h5>
                    <div className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
                      {aiAdviceResult.storyPosts?.map((post: any, index: number) => (
                        <div key={index} className="border-l-2 border-purple-300 pl-3">
                          <p className="font-medium">{post.type}</p>
                          <p className="text-xs text-slate-500">
                            ジャーニー: {post.journeyStage} | 目標: {post.goal}
                          </p>
                          <p className="text-xs">{post.reason}</p>
                        </div>
                      )) || (
                        <p>ストーリー投稿の提案がありません</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* RAG統計情報 */}
                {ragStats && (
                  <div className="mt-6 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
                    <h5 className="font-medium mb-3 flex items-center">
                      🧠 AI学習データ活用状況
                    </h5>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div className="text-center">
                        <div className="font-bold text-[#ff8a15]">
                          {ragStats.ragEnabled ? '有効' : '無効'}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">RAG機能</div>
                      </div>
                      {ragStats.ragEnabled && (
                        <>
                          <div className="text-center">
                            <div className="font-bold text-blue-600">
                              {ragStats.foundRelevant || 0}件
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400">関連戦略発見</div>
                          </div>
                          <div className="text-center">
                            <div className="font-bold text-green-600">
                              {Math.round((ragStats.averageSimilarity || 0) * 100)}%
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400">平均類似度</div>
                          </div>
                          <div className="text-center">
                            <div className="font-bold text-purple-600">
                              {ragStats.totalSearched || 0}件
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-400">検索対象</div>
                          </div>
                        </>
                      )}
                    </div>
                    {ragStats.contextUsed && (
                      <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                        <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  過去の戦略データを参考にしたAI提案です
                      </div>
                    )}
                  </div>
                )}

                <div className="advice-actions pt-4">
                  <button
                    className="primary-btn w-full bg-[#ff8a15] hover:bg-orange-600 text-white font-medium py-3 px-6 rounded-md transition-colors"
                    onClick={handleSavePlan}
                  >
                    <svg className="w-5 h-5 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  この計画で保存
                  </button>
                  
                  {showToast && (
                    <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-green-800 text-sm">
                        ✅ 計画を保存しました！スケジュールページで自動的に活用されます。
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  )
}

export default function InstagramPlanPage() {
  return (
    <ToolLayout
      title="Instagram プラン作成"
      subtitle="AIを活用して効果的なInstagram戦略を立てましょう"
    >
      <InstagramPlanPageContent />
    </ToolLayout>
  )
}
