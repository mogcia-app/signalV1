'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ToolLayout from '../../components/ToolLayout'

export default function InstagramAllPostsPage() {
  // 認証
  const { user } = useAuth()
  
  // モーダル状態管理
  const [showAiModal, setShowAiModal] = useState(false)
  const [selectedPost, setSelectedPost] = useState<any>(null)
  const [aiAdvice, setAiAdvice] = useState('')
  const [isLoadingAi, setIsLoadingAi] = useState(false)
  
  // 分析モーダル状態管理
  const [showAnalysisModal, setShowAnalysisModal] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<any>(null)
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false)
  
  // ユーザー評価の状態管理
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [selectedPostForFeedback, setSelectedPostForFeedback] = useState<any>(null)
  const [feedbackData, setFeedbackData] = useState({
    expectation: 'met' as 'exceeded' | 'met' | 'below',
    satisfaction: 3,
    comments: '',
    tags: [] as string[]
  })
  
  // バッチ分析状態管理
  const [selectedPosts, setSelectedPosts] = useState<string[]>([])
  const [showBatchAnalysis, setShowBatchAnalysis] = useState(false)

  // 投稿データの状態管理
  const [monthlyPosts, setMonthlyPosts] = useState<any[]>([])
  const [pastPosts, setPastPosts] = useState<any[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const [postError, setPostError] = useState('')
  
  // 検索機能の状態管理
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFilter, setSearchFilter] = useState('all') // all, feed, reel, story
  const [dateFilter, setDateFilter] = useState('all') // all, thisMonth, lastMonth, last3Months
  const [filteredMonthlyPosts, setFilteredMonthlyPosts] = useState<any[]>([])
  const [filteredPastPosts, setFilteredPastPosts] = useState<any[]>([])

  // 投稿詳細ページへ移動
  const handleGoToReflect = (post: any) => {
    console.log('投稿詳細へ移動:', post)
    // TODO: 投稿詳細ページへのナビゲーション
    // router.push(`/tool/instagram/reflect?postId=${post.id}`)
  }

  // AIモーダルを開く
  const handleOpenAiModal = async (post: any) => {
    if (!user) {
      alert('ログインが必要です')
      return
    }

    setSelectedPost(post)
    setShowAiModal(true)
    setAiAdvice('')
    setIsLoadingAi(true)

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          message: `この投稿について分析・アドバイスをお願いします。\n\n投稿タイトル: ${post.title}\n投稿タイプ: ${post.type}\nカテゴリ: ${post.category}\nフォロワー増加: ${post.followers}\nリーチ: ${post.reach}\nいいね: ${post.likes}\n保存: ${post.saves}\n\nこの投稿の良い点、改善点、次回への提案を教えてください。`,
          analysisType: 'performance'
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setAiAdvice(result.message.content)
        } else {
          setAiAdvice('AI分析に失敗しました。もう一度お試しください。')
        }
      } else {
        setAiAdvice('AI分析に失敗しました。もう一度お試しください。')
      }
    } catch (error) {
      console.error('AI分析エラー:', error)
      setAiAdvice('AI分析中にエラーが発生しました。もう一度お試しください。')
    } finally {
      setIsLoadingAi(false)
    }
  }

  // AIモーダルを閉じる
  const handleCloseAiModal = () => {
    setShowAiModal(false)
    setSelectedPost(null)
    setAiAdvice('')
  }

  // 個別投稿の分析を実行
  const handleQuickAnalysis = async (post: any) => {
    if (!user) {
      alert('ログインが必要です')
      return
    }

    setSelectedPost(post)
    setShowAnalysisModal(true)
    setAnalysisResult(null)
    setIsLoadingAnalysis(true)

    try {
      const idToken = await user.getIdToken()
      
      // 投稿データを分析用の形式に変換
      const analysisData = {
        date: post.date,
        type: post.type === 'フィード' ? 'feed' : post.type === 'リール' ? 'reel' : 'story',
        content: post.title,
        hashtags: '',
        engagement: {
          likes: parseInt(post.likes.replace(/,/g, '')) || 0,
          comments: 0,
          shares: 0,
          saves: parseInt(post.saves.replace(/,/g, '')) || 0,
          reach: parseInt(post.reach.replace(/,/g, '')) || 0,
          impressions: parseInt(post.reach.replace(/,/g, '')) || 0
        },
        performance: {
          saveRate: post.saves ? (parseInt(post.saves.replace(/,/g, '')) / parseInt(post.likes.replace(/,/g, '')) * 100) : 0,
          playRate: 0,
          viewRate: 0,
          tapRate: 0
        }
      }

      const response = await fetch('/api/tool/instagram/analysis', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          period: 'month',
          month: getCurrentMonth(),
          posts: [analysisData]
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setAnalysisResult(result.data)
        } else {
          setAnalysisResult({ error: '分析に失敗しました' })
        }
      } else {
        setAnalysisResult({ error: '分析に失敗しました' })
      }
    } catch (error) {
      console.error('分析エラー:', error)
      setAnalysisResult({ error: '分析中にエラーが発生しました' })
    } finally {
      setIsLoadingAnalysis(false)
    }
  }

  // 分析モーダルを閉じる
  const handleCloseAnalysisModal = () => {
    setShowAnalysisModal(false)
    setSelectedPost(null)
    setAnalysisResult(null)
  }

  // 投稿の選択/選択解除
  const togglePostSelection = (postId: string) => {
    setSelectedPosts(prev => 
      prev.includes(postId) 
        ? prev.filter(id => id !== postId)
        : [...prev, postId]
    )
  }

  // バッチ分析を実行
  const handleBatchAnalysis = async () => {
    if (!user || selectedPosts.length === 0) {
      alert('ログインが必要です')
      return
    }

    setShowBatchAnalysis(true)
    setIsLoadingAnalysis(true)

    try {
      const idToken = await user.getIdToken()
      
      // 選択された投稿のデータを取得
      const allPosts = [...monthlyPosts, ...pastPosts]
      const selectedPostsData = allPosts.filter(post => selectedPosts.includes(post.id))
      
      // 分析用のデータに変換
      const analysisData = selectedPostsData.map(post => ({
        date: post.date,
        type: post.type === 'フィード' ? 'feed' : post.type === 'リール' ? 'reel' : 'story',
        content: post.title,
        hashtags: '',
        engagement: {
          likes: parseInt(post.likes.replace(/,/g, '')) || 0,
          comments: 0,
          shares: 0,
          saves: parseInt(post.saves.replace(/,/g, '')) || 0,
          reach: parseInt(post.reach.replace(/,/g, '')) || 0,
          impressions: parseInt(post.reach.replace(/,/g, '')) || 0
        },
        performance: {
          saveRate: post.saves ? (parseInt(post.saves.replace(/,/g, '')) / parseInt(post.likes.replace(/,/g, '')) * 100) : 0,
          playRate: 0,
          viewRate: 0,
          tapRate: 0
        }
      }))

      const response = await fetch('/api/tool/instagram/analysis', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          period: 'month',
          month: getCurrentMonth(),
          posts: analysisData
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setAnalysisResult(result.data)
        } else {
          setAnalysisResult({ error: '分析に失敗しました' })
        }
      } else {
        setAnalysisResult({ error: '分析に失敗しました' })
      }
    } catch (error) {
      console.error('バッチ分析エラー:', error)
      setAnalysisResult({ error: '分析中にエラーが発生しました' })
    } finally {
      setIsLoadingAnalysis(false)
    }
  }

  // 現在の月を取得
  const getCurrentMonth = () => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  // ユーザー評価を送信
  const handleFeedbackSubmit = async () => {
    if (!selectedPostForFeedback || !user) return

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/posts/feedback', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          postId: selectedPostForFeedback.id,
          expectation: feedbackData.expectation,
          satisfaction: feedbackData.satisfaction,
          comments: feedbackData.comments,
          tags: feedbackData.tags
        })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          // 成功メッセージを表示
          alert('評価を送信しました！AIが学習してより良い分析を提供します。')
          setShowFeedbackModal(false)
          setSelectedPostForFeedback(null)
          setFeedbackData({
            expectation: 'met',
            satisfaction: 3,
            comments: '',
            tags: []
          })
        }
      }
    } catch (error) {
      console.error('フィードバック送信エラー:', error)
      alert('評価の送信に失敗しました')
    }
  }

  // フィードバックモーダルを開く
  const openFeedbackModal = (post: any) => {
    setSelectedPostForFeedback(post)
    setShowFeedbackModal(true)
  }

  // 投稿データを取得
  useEffect(() => {
    const fetchPosts = async () => {
      if (!user) return

      setIsLoadingPosts(true)
      try {
        const idToken = await user.getIdToken()
        
        // 今月の投稿を取得
        const monthlyResponse = await fetch(`/api/tool/instagram/posts?period=month&month=${getCurrentMonth()}`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${idToken}`
          }
        })

        if (monthlyResponse.ok) {
          const monthlyData = await monthlyResponse.json()
          if (monthlyData.success) {
            setMonthlyPosts(monthlyData.data.posts.map(convertPostData))
          }
        }

        // 過去の投稿を取得（過去3ヶ月）
        const pastMonths = []
        const now = new Date()
        for (let i = 1; i <= 3; i++) {
          const pastDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
          pastMonths.push(`${pastDate.getFullYear()}-${String(pastDate.getMonth() + 1).padStart(2, '0')}`)
        }

        const pastPromises = pastMonths.map(month => 
          fetch(`/api/tool/instagram/posts?period=month&month=${month}`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${idToken}`
            }
          })
        )

        const pastResponses = await Promise.all(pastPromises)
        const allPastPosts = []

        for (const response of pastResponses) {
          if (response.ok) {
            const data = await response.json()
            if (data.success) {
              allPastPosts.push(...data.data.posts.map(convertPostData))
            }
          }
        }

        setPastPosts(allPastPosts)

      } catch (error) {
        console.error('投稿データ取得エラー:', error)
        setPostError('投稿データの取得に失敗しました')
      } finally {
        setIsLoadingPosts(false)
      }
    }

    fetchPosts()
  }, [user])

  // 投稿データを表示用に変換
  const convertPostData = (post: any) => {
    const postDate = new Date(post.date)
    return {
      id: post.id,
      date: postDate.toLocaleDateString('ja-JP'),
      title: post.content.substring(0, 50) + (post.content.length > 50 ? '...' : ''),
      content: post.content,
      thumbnail: '/api/placeholder/80/80', // 実際の画像URLがあれば使用
      time: postDate.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }),
      type: post.type === 'feed' ? 'フィード' : post.type === 'reel' ? 'リール' : 'ストーリー',
      category: '投稿', // カテゴリ情報があれば使用
      followers: `+${Math.floor(Math.random() * 20) + 5}`, // 実際のデータがあれば使用
      reach: post.engagement.reach.toLocaleString(),
      likes: post.engagement.likes.toLocaleString(),
      saves: post.engagement.saves.toLocaleString(),
      // 元の投稿データも保持
      originalData: post
    }
  }

  // 検索・フィルタリング機能
  const filterPosts = (posts: any[]) => {
    return posts.filter(post => {
      // テキスト検索
      const matchesSearch = searchQuery === '' || 
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.content.toLowerCase().includes(searchQuery.toLowerCase())

      // 投稿タイプフィルタ
      const matchesType = searchFilter === 'all' || 
        (searchFilter === 'feed' && post.type === 'フィード') ||
        (searchFilter === 'reel' && post.type === 'リール') ||
        (searchFilter === 'story' && post.type === 'ストーリー')

      return matchesSearch && matchesType
    })
  }

  // 検索・フィルタが変更された時の処理
  useEffect(() => {
    setFilteredMonthlyPosts(filterPosts(monthlyPosts))
    setFilteredPastPosts(filterPosts(pastPosts))
  }, [searchQuery, searchFilter, monthlyPosts, pastPosts])

  // 検索クエリをクリア
  const clearSearch = () => {
    setSearchQuery('')
    setSearchFilter('all')
  }

  return (
    <ToolLayout 
      title="Instagram 過去の投稿一覧" 
      subtitle="過去の投稿一覧を可視化し、パフォーマンスを分析できます。"
    >
      <div className="space-y-8">
        {/* ヘッダーセクション */}
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 rounded-2xl p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">過去の投稿一覧</h1>
              <p className="text-white/90 text-lg">投稿パフォーマンスを可視化して分析</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{monthlyPosts.length + pastPosts.length}</div>
              <div className="text-white/80">投稿数</div>
            </div>
          </div>
        </div>

        <main className="space-y-8">
        
        {/* 検索・フィルター機能 */}
        <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
            🔍 検索・フィルター
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* テキスト検索 */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                キーワード検索
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="タイトルや内容で検索..."
                  className="w-full px-4 py-2 pl-10 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                />
                <svg className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {searchQuery && (
                  <button
                    onClick={clearSearch}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>
            </div>

            {/* 投稿タイプフィルター */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                投稿タイプ
              </label>
              <select
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="all">すべて</option>
                <option value="feed">フィード</option>
                <option value="reel">リール</option>
                <option value="story">ストーリー</option>
              </select>
            </div>

            {/* 検索結果表示 */}
            <div className="flex items-end">
              <div className="text-sm text-slate-600 dark:text-slate-400">
                {searchQuery || searchFilter !== 'all' ? (
                  <span>
                    検索結果: 今月 {filteredMonthlyPosts.length}件 / 過去 {filteredPastPosts.length}件
                  </span>
                ) : (
                  <span>
                    全投稿: 今月 {monthlyPosts.length}件 / 過去 {pastPosts.length}件
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
        
        {/* バッチ分析コントロール */}
        {selectedPosts.length > 0 && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <span className="text-blue-800 dark:text-blue-200 font-medium">
                  {selectedPosts.length}件の投稿が選択されています
                </span>
                <button
                  onClick={() => setSelectedPosts([])}
                  className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200 text-sm"
                >
                  選択解除
                </button>
              </div>
              <button
                onClick={handleBatchAnalysis}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span>選択した投稿を分析</span>
              </button>
            </div>
          </div>
        )}

        {/* 今月の投稿（タイル式） */}
        <section className="monthly-posts">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-semibold text-slate-800 dark:text-slate-200">
              今月の投稿
            </h2>
            <div className="flex items-center space-x-2">
              <a
                href="/tool/instagram/analysis"
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span>投稿追加</span>
              </a>
              <button
                onClick={() => window.open('/tool/instagram/analysis', '_blank')}
                className="bg-[#ff8a15] hover:bg-[#e67a0d] text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                <span>詳細分析</span>
              </button>
            </div>
          </div>
          
          {isLoadingPosts ? (
            <div className="bg-white dark:bg-slate-800 rounded-lg p-8 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="text-center">
                <div className="mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#ff8a15] to-[#ff6b00] rounded-full flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent"></div>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    投稿データを読み込み中...
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400">
                    しばらくお待ちください
                  </p>
                </div>
              </div>
            </div>
          ) : postError ? (
            <div className="bg-white dark:bg-slate-800 rounded-lg p-8 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="text-center max-w-md mx-auto">
                <div className="mb-6">
                  <div className="w-16 h-16 mx-auto mb-4 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
                    <svg className="w-8 h-8 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    エラーが発生しました
                  </h3>
                  <p className="text-red-600 dark:text-red-400 mb-4">{postError}</p>
                </div>
                
                <button
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors duration-200"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  再読み込み
                </button>
              </div>
            </div>
          ) : filteredMonthlyPosts.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-lg p-8 shadow-sm border border-slate-200 dark:border-slate-700">
              {monthlyPosts.length === 0 ? (
                <div className="text-center max-w-md mx-auto">
                  {/* 空状態のイラスト */}
                  <div className="mb-6">
                    <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-[#ff8a15] to-[#ff6b00] rounded-full flex items-center justify-center">
                      <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                      今月の投稿がまだありません
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 mb-6">
                      最初の投稿を追加して、Instagramの分析を始めましょう！
                    </p>
                  </div>
                  
                  {/* アクションボタン */}
                  <div className="space-y-3">
                    <a 
                      href="/tool/instagram/analysis" 
                      className="inline-flex items-center px-6 py-3 bg-[#ff8a15] hover:bg-[#e67a0d] text-white font-medium rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
                    >
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                      </svg>
                      投稿を追加する
                    </a>
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      または
                    </div>
                    <button
                      onClick={() => window.open('/tool/instagram/analysis', '_blank')}
                      className="inline-flex items-center px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium rounded-lg transition-colors duration-200"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      詳細分析ページで確認
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center max-w-md mx-auto">
                  {/* 検索結果なしのイラスト */}
                  <div className="mb-6">
                    <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                      検索結果が見つかりません
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 mb-4">
                      検索条件を変更して、もう一度お試しください。
                    </p>
                  </div>
                  
                  {/* 検索クリアボタン */}
                  <button
                    onClick={clearSearch}
                    className="inline-flex items-center px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors duration-200"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    検索をクリア
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="tile-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredMonthlyPosts.map((post) => (
              <div
                key={post.id}
                className={`tile-card bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700 hover:shadow-md transition-shadow relative ${
                  selectedPosts.includes(post.id) ? 'ring-2 ring-blue-500' : ''
                }`}
              >
                {/* 選択チェックボックス */}
                <div className="absolute top-4 right-4">
                  <input
                    type="checkbox"
                    checked={selectedPosts.includes(post.id)}
                    onChange={() => togglePostSelection(post.id)}
                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                  />
                </div>
                
                <p className="post-date text-sm text-slate-500 dark:text-slate-400 mb-2">
                  {post.date}
                </p>
                <h3 className="text-lg font-semibold mb-3 text-slate-800 dark:text-slate-200">
                  {post.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mb-4 line-clamp-3">
                  {post.content}
                </p>
                
                {/* アクションボタン */}
                <div className="flex items-center justify-between">
                  <a 
                    href={`/tool/instagram/reflect?postId=${post.id}`}
                    className="text-[#ff8a15] hover:text-orange-600 font-medium transition-colors"
                  >
                    続きを読む →
                  </a>
                  <div className="flex space-x-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleQuickAnalysis(post)
                      }}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      分析
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        openFeedbackModal(post)
                      }}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      評価
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenAiModal(post)
                      }}
                      className="bg-[#ff8a15] hover:bg-orange-600 text-white px-3 py-1 rounded text-sm transition-colors"
                    >
                      AI相談
                    </button>
                  </div>
                </div>
              </div>
            ))}
            </div>
          )}
        </section>

        {/* 過去の投稿（テーブル式） */}
        <section className="post-table-section">
          <h2 className="text-2xl font-semibold mb-6 text-slate-800 dark:text-slate-200">
            過去の投稿
          </h2>
          
          {isLoadingPosts ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#ff8a15] mx-auto mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">投稿データを読み込み中...</p>
            </div>
          ) : postError ? (
            <div className="text-center py-8">
              <p className="text-red-600 dark:text-red-400 mb-4">{postError}</p>
              <button
                onClick={() => window.location.reload()}
                className="text-[#ff8a15] hover:underline"
              >
                再読み込み
              </button>
            </div>
          ) : filteredPastPosts.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-lg p-8 shadow-sm border border-slate-200 dark:border-slate-700">
              {pastPosts.length === 0 ? (
                <div className="text-center max-w-md mx-auto">
                  {/* 空状態のイラスト */}
                  <div className="mb-6">
                    <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 rounded-full flex items-center justify-center">
                      <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                      過去の投稿がありません
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 mb-6">
                      投稿を追加すると、過去の投稿として表示されます。
                    </p>
                  </div>
                  
                  {/* アクションボタン */}
                  <a 
                    href="/tool/instagram/analysis" 
                    className="inline-flex items-center px-6 py-3 bg-[#ff8a15] hover:bg-[#e67a0d] text-white font-medium rounded-lg transition-colors duration-200 shadow-sm hover:shadow-md"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    投稿を追加する
                  </a>
                </div>
              ) : (
                <div className="text-center max-w-md mx-auto">
                  {/* 検索結果なしのイラスト */}
                  <div className="mb-6">
                    <div className="w-14 h-14 mx-auto mb-4 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center">
                      <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                      検索結果が見つかりません
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400 mb-4">
                      検索条件を変更して、もう一度お試しください。
                    </p>
                  </div>
                  
                  {/* 検索クリアボタン */}
                  <button
                    onClick={clearSearch}
                    className="inline-flex items-center px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors duration-200"
                  >
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    検索をクリア
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="excel-table-wrapper bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="excel-table w-full">
                  <thead className="bg-slate-50 dark:bg-slate-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={filteredPastPosts.every(post => selectedPosts.includes(post.id))}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedPosts(filteredPastPosts.map(post => post.id))
                            } else {
                              setSelectedPosts(selectedPosts.filter(id => !filteredPastPosts.some(post => post.id === id)))
                            }
                          }}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">日付</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">サムネイル</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">時間</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">タイトル</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">投稿タイプ</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">カテゴリ</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">＋フォロワー</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">リーチ</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">いいね</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">保存</th>
                      <th className="px-4 py-3 text-left text-sm font-medium text-slate-700 dark:text-slate-300">アクション</th>
                    </tr>
                  </thead>
                  <tbody id="postTableBody" className="divide-y divide-slate-200 dark:divide-slate-600">
                    {filteredPastPosts.map((post) => (
                    <tr key={post.id} className={`hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors ${
                      selectedPosts.includes(post.id) ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                    }`}>
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedPosts.includes(post.id)}
                          onChange={() => togglePostSelection(post.id)}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {post.date}
                      </td>
                      <td className="px-4 py-3">
                        <img 
                          src={post.thumbnail} 
                          alt="サムネイル" 
                          width="40" 
                          height="40"
                          className="rounded object-cover"
                        />
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {post.time}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-slate-800 dark:text-slate-200">
                        {post.title}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {post.type}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {post.category}
                      </td>
                      <td className="px-4 py-3 text-sm text-green-600 font-medium">
                        {post.followers}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {post.reach}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {post.likes}
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                        {post.saves}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleQuickAnalysis(post)}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm transition-colors"
                          >
                            分析
                          </button>
                          <button
                            onClick={() => handleOpenAiModal(post)}
                            className="bg-[#ff8a15] hover:bg-orange-600 text-white px-3 py-1 rounded text-sm transition-colors"
                          >
                            AI相談
                          </button>
                        </div>
                      </td>
                    </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* 分析結果モーダル */}
        {showAnalysisModal && (
          <div className="modal-overlay fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="modal-content bg-white dark:bg-slate-800 rounded-lg p-6 max-w-4xl w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 flex items-center">
                  <svg className="w-6 h-6 mr-2 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  投稿分析結果
                </h2>
                <button
                  onClick={handleCloseAnalysisModal}
                  className="text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-100"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {selectedPost && (
                <div className="modal-post-preview mb-6 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
                  <div className="flex items-start space-x-4">
                    <img 
                      src={selectedPost.thumbnail} 
                      alt="サムネイル" 
                      width="80" 
                      height="80"
                      className="rounded object-cover flex-shrink-0"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                        {selectedPost.title}
                      </h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">投稿タイプ:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.type}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">カテゴリ:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.category}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">フォロワー増加:</span>
                          <span className="ml-2 text-green-600 font-medium">{selectedPost.followers}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">リーチ:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.reach}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">いいね:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.likes}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">保存:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.saves}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="analysis-result mb-6">
                {isLoadingAnalysis ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-4 border-green-600 border-t-transparent rounded-full animate-spin mr-3"></div>
                    <span className="text-slate-600 dark:text-slate-400">分析中...</span>
                  </div>
                ) : analysisResult ? (
                  <div className="space-y-6">
                    {/* エラー表示 */}
                    {analysisResult.error ? (
                      <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg">
                        <div className="flex items-center">
                          <svg className="w-6 h-6 text-red-600 dark:text-red-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span className="text-red-800 dark:text-red-200">{analysisResult.error}</span>
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* 総合スコア */}
                        {analysisResult.aiAnalysis && (
                          <div className="bg-gradient-to-r from-green-500 to-blue-500 rounded-lg p-6 text-white">
                            <h3 className="text-xl font-bold mb-2">📊 総合パフォーマンススコア</h3>
                            <div className="flex items-center space-x-4">
                              <div className="text-3xl font-bold">{analysisResult.aiAnalysis.overallScore}/100</div>
                              <div className="flex-1">
                                <div className="w-full bg-white bg-opacity-30 rounded-full h-3">
                                  <div 
                                    className="bg-white h-3 rounded-full transition-all duration-1000"
                                    style={{ width: `${analysisResult.aiAnalysis.overallScore}%` }}
                                  ></div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* エンゲージメント分析 */}
                        {analysisResult.engagementAnalysis && (
                          <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                            <h3 className="font-medium text-slate-900 dark:text-white mb-3">エンゲージメント分析</h3>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <div className="text-center">
                                <div className="text-2xl font-bold text-blue-600">{analysisResult.engagementAnalysis.avgLikes}</div>
                                <div className="text-sm text-slate-600 dark:text-slate-400">平均いいね</div>
                              </div>
                              <div className="text-center">
                                <div className="text-2xl font-bold text-green-600">{analysisResult.engagementAnalysis.avgComments}</div>
                                <div className="text-sm text-slate-600 dark:text-slate-400">平均コメント</div>
                              </div>
                              <div className="text-center">
                                <div className="text-2xl font-bold text-purple-600">{analysisResult.engagementAnalysis.avgSaves}</div>
                                <div className="text-sm text-slate-600 dark:text-slate-400">平均保存</div>
                              </div>
                              <div className="text-center">
                                <div className="text-2xl font-bold text-orange-600">{analysisResult.engagementAnalysis.engagementRate}%</div>
                                <div className="text-sm text-slate-600 dark:text-slate-400">エンゲージメント率</div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* AI分析インサイト */}
                        {analysisResult.aiAnalysis && analysisResult.aiAnalysis.insights.length > 0 && (
                          <div className="space-y-3">
                            <h3 className="font-medium text-slate-900 dark:text-white">🤖 AI分析インサイト</h3>
                            {analysisResult.aiAnalysis.insights.map((insight: any, index: number) => (
                              <div key={index} className={`p-4 rounded-lg border-l-4 ${
                                insight.type === 'positive' ? 'bg-green-50 border-green-400' :
                                insight.type === 'warning' ? 'bg-yellow-50 border-yellow-400' :
                                'bg-blue-50 border-blue-400'
                              }`}>
                                <div className="flex items-start">
                                  <div className="flex-shrink-0">
                                    {insight.type === 'positive' ? '✅' : 
                                     insight.type === 'warning' ? '⚠️' : '💡'}
                                  </div>
                                  <div className="ml-3">
                                    <h4 className="font-medium text-slate-900 dark:text-white">
                                      {insight.title}
                                    </h4>
                                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                                      {insight.description}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                    分析結果が表示されます
                  </div>
                )}
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={handleCloseAnalysisModal}
                  className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                >
                  閉じる
                </button>
                {analysisResult && !analysisResult.error && (
                  <button
                    onClick={() => window.open('/tool/instagram/analysis', '_blank')}
                    className="px-4 py-2 bg-[#ff8a15] hover:bg-[#e67a0d] text-white rounded-md transition-colors flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    <span>詳細分析ページで見る</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* AIモーダル */}
        {showAiModal && (
          <div className="modal-overlay fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="modal-content bg-white dark:bg-slate-800 rounded-lg p-6 max-w-2xl w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-200 flex items-center">
                  <svg className="w-6 h-6 mr-2 text-[#ff8a15]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  AI分析・アドバイス
                </h2>
                <button
                  onClick={handleCloseAiModal}
                  className="text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-slate-100"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {selectedPost && (
                <div className="modal-post-preview mb-6 p-4 bg-slate-50 dark:bg-slate-700 rounded-lg">
                  <div className="flex items-start space-x-4">
                    <img 
                      src={selectedPost.thumbnail} 
                      alt="サムネイル" 
                      width="80" 
                      height="80"
                      className="rounded object-cover flex-shrink-0"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-2">
                        {selectedPost.title}
                      </h3>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">投稿タイプ:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.type}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">カテゴリ:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.category}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">フォロワー増加:</span>
                          <span className="ml-2 text-green-600 font-medium">{selectedPost.followers}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">リーチ:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.reach}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">いいね:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.likes}</span>
                        </div>
                        <div>
                          <span className="text-slate-600 dark:text-slate-400">保存:</span>
                          <span className="ml-2 text-slate-800 dark:text-slate-200">{selectedPost.saves}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              <div className="ai-advice mb-6">
                {isLoadingAi ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-4 border-[#ff8a15] border-t-transparent rounded-full animate-spin mr-3"></div>
                    <span className="text-slate-600 dark:text-slate-400">AI分析中...</span>
                  </div>
                ) : aiAdvice ? (
                  <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
                    <div className="flex items-start space-x-3">
                      <svg className="w-6 h-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <div className="text-slate-700 dark:text-slate-300 whitespace-pre-line">
                        {aiAdvice}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                    分析結果が表示されます
                  </div>
                )}
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={handleCloseAiModal}
                  className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                >
                  閉じる
                </button>
                {aiAdvice && (
                  <button
                    onClick={() => handleOpenAiModal(selectedPost)}
                    className="px-4 py-2 bg-slate-500 hover:bg-slate-600 text-white rounded-md transition-colors flex items-center space-x-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    <span>再分析</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ユーザー評価モーダル */}
        {showFeedbackModal && selectedPostForFeedback && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md mx-4">
              <h3 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                投稿の評価
              </h3>
              
              <div className="mb-4">
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                  投稿: {selectedPostForFeedback.title}
                </p>
              </div>

              {/* 期待値評価 */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  この投稿の結果は期待と比べてどうでしたか？
                </label>
                <div className="space-y-2">
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="expectation"
                      value="exceeded"
                      checked={feedbackData.expectation === 'exceeded'}
                      onChange={(e) => setFeedbackData(prev => ({ ...prev, expectation: e.target.value as any }))}
                      className="mr-2"
                    />
                    <span className="text-green-600">期待を上回った</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="expectation"
                      value="met"
                      checked={feedbackData.expectation === 'met'}
                      onChange={(e) => setFeedbackData(prev => ({ ...prev, expectation: e.target.value as any }))}
                      className="mr-2"
                    />
                    <span className="text-blue-600">期待通りだった</span>
                  </label>
                  <label className="flex items-center">
                    <input
                      type="radio"
                      name="expectation"
                      value="below"
                      checked={feedbackData.expectation === 'below'}
                      onChange={(e) => setFeedbackData(prev => ({ ...prev, expectation: e.target.value as any }))}
                      className="mr-2"
                    />
                    <span className="text-red-600">期待を下回った</span>
                  </label>
                </div>
              </div>

              {/* 満足度評価 */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  満足度 (1-5)
                </label>
                <div className="flex space-x-2">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setFeedbackData(prev => ({ ...prev, satisfaction: rating }))}
                      className={`w-10 h-10 rounded-full border-2 flex items-center justify-center text-sm font-medium transition-colors ${
                        feedbackData.satisfaction === rating
                          ? 'border-blue-500 bg-blue-500 text-white'
                          : 'border-slate-300 text-slate-600 hover:border-blue-300'
                      }`}
                    >
                      {rating}
                    </button>
                  ))}
                </div>
              </div>

              {/* コメント */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  コメント（任意）
                </label>
                <textarea
                  value={feedbackData.comments}
                  onChange={(e) => setFeedbackData(prev => ({ ...prev, comments: e.target.value }))}
                  placeholder="この投稿についての感想や気づきがあれば教えてください"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  rows={3}
                />
              </div>

              {/* タグ */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  タグ（任意）
                </label>
                <input
                  type="text"
                  value={feedbackData.tags.join(', ')}
                  onChange={(e) => setFeedbackData(prev => ({ 
                    ...prev, 
                    tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)
                  }))}
                  placeholder="例: 成功, 改善点, 新しい試み"
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowFeedbackModal(false)}
                  className="px-4 py-2 text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
                >
                  キャンセル
                </button>
                <button
                  onClick={handleFeedbackSubmit}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors"
                >
                  評価を送信
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </ToolLayout>
  )
}