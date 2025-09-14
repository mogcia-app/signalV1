'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import ToolLayout from '../../components/ToolLayout'
import { useAuth } from '../../../../contexts/AuthContext'

export default function InstagramAnalysisPage() {
  // 認証フック
  const { user } = useAuth()
  
  // 分析期間の状態管理
  const [analysisPeriod, setAnalysisPeriod] = useState<'week' | 'month' | 'quarter'>('month')
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonth())
  
  // 投稿データの状態管理
  const [posts, setPosts] = useState<any[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const [postError, setPostError] = useState('')
  
  // 分析結果の状態管理
  const [analysisResults, setAnalysisResults] = useState<any>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  
  // 新規投稿入力の状態管理
  const [showAddPostModal, setShowAddPostModal] = useState(false)
  const [newPost, setNewPost] = useState({
    date: '',
    type: 'feed' as 'feed' | 'reel' | 'story',
    content: '',
    hashtags: '',
    engagement: {
      likes: 0,
      comments: 0,
      shares: 0,
      saves: 0,
      reach: 0,
      impressions: 0
    },
    performance: {
      saveRate: 0,
      playRate: 0,
      viewRate: 0,
      tapRate: 0
    }
  })

  // ユーザー満足度の状態管理
  const [showSatisfactionModal, setShowSatisfactionModal] = useState(false)
  const [selectedPostForSatisfaction, setSelectedPostForSatisfaction] = useState<any>(null)
  const [satisfactionData, setSatisfactionData] = useState({
    expectation: 'met' as 'exceeded' | 'met' | 'below',
    satisfaction: 3,
    comments: '',
    tags: [] as string[]
  })

  // 個別分析の状態管理
  const [showIndividualAnalysisModal, setShowIndividualAnalysisModal] = useState(false)
  const [selectedPostForAnalysis, setSelectedPostForAnalysis] = useState<any>(null)
  const [individualAnalysisResult, setIndividualAnalysisResult] = useState<any>(null)
  const [isAnalyzingIndividual, setIsAnalyzingIndividual] = useState(false)

  // 現在の月を取得
  function getCurrentMonth(): string {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  // 投稿データを取得
  const fetchPosts = async () => {
    if (!user) return

    setIsLoadingPosts(true)
    try {
      const idToken = await user.getIdToken()
      const response = await fetch(`/api/tool/instagram/posts?period=${analysisPeriod}&month=${selectedMonth}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (!response.ok) {
        throw new Error('投稿データの取得に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setPosts(data.data.posts)
      }
    } catch (error) {
      console.error('投稿データ取得エラー:', error)
      setPostError(error instanceof Error ? error.message : '投稿データの取得に失敗しました')
    } finally {
      setIsLoadingPosts(false)
    }
  }

  useEffect(() => {
    fetchPosts()
  }, [user, analysisPeriod, selectedMonth])

  // 分析を実行
  const runAnalysis = async () => {
    if (!user || posts.length === 0) return

    setIsAnalyzing(true)
    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/analysis', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          period: analysisPeriod,
          month: selectedMonth,
          posts: posts
        })
      })

      if (!response.ok) {
        throw new Error('分析の実行に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setAnalysisResults(data.data)
      }
    } catch (error) {
      console.error('分析実行エラー:', error)
    } finally {
      setIsAnalyzing(false)
    }
  }

  // 新規投稿を追加
  const addPost = async () => {
    if (!user || !newPost.date || !newPost.content) {
      alert('投稿日と投稿内容は必須です')
      return
    }

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/posts', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...newPost,
          hashtags: newPost.hashtags.split(',').map(tag => tag.trim()).filter(tag => tag)
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || '投稿の追加に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setShowAddPostModal(false)
        setNewPost({
          date: '',
          type: 'feed',
          content: '',
          hashtags: '',
          engagement: { likes: 0, comments: 0, shares: 0, saves: 0, reach: 0, impressions: 0 },
          performance: { saveRate: 0, playRate: 0, viewRate: 0, tapRate: 0 }
        })
        // 投稿リストを再取得
        await fetchPosts()
        alert('投稿を追加しました！')
      } else {
        alert('投稿の追加に失敗しました')
      }
    } catch (error) {
      console.error('投稿追加エラー:', error)
      alert(`投稿追加エラー: ${error instanceof Error ? error.message : '不明なエラーが発生しました'}`)
    }
  }

  // 満足度評価を開く
  const openSatisfactionModal = (post: any) => {
    setSelectedPostForSatisfaction(post)
    setSatisfactionData({
      expectation: 'met',
      satisfaction: 3,
      comments: '',
      tags: []
    })
    setShowSatisfactionModal(true)
  }

  // 満足度評価を送信
  const handleSatisfactionSubmit = async () => {
    if (!user || !selectedPostForSatisfaction) return

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/posts/feedback', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          postId: selectedPostForSatisfaction.id,
          expectation: satisfactionData.expectation,
          satisfaction: satisfactionData.satisfaction,
          comments: satisfactionData.comments,
          tags: satisfactionData.tags
        })
      })

      if (response.ok) {
        setShowSatisfactionModal(false)
        setSelectedPostForSatisfaction(null)
        // 成功メッセージを表示（オプション）
        alert('評価を送信しました！AIの学習に活用されます。')
      }
    } catch (error) {
      console.error('満足度評価エラー:', error)
    }
  }

  // 個別分析を開く
  const openIndividualAnalysisModal = (post: any) => {
    setSelectedPostForAnalysis(post)
    setIndividualAnalysisResult(null)
    setShowIndividualAnalysisModal(true)
  }

  // 個別分析を実行（ユーザー評価を参考に）
  const runIndividualAnalysis = async () => {
    if (!user || !selectedPostForAnalysis) return

    setIsAnalyzingIndividual(true)
    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/analysis/individual', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          post: selectedPostForAnalysis,
          includeUserFeedback: true // ユーザー評価を参考にする
        })
      })

      if (!response.ok) {
        throw new Error('個別分析の実行に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setIndividualAnalysisResult(data.data)
        
        // 分析結果を保存
        await saveAnalysisResult(data.data)
      }
    } catch (error) {
      console.error('個別分析エラー:', error)
      alert('個別分析中にエラーが発生しました')
    } finally {
      setIsAnalyzingIndividual(false)
    }
  }

  // 分析結果を保存
  const saveAnalysisResult = async (analysisResult: any) => {
    if (!user || !selectedPostForAnalysis) return

    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/analysis/save-result', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          postId: selectedPostForAnalysis.id,
          analysisResult: analysisResult,
          userSatisfaction: satisfactionData,
          timestamp: new Date().toISOString()
        })
      })

      if (response.ok) {
        console.log('分析結果を保存しました')
        // 月次レポートページで使用できるように、ローカルストレージにも保存
        const savedResults = JSON.parse(localStorage.getItem('instagram_analysis_results') || '[]')
        savedResults.push({
          postId: selectedPostForAnalysis.id,
          analysisResult: analysisResult,
          timestamp: new Date().toISOString()
        })
        localStorage.setItem('instagram_analysis_results', JSON.stringify(savedResults))
      }
    } catch (error) {
      console.error('分析結果保存エラー:', error)
    }
  }

  // 投稿タイプ別の統計を計算
  const calculatePostTypeStats = (type: string) => {
    const typePosts = posts.filter(post => post.type === type)
    if (typePosts.length === 0) return { count: 0, avgEngagement: 0, avgReach: 0 }

    const totalEngagement = typePosts.reduce((sum, post) => {
      return sum + post.engagement.likes + post.engagement.comments + post.engagement.shares
    }, 0)

    const totalReach = typePosts.reduce((sum, post) => sum + post.engagement.reach, 0)

    return {
      count: typePosts.length,
      avgEngagement: Math.round(totalEngagement / typePosts.length),
      avgReach: Math.round(totalReach / typePosts.length)
    }
  }

  return (
    <ToolLayout 
      title="Instagram 分析" 
      subtitle="投稿結果を手動入力して、パフォーマンスを分析し、改善点を見つけましょう。"
    >
      <div className="space-y-8">
        {/* ヘッダーセクション */}
        <div className="bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 rounded-2xl p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Instagram 分析</h1>
              <p className="text-white/90 text-lg">投稿パフォーマンスを詳細分析して改善点を発見</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{posts.length}</div>
              <div className="text-white/80">投稿数</div>
            </div>
          </div>
        </div>

        {/* 分析期間選択 */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-bold mb-6 text-slate-800 dark:text-slate-200 flex items-center">
            <span className="bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg p-2 mr-3">
              📊
            </span>
            分析期間設定
          </h2>
          
          <div className="flex flex-wrap gap-4 items-center">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                分析期間
              </label>
              <select
                value={analysisPeriod}
                onChange={(e) => setAnalysisPeriod(e.target.value as 'week' | 'month' | 'quarter')}
                className="px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
              >
                <option value="week">週間</option>
                <option value="month">月間</option>
                <option value="quarter">四半期</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                対象月
              </label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
              />
            </div>
            
            <button
              onClick={runAnalysis}
              disabled={isAnalyzing || posts.length === 0}
              className="px-6 py-2 bg-[#ff8a15] hover:bg-[#e67a0d] disabled:bg-slate-400 text-white font-medium rounded-lg transition-colors duration-200"
            >
              {isAnalyzing ? '分析中...' : '分析実行'}
            </button>
          </div>
        </div>

        {/* 投稿データ入力 */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-lg border border-slate-200 dark:border-slate-700">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 flex items-center">
              <span className="bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-lg p-2 mr-3">
                📝
              </span>
              投稿データ入力
            </h2>
            <button
              onClick={() => setShowAddPostModal(true)}
              className="px-6 py-3 bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white font-medium rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <span className="flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                新規投稿追加
              </span>
            </button>
          </div>
          
          {isLoadingPosts ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#ff8a15] mx-auto mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">投稿データを読み込み中...</p>
            </div>
          ) : postError ? (
            <div className="text-center py-8">
              <p className="text-red-600 dark:text-red-400 mb-4">{postError}</p>
            </div>
          ) : posts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-slate-600 dark:text-slate-400 mb-4">
                投稿データがありません。新規投稿を追加してください。
              </p>
              <Link 
                href="/tool/instagram" 
                className="text-[#ff8a15] hover:underline"
              >
                ダッシュボードへ
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
                <thead className="bg-slate-50 dark:bg-slate-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                      日付
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                      タイプ
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                      内容
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                      エンゲージメント
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-300 uppercase tracking-wider">
                      パフォーマンス
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      アクション
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                  {posts.map((post, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-slate-100">
                        {new Date(post.date).toLocaleDateString('ja-JP')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          post.type === 'feed' ? 'bg-blue-100 text-blue-800' :
                          post.type === 'reel' ? 'bg-purple-100 text-purple-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {post.type === 'feed' ? 'フィード' : post.type === 'reel' ? 'リール' : 'ストーリー'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-900 dark:text-slate-100">
                        <div className="max-w-xs truncate" title={post.content}>
                          {post.content}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-slate-100">
                        <div className="text-xs">
                          <div>❤️ {post.engagement.likes}</div>
                          <div>💬 {post.engagement.comments}</div>
                          <div>📤 {post.engagement.shares}</div>
                          <div>💾 {post.engagement.saves}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-slate-100">
                        <div className="text-xs">
                          {post.type === 'feed' && <div>保存率: {post.performance.saveRate}%</div>}
                          {post.type === 'reel' && <div>再生率: {post.performance.playRate}%</div>}
                          {post.type === 'story' && (
                            <>
                              <div>視聴率: {post.performance.viewRate}%</div>
                              <div>タップ率: {post.performance.tapRate}%</div>
                            </>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 dark:text-slate-100">
                        <div className="flex space-x-2">
                          <button
                            onClick={() => openIndividualAnalysisModal(post)}
                            className="bg-[#ff8a15] hover:bg-[#e67a0d] text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                          >
                            分析
                          </button>
                          <button
                            onClick={() => openSatisfactionModal(post)}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-xs font-medium transition-colors"
                          >
                            評価
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 分析結果表示 */}
        {analysisResults && (
          <div className="space-y-8">
            {/* 総合スコア */}
            {analysisResults.aiAnalysis && (
              <div className="bg-gradient-to-r from-[#ff8a15] to-[#ff6b00] rounded-lg p-6 text-white">
                <h2 className="text-2xl font-bold mb-4">📊 総合パフォーマンススコア</h2>
                <div className="flex items-center space-x-4">
                  <div className="text-4xl font-bold">{analysisResults.aiAnalysis.overallScore}/100</div>
                  <div className="flex-1">
                    <div className="w-full bg-white bg-opacity-30 rounded-full h-3">
                      <div 
                        className="bg-white h-3 rounded-full transition-all duration-1000"
                        style={{ width: `${analysisResults.aiAnalysis.overallScore}%` }}
                      ></div>
                    </div>
                    <p className="text-sm mt-2 opacity-90">
                      {analysisResults.aiAnalysis.overallScore >= 80 ? '素晴らしいパフォーマンス！' :
                       analysisResults.aiAnalysis.overallScore >= 60 ? '良好なパフォーマンス' :
                       analysisResults.aiAnalysis.overallScore >= 40 ? '改善の余地あり' : '大幅な改善が必要'}
                    </p>
                  </div>
                </div>
                
                {/* RAGコンテキスト情報 */}
                {analysisResults.ragContext && analysisResults.ragContext.found > 0 && (
                  <div className="mt-4 p-3 bg-white bg-opacity-20 rounded-lg">
                    <div className="flex items-center text-sm">
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      <span>過去の戦略データから {analysisResults.ragContext.found} 件の関連事例を参考に分析</span>
                      <span className="ml-2 px-2 py-1 bg-white bg-opacity-30 rounded text-xs">
                        類似度 {Math.round(analysisResults.ragContext.averageSimilarity * 100)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 基本統計 */}
            <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                <svg className="w-6 h-6 inline mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                基本統計
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* 投稿タイプ別統計 */}
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                  <h3 className="font-medium text-slate-900 dark:text-white mb-3">投稿タイプ別統計</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600 dark:text-slate-400">フィード</span>
                      <span className="text-sm font-medium">
                        {analysisResults.postTypeStats?.feed?.count || 0}件
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600 dark:text-slate-400">リール</span>
                      <span className="text-sm font-medium">
                        {analysisResults.postTypeStats?.reel?.count || 0}件
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600 dark:text-slate-400">ストーリー</span>
                      <span className="text-sm font-medium">
                        {analysisResults.postTypeStats?.story?.count || 0}件
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* エンゲージメント分析 */}
                <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                  <h3 className="font-medium text-slate-900 dark:text-white mb-3">エンゲージメント分析</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600 dark:text-slate-400">平均いいね</span>
                      <span className="text-sm font-medium">
                        {analysisResults.engagementAnalysis?.avgLikes || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600 dark:text-slate-400">平均コメント</span>
                      <span className="text-sm font-medium">
                        {analysisResults.engagementAnalysis?.avgComments || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600 dark:text-slate-400">エンゲージメント率</span>
                      <span className="text-sm font-medium">
                        {analysisResults.engagementAnalysis?.engagementRate || 0}%
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* ベンチマーク比較 */}
                {analysisResults.benchmarkComparison && (
                  <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                    <h3 className="font-medium text-slate-900 dark:text-white mb-3">業界比較</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-slate-600 dark:text-slate-400">エンゲージメント率</span>
                        <span className={`text-sm font-medium ${
                          analysisResults.benchmarkComparison.engagementRate.status === 'above' 
                            ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {analysisResults.benchmarkComparison.engagementRate.status === 'above' ? '↑' : '↓'} 
                          {Math.abs(analysisResults.benchmarkComparison.engagementRate.difference).toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-slate-600 dark:text-slate-400">いいね数</span>
                        <span className={`text-sm font-medium ${
                          analysisResults.benchmarkComparison.likes.status === 'above' 
                            ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {analysisResults.benchmarkComparison.likes.status === 'above' ? '↑' : '↓'} 
                          {Math.abs(analysisResults.benchmarkComparison.likes.difference)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 時間帯分析 */}
            {analysisResults.timeAnalysis && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  ⏰ 時間帯分析
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-white mb-3">最適な投稿時間</h3>
                    <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                      <div className="text-2xl font-bold text-[#ff8a15]">
                        {analysisResults.timeAnalysis.bestPostingTime.hour}時台
                      </div>
                      <div className="text-sm text-slate-600 dark:text-slate-400">
                        平均エンゲージメント: {analysisResults.timeAnalysis.bestPostingTime.avgEngagement}
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-white mb-3">時間帯別エンゲージメント</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {analysisResults.timeAnalysis.hourlyStats
                        .filter((stat: any) => stat.count > 0)
                        .sort((a: any, b: any) => b.avgEngagement - a.avgEngagement)
                        .slice(0, 5)
                        .map((stat: any, index: number) => (
                        <div key={stat.hour} className="flex justify-between items-center">
                          <span className="text-sm text-slate-600 dark:text-slate-400">
                            {stat.hour}時台 ({stat.count}件)
                          </span>
                          <span className="text-sm font-medium">{stat.avgEngagement}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ハッシュタグ分析 */}
            {analysisResults.hashtagAnalysis && analysisResults.hashtagAnalysis.topHashtags.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  # ハッシュタグ分析
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-white mb-3">効果的なハッシュタグ</h3>
                    <div className="space-y-2">
                      {analysisResults.hashtagAnalysis.topHashtags.slice(0, 5).map((hashtag: any, index: number) => (
                        <div key={hashtag.tag} className="flex justify-between items-center">
                          <span className="text-sm text-slate-600 dark:text-slate-400">
                            {hashtag.tag}
                          </span>
                          <span className="text-sm font-medium">
                            {hashtag.avgEngagement} ({hashtag.count}回)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-white mb-3">ハッシュタグ統計</h3>
                    <div className="bg-slate-50 dark:bg-slate-700 p-4 rounded-lg">
                      <div className="text-2xl font-bold text-[#ff8a15]">
                        {analysisResults.hashtagAnalysis.totalUniqueHashtags}
                      </div>
                      <div className="text-sm text-slate-600 dark:text-slate-400">
                        使用されたハッシュタグ数
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* AI分析インサイト */}
            {analysisResults.aiAnalysis && analysisResults.aiAnalysis.insights.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  🤖 AI分析インサイト
                </h2>
                <div className="space-y-4">
                  {analysisResults.aiAnalysis.insights.map((insight: any, index: number) => (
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
                          <h3 className="font-medium text-slate-900 dark:text-white">
                            {insight.title}
                          </h3>
                          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                            {insight.description}
                          </p>
                          <div className="text-xs text-slate-500 dark:text-slate-500 mt-2">
                            信頼度: {insight.confidence}%
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI推奨アクション */}
            {analysisResults.aiAnalysis && analysisResults.aiAnalysis.recommendations && analysisResults.aiAnalysis.recommendations.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  🎯 AI推奨アクション
                </h2>
                <div className="space-y-3">
                  {analysisResults.aiAnalysis.recommendations.map((recommendation: string, index: number) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                      <div className="flex-shrink-0 w-6 h-6 bg-[#ff8a15] text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">{recommendation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 次のステップ */}
            {analysisResults.aiAnalysis && analysisResults.aiAnalysis.nextSteps && analysisResults.aiAnalysis.nextSteps.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  📋 次のステップ
                </h2>
                <div className="space-y-3">
                  {analysisResults.aiAnalysis.nextSteps.map((step: string, index: number) => (
                    <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                      <div className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                        {index + 1}
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">{step}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI分析の詳細 */}
            {analysisResults.aiAnalysis && analysisResults.aiAnalysis.aiAnalysis && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  📝 AI分析レポート
                </h2>
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <div className="whitespace-pre-wrap text-slate-700 dark:text-slate-300 leading-relaxed">
                    {analysisResults.aiAnalysis.aiAnalysis}
                  </div>
                </div>
                <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                  AI分析信頼度: {analysisResults.aiAnalysis.confidence}%
                </div>
              </div>
            )}

            {/* 改善提案 */}
            {analysisResults.improvementSuggestions && analysisResults.improvementSuggestions.length > 0 && (
              <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                <h2 className="text-xl font-semibold mb-4 text-slate-800 dark:text-slate-200">
                  💡 改善提案
                </h2>
                <div className="space-y-3">
                  {analysisResults.improvementSuggestions.map((suggestion: any, index: number) => (
                    <div key={index} className="flex items-start space-x-3">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        suggestion.priority === 'high' ? 'bg-red-500' :
                        suggestion.priority === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                      }`}></div>
                      <div>
                        <h3 className="font-medium text-slate-900 dark:text-white">
                          {suggestion.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {suggestion.description}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                          アクション: {suggestion.action}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 新規投稿追加モーダル */}
        {showAddPostModal && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-gray-500 bg-opacity-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-slate-800">
                  新規投稿追加
                </h3>
                <button
                  onClick={() => setShowAddPostModal(false)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    投稿日
                  </label>
                  <input
                    type="date"
                    value={newPost.date}
                    onChange={(e) => setNewPost(prev => ({ ...prev, date: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    投稿タイプ
                  </label>
                  <select
                    value={newPost.type}
                    onChange={(e) => setNewPost(prev => ({ ...prev, type: e.target.value as 'feed' | 'reel' | 'story' }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  >
                    <option value="feed">フィード</option>
                    <option value="reel">リール</option>
                    <option value="story">ストーリー</option>
                  </select>
                </div>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  投稿内容
                </label>
                <textarea
                  value={newPost.content}
                  onChange={(e) => setNewPost(prev => ({ ...prev, content: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  placeholder="投稿内容を入力してください"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  ハッシュタグ
                </label>
                <input
                  type="text"
                  value={newPost.hashtags}
                  onChange={(e) => setNewPost(prev => ({ ...prev, hashtags: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                  placeholder="#タグ1 #タグ2 #タグ3"
                />
              </div>
              
              {/* エンゲージメント数値 */}
              <div className="mb-6">
                <h4 className="text-lg font-medium text-slate-800 mb-4">
                  エンゲージメント数値
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      いいね数
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={newPost.engagement.likes}
                      onChange={(e) => setNewPost(prev => ({
                        ...prev,
                        engagement: { ...prev.engagement, likes: parseInt(e.target.value) || 0 }
                      }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      コメント数
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={newPost.engagement.comments}
                      onChange={(e) => setNewPost(prev => ({
                        ...prev,
                        engagement: { ...prev.engagement, comments: parseInt(e.target.value) || 0 }
                      }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      シェア数
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={newPost.engagement.shares}
                      onChange={(e) => setNewPost(prev => ({
                        ...prev,
                        engagement: { ...prev.engagement, shares: parseInt(e.target.value) || 0 }
                      }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      保存数
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={newPost.engagement.saves}
                      onChange={(e) => setNewPost(prev => ({
                        ...prev,
                        engagement: { ...prev.engagement, saves: parseInt(e.target.value) || 0 }
                      }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* リーチ・インプレッション */}
              <div className="mb-6">
                <h4 className="text-lg font-medium text-slate-800 mb-4">
                  リーチ・インプレッション
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      リーチ数
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={newPost.engagement.reach}
                      onChange={(e) => setNewPost(prev => ({
                        ...prev,
                        engagement: { ...prev.engagement, reach: parseInt(e.target.value) || 0 }
                      }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      インプレッション数
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={newPost.engagement.impressions}
                      onChange={(e) => setNewPost(prev => ({
                        ...prev,
                        engagement: { ...prev.engagement, impressions: parseInt(e.target.value) || 0 }
                      }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* パフォーマンス指標 */}
              <div className="mb-6">
                <h4 className="text-lg font-medium text-slate-800 mb-4">
                  パフォーマンス指標
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {newPost.type === 'feed' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        保存率 (%)
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        value={newPost.performance.saveRate}
                        onChange={(e) => setNewPost(prev => ({
                          ...prev,
                          performance: { ...prev.performance, saveRate: parseFloat(e.target.value) || 0 }
                        }))}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                      />
                    </div>
                  )}
                  {newPost.type === 'reel' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        再生率 (%)
                      </label>
                      <input
                        type="number"
                        placeholder="0"
                        value={newPost.performance.playRate}
                        onChange={(e) => setNewPost(prev => ({
                          ...prev,
                          performance: { ...prev.performance, playRate: parseFloat(e.target.value) || 0 }
                        }))}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                      />
                    </div>
                  )}
                  {newPost.type === 'story' && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          視聴率 (%)
                        </label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newPost.performance.viewRate}
                          onChange={(e) => setNewPost(prev => ({
                            ...prev,
                            performance: { ...prev.performance, viewRate: parseFloat(e.target.value) || 0 }
                          }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          タップ率 (%)
                        </label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newPost.performance.tapRate}
                          onChange={(e) => setNewPost(prev => ({
                            ...prev,
                            performance: { ...prev.performance, tapRate: parseFloat(e.target.value) || 0 }
                          }))}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
              
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowAddPostModal(false)}
                  className="px-4 py-2 text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors duration-200"
                >
                  キャンセル
                </button>
                <button
                  onClick={addPost}
                  className="px-4 py-2 bg-[#ff8a15] hover:bg-[#e67a0d] text-white font-medium rounded-lg transition-colors duration-200"
                >
                  追加
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ユーザー満足度評価モーダル */}
        {showSatisfactionModal && selectedPostForSatisfaction && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-gray-500 bg-opacity-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
              <h3 className="text-lg font-semibold mb-4 text-slate-800">
                投稿評価
              </h3>
              
              <div className="mb-4">
                <p className="text-sm text-slate-600 mb-2">
                  投稿内容: {selectedPostForSatisfaction.content}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(selectedPostForSatisfaction.date).toLocaleDateString('ja-JP')} - 
                  {selectedPostForSatisfaction.type === 'feed' ? 'フィード' : 
                   selectedPostForSatisfaction.type === 'reel' ? 'リール' : 'ストーリー'}
                </p>
              </div>

              <div className="space-y-4">
                {/* 期待値 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    期待値 vs 実際の結果
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="expectation"
                        value="exceeded"
                        checked={satisfactionData.expectation === 'exceeded'}
                        onChange={(e) => setSatisfactionData(prev => ({ ...prev, expectation: e.target.value as 'exceeded' | 'met' | 'below' }))}
                        className="mr-2"
                      />
                      <span className="text-sm text-green-600">期待を上回った</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="expectation"
                        value="met"
                        checked={satisfactionData.expectation === 'met'}
                        onChange={(e) => setSatisfactionData(prev => ({ ...prev, expectation: e.target.value as 'exceeded' | 'met' | 'below' }))}
                        className="mr-2"
                      />
                      <span className="text-sm text-blue-600">期待通り</span>
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="expectation"
                        value="below"
                        checked={satisfactionData.expectation === 'below'}
                        onChange={(e) => setSatisfactionData(prev => ({ ...prev, expectation: e.target.value as 'exceeded' | 'met' | 'below' }))}
                        className="mr-2"
                      />
                      <span className="text-sm text-red-600">期待を下回った</span>
                    </label>
                  </div>
                </div>

                {/* 満足度 */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    満足度 (1-5)
                  </label>
                  <div className="flex space-x-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        onClick={() => setSatisfactionData(prev => ({ ...prev, satisfaction: rating }))}
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                          satisfactionData.satisfaction === rating
                            ? 'bg-[#ff8a15] text-white'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                </div>

                {/* コメント */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    コメント（任意）
                  </label>
                  <textarea
                    value={satisfactionData.comments}
                    onChange={(e) => setSatisfactionData(prev => ({ ...prev, comments: e.target.value }))}
                    rows={3}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    placeholder="なぜそう感じたか、改善点などがあれば教えてください"
                  />
                </div>

                {/* タグ */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    タグ（カンマ区切り）
                  </label>
                  <input
                    type="text"
                    value={satisfactionData.tags.join(', ')}
                    onChange={(e) => setSatisfactionData(prev => ({ 
                      ...prev, 
                      tags: e.target.value.split(',').map(tag => tag.trim()).filter(tag => tag)
                    }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent"
                    placeholder="例: 高エンゲージメント, 時間帯最適化, ハッシュタグ効果"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowSatisfactionModal(false)}
                  className="px-4 py-2 text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors duration-200"
                >
                  キャンセル
                </button>
                <button
                  onClick={handleSatisfactionSubmit}
                  className="px-4 py-2 bg-[#ff8a15] hover:bg-[#e67a0d] text-white font-medium rounded-lg transition-colors duration-200"
                >
                  評価を送信
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 個別分析モーダル */}
        {showIndividualAnalysisModal && selectedPostForAnalysis && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 bg-gray-500 bg-opacity-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-slate-800">
                  個別投稿分析
                </h3>
                <button
                  onClick={() => setShowIndividualAnalysisModal(false)}
                  className="text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* 投稿情報 */}
              <div className="mb-6 p-4 bg-slate-50 rounded-lg">
                <h4 className="font-medium text-slate-800 mb-2">分析対象投稿</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-slate-600">投稿日:</span>
                    <span className="ml-2">{new Date(selectedPostForAnalysis.date).toLocaleDateString('ja-JP')}</span>
                  </div>
                  <div>
                    <span className="text-slate-600">投稿タイプ:</span>
                    <span className="ml-2">
                      {selectedPostForAnalysis.type === 'feed' ? 'フィード' : 
                       selectedPostForAnalysis.type === 'reel' ? 'リール' : 'ストーリー'}
                    </span>
                  </div>
                  <div className="md:col-span-2">
                    <span className="text-slate-600">投稿内容:</span>
                    <p className="mt-1 text-slate-800">{selectedPostForAnalysis.content}</p>
                  </div>
                </div>
              </div>

              {/* 分析実行ボタン */}
              {!individualAnalysisResult && (
                <div className="text-center mb-6">
                  <button
                    onClick={runIndividualAnalysis}
                    disabled={isAnalyzingIndividual}
                    className="px-6 py-3 bg-[#ff8a15] hover:bg-[#e67a0d] disabled:bg-slate-400 text-white font-medium rounded-lg transition-colors duration-200"
                  >
                    {isAnalyzingIndividual ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent mr-2"></div>
                        AI分析中...
                      </div>
                    ) : (
                      'AI分析を実行（ユーザー評価を参考に）'
                    )}
                  </button>
                </div>
              )}

              {/* 分析結果表示 */}
              {individualAnalysisResult && (
                <div className="space-y-6">
                  <h4 className="text-lg font-semibold text-slate-800">分析結果</h4>
                  
                  {/* 総合スコア */}
                  <div className="bg-gradient-to-r from-[#ff8a15] to-[#ff6b00] rounded-lg p-6 text-white">
                    <h5 className="text-xl font-bold mb-2">総合スコア</h5>
                    <div className="text-3xl font-bold">{individualAnalysisResult.overallScore || 0}/100</div>
                    <p className="text-white/90 mt-2">{individualAnalysisResult.overallInsight || '分析結果を確認してください'}</p>
                  </div>

                  {/* ユーザー評価を参考にした分析 */}
                  {individualAnalysisResult.userFeedbackAnalysis && (
                    <div className="bg-blue-50 rounded-lg p-4">
                      <h5 className="font-semibold text-blue-900 mb-3">ユーザー評価を参考にした分析</h5>
                      <p className="text-blue-800">{individualAnalysisResult.userFeedbackAnalysis}</p>
                    </div>
                  )}

                  {/* AI推奨アクション */}
                  {individualAnalysisResult.aiRecommendations && (
                    <div className="bg-green-50 rounded-lg p-4">
                      <h5 className="font-semibold text-green-900 mb-3">AI推奨アクション</h5>
                      <ul className="space-y-2 text-green-800">
                        {individualAnalysisResult.aiRecommendations.map((recommendation: string, index: number) => (
                          <li key={index} className="flex items-start">
                            <span className="text-green-600 mr-2">•</span>
                            {recommendation}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* 詳細分析 */}
                  {individualAnalysisResult.detailedAnalysis && (
                    <div className="bg-slate-50 rounded-lg p-4">
                      <h5 className="font-semibold text-slate-900 mb-3">詳細分析</h5>
                      <div className="text-slate-700 whitespace-pre-wrap">
                        {individualAnalysisResult.detailedAnalysis}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  )
}
