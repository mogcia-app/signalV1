'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ToolLayout from '@/app/tool/components/ToolLayout'
import SNSPermissionGuard from '@/app/tool/components/SNSPermissionGuard'
import PlanOverview from '@/app/tool/instagram/components/PlanOverview'
import RealtimeKPIDashboard from '@/app/tool/instagram/components/RealtimeKPIDashboard'

interface Post {
  id: string
  content: string
  type: 'post' | 'story' | 'reel' | 'igtv'
  likes: number
  comments: number
  saves: number
  reach: number
  impressions: number
  engagement: number
  date: string
  createdAt: string
}

interface Task {
  id: string
  text: string
  completed: boolean
}

type TaskCategory = 'post' | 'idea' | 'analysis' | 'research' | 'meeting'

export default function InstagramDashboard() {
  const router = useRouter()
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [yesterdayPost, setYesterdayPost] = useState<Post | null>(null)
  const [hasAnalysisData, setHasAnalysisData] = useState(false)
  const [newPost, setNewPost] = useState({
    content: '',
    type: 'post' as const,
    likes: 0,
    comments: 0,
    saves: 0,
    reach: 0,
    impressions: 0
  })
  const [currentDate, setCurrentDate] = useState(new Date())

  // タスク管理
  const [tasks, setTasks] = useState<Record<TaskCategory, Task[]>>({
    post: [],
    idea: [],
    analysis: [],
    research: [],
    meeting: []
  })

  const [customTasks, setCustomTasks] = useState<Task[]>([])
  const [newTaskText, setNewTaskText] = useState('')
  const [isInitialized, setIsInitialized] = useState(false)

  // タスクの完了状態を計算
  const allTasks = [...Object.values(tasks).flat(), ...customTasks]
  const completedCount = allTasks.filter(task => task.completed).length
  const totalCount = allTasks.length

  useEffect(() => {
    fetchPostsData()
    loadTasksFromStorage()
  }, [])

  // 日付の自動更新
  useEffect(() => {
    const updateDate = () => {
      const now = new Date()
      setCurrentDate(now)
    }

    // 1分ごとに日付をチェック
    const interval = setInterval(updateDate, 60000)

    // コンポーネントのアンマウント時にクリーンアップ
    return () => clearInterval(interval)
  }, [])

  // ローカルストレージからタスクを読み込み
  const loadTasksFromStorage = () => {
    try {
      const savedCustomTasks = localStorage.getItem('instagram-custom-tasks')
      if (savedCustomTasks) {
        setCustomTasks(JSON.parse(savedCustomTasks))
      }
      setIsInitialized(true)
    } catch (error) {
      console.error('タスクの読み込みエラー:', error)
      setIsInitialized(true)
    }
  }

  // カスタムタスクをローカルストレージに保存
  const saveTasksToStorage = (tasks: Task[]) => {
    try {
      localStorage.setItem('instagram-custom-tasks', JSON.stringify(tasks))
    } catch (error) {
      console.error('タスクの保存エラー:', error)
    }
  }

  const fetchPostsData = async () => {
    try {
      setLoading(true)
      
      // Firebase認証トークンを取得
      const user = await import('firebase/auth').then(auth => auth.getAuth())
      const currentUser = user.currentUser
      
      if (!currentUser) {
        console.log('ユーザーがログインしていません')
        setLoading(false)
        return
      }

      const idToken = await currentUser.getIdToken()
      
      // 投稿データを取得
      const response = await fetch('/api/tool/instagram/posts?period=week', {
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        }
      })

      if (response.ok) {
        const data = await response.json()
        const postsData = data.data?.posts || []
        
        setPosts(postsData)
        setHasAnalysisData(postsData.length > 0)
        
        // 昨日の投稿を特定
        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        const yesterdayStr = yesterday.toISOString().split('T')[0]
        
        const yesterdayPostData = postsData.find((post: Post) => 
          post.date === yesterdayStr || 
          new Date(post.date).toISOString().split('T')[0] === yesterdayStr
        )
        
        setYesterdayPost(yesterdayPostData || null)
      } else {
        console.error('投稿データの取得に失敗しました')
        setHasAnalysisData(false)
      }
    } catch (error) {
      console.error('データ取得エラー:', error)
      setHasAnalysisData(false)
    } finally {
      setLoading(false)
    }
  }


  const toggleTask = (category: TaskCategory, taskId: string) => {
    setTasks(prev => ({
      ...prev,
      [category]: prev[category].map(task => 
        task.id === taskId ? { ...task, completed: !task.completed } : task
      )
    }))
  }

  const removeTask = (category: TaskCategory, taskId: string) => {
    setTasks(prev => ({
      ...prev,
      [category]: prev[category].filter(task => task.id !== taskId)
    }))
  }

  const addCustomTask = () => {
    if (newTaskText.trim()) {
      const newTask: Task = {
        id: Date.now().toString(),
        text: newTaskText.trim(),
        completed: false
      }
      const updatedTasks = [...customTasks, newTask]
      setCustomTasks(updatedTasks)
      saveTasksToStorage(updatedTasks)
      setNewTaskText('')
    }
  }

  const toggleCustomTask = (taskId: string) => {
    const updatedTasks = customTasks.map(task => 
      task.id === taskId ? { ...task, completed: !task.completed } : task
    )
    setCustomTasks(updatedTasks)
    saveTasksToStorage(updatedTasks)
  }

  const removeCustomTask = (taskId: string) => {
    const updatedTasks = customTasks.filter(task => task.id !== taskId)
    setCustomTasks(updatedTasks)
    saveTasksToStorage(updatedTasks)
  }

  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPost.content.trim()) {
      try {
        // Firebase認証トークンを取得
        const user = await import('firebase/auth').then(auth => auth.getAuth())
        const currentUser = user.currentUser
        
        if (!currentUser) {
          console.error('ユーザーがログインしていません')
          return
        }

        const idToken = await currentUser.getIdToken()
        
        // 投稿データをAPIに送信
        const postData = {
          content: newPost.content,
          type: newPost.type,
          date: new Date().toISOString().split('T')[0],
          engagement: {
            likes: newPost.likes,
            comments: newPost.comments,
            shares: 0,
            saves: newPost.saves,
            reach: newPost.reach,
            impressions: newPost.impressions
          },
          performance: {
            saveRate: newPost.saves > 0 ? (newPost.saves / Math.max(newPost.likes, 1)) * 100 : 0,
            playRate: 0,
            viewRate: 0,
            tapRate: 0
          }
        }

        const response = await fetch('/api/tool/instagram/posts', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(postData)
        })

        if (response.ok) {
          // データを再取得
          await fetchPostsData()
          
          setNewPost({
            content: '',
            type: 'post',
            likes: 0,
            comments: 0,
            saves: 0,
            reach: 0,
            impressions: 0
          })
        } else {
          console.error('投稿の保存に失敗しました')
        }
      } catch (error) {
        console.error('投稿送信エラー:', error)
      }
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setNewPost(prev => ({
      ...prev,
      [name]: name === 'type' ? value : (name === 'content' ? value : parseInt(value) || 0)
    }))
  }

  if (loading) {
    return (
      <ToolLayout title="Instagram ダッシュボード" subtitle="読み込み中...">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      </ToolLayout>
    )
  }

  return (
    <ToolLayout 
      title="Instagram ダッシュボード" 
      subtitle="アカウントの現状と改善ポイントを一目で確認できます。"
    >
      <SNSPermissionGuard snsKey="instagram" snsName="Instagram" title="Instagram HOME">
        {/* 今回計画内容 */}
        <PlanOverview />

        {/* リアルタイムKPIダッシュボード */}
        <RealtimeKPIDashboard />

        {/* メイン2カラムレイアウト */}
        <main className="home-layout grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左カラム：行動ナビゲーション系 */}
          <section className="home-left lg:col-span-2 space-y-6">
            {/* 今日の目標と進捗 */}
            <section className="block kpi-goal-box bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-6">
                <h2 className="block-title text-xl font-semibold text-slate-800 dark:text-slate-200">
                  🎯 今日の目標と進捗
                </h2>
                <div className="text-sm text-slate-500 dark:text-slate-400">
                  {currentDate.toLocaleDateString('ja-JP', { 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric',
                    weekday: 'long'
                  })}
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* 投稿目標 */}
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border-2 border-orange-200 dark:border-orange-700">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-orange-600 dark:text-orange-400">📝</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">投稿目標</span>
                    </div>
                    <span className="text-2xl font-bold text-orange-600 dark:text-orange-400">設定なし</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 dark:text-slate-400">今日の投稿数</span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{posts.filter(post => {
                        const today = new Date().toDateString()
                        const postDate = new Date(post.date || post.createdAt).toDateString()
                        return today === postDate
                      }).length}件</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                      設定画面で目標を設定してください
                    </div>
                  </div>
                </div>

                {/* タスク進捗 */}
                <div className="bg-white dark:bg-slate-800 rounded-xl p-4 border-2 border-orange-200 dark:border-orange-700">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-orange-600 dark:text-orange-400">✅</span>
                      <span className="font-semibold text-slate-800 dark:text-slate-200">タスク進捗</span>
                    </div>
                    <span className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                      {completedCount}/{totalCount}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600 dark:text-slate-400">完了率</span>
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                        {Math.round((completedCount / Math.max(1, totalCount)) * 100)}%
                      </span>
                    </div>
                    <div className="w-full bg-orange-100 dark:bg-orange-900/30 rounded-full h-2">
                      <div 
                        className="bg-orange-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.round((completedCount / Math.max(1, totalCount)) * 100))}%` }}
                      />
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                      {completedCount === totalCount ? '🎉 すべて完了！' : `${totalCount - completedCount}件 残り`}
                    </div>
                  </div>
                </div>
              </div>

              {/* 投稿記録フォーム */}
              <div className="mt-6 bg-white dark:bg-slate-800 rounded-xl p-4 border-2 border-orange-200 dark:border-orange-700">
                <div className="mb-4">
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 flex items-center">
                    <span className="text-orange-600 dark:text-orange-400 mr-2">📝</span>
                    投稿記録
                  </h3>
                </div>

                <form onSubmit={handlePostSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="form-row">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          投稿内容
                        </label>
                        <textarea
                          name="content"
                          value={newPost.content}
                          onChange={handleInputChange}
                          placeholder="投稿内容を入力..."
                          rows={3}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                          required
                        />
                      </div>

                      <div className="form-row">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          投稿タイプ
                        </label>
                        <select
                          name="type"
                          value={newPost.type}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        >
                          <option value="post">投稿</option>
                          <option value="story">ストーリー</option>
                          <option value="reel">リール</option>
                          <option value="igtv">IGTV</option>
                        </select>
                      </div>
                    </div>

                    <div className="form-row">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        ハッシュタグ
                      </label>
                      <input
                        type="text"
                        name="hashtags"
                        placeholder="#ハッシュタグ #を入力"
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="form-row">
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        投稿時間
                      </label>
                      <input
                        type="datetime-local"
                        name="postTime"
                        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="form-row">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          いいね数
                        </label>
                        <input
                          type="number"
                          name="likes"
                          value={newPost.likes}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="form-row">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          コメント数
                        </label>
                        <input
                          type="number"
                          name="comments"
                          value={newPost.comments}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="form-row">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          保存数
                        </label>
                        <input
                          type="number"
                          name="saves"
                          value={newPost.saves}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      <div className="form-row">
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                          リーチ
                        </label>
                        <input
                          type="number"
                          name="reach"
                          value={newPost.reach}
                          onChange={handleInputChange}
                          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="px-6 py-2 bg-[#ff8a15] hover:bg-[#e67e00] text-white rounded-lg transition-colors"
                      >
                        投稿を記録
                      </button>
                    </div>
                  </form>
              </div>
            </section>
          </section>

          {/* 右カラム：成果・分析・インサイト系 */}
          <section className="home-right space-y-6">
            {/* 今日やるべきこと */}
            <div className="block today-tasks-block bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200 flex items-center">
                <span className="text-orange-600 dark:text-orange-400 mr-2">📋</span>
                今日やるべきこと
                <span className="text-sm text-orange-600 ml-2">
                  {completedCount}/{totalCount} 完了
                </span>
              </h2>
              
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {!isInitialized ? (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500 mx-auto mb-2"></div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      読み込み中...
                    </p>
                  </div>
                ) : allTasks.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-4">📝</div>
                    <h3 className="text-lg font-medium text-slate-600 dark:text-slate-400 mb-2">
                      やるべきことを設定しよう
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-500 mb-4">
                      下のフォームからタスクを追加して、<br />
                      今日の目標を明確にしましょう
                    </p>
                    <div className="text-xs text-slate-400 dark:text-slate-500">
                      💡 タスクを追加すると進捗が追跡できます
                    </div>
                  </div>
                ) : (
                  <>
                    {(
                      [
                        ['📌 投稿関連', 'post'] as const,
                        ['💡 ネタ関連', 'idea'] as const,
                        ['📈 分析・計画', 'analysis'] as const,
                        ['🔍 リサーチ・調査', 'research'] as const,
                        ['🗓 会議・打ち合わせ', 'meeting'] as const,
                      ]
                    ).map(([label, cat]) => {
                      const categoryTasks = tasks[cat].filter(task => !task.completed)
                      if (categoryTasks.length === 0) return null
                      
                      return (
                        <div className="task-category" key={cat}>
                          <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                            {label} ({categoryTasks.length}件)
                          </h4>
                          <ul className="task-list space-y-1">
                            {categoryTasks.slice(0, 2).map(task => (
                              <li key={task.id} className="flex items-center justify-between gap-2">
                                <label className="flex items-center gap-2 cursor-pointer select-none flex-1">
                                  <input
                                    aria-label={`${label} - ${task.text}`}
                                    type="checkbox"
                                    checked={task.completed}
                                    onChange={() => toggleTask(cat, task.id)}
                                    className="text-[#ff8a15] focus:ring-[#ff8a15] w-3 h-3"
                                  />
                                  <span className={`text-xs ${task.completed ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
                                    {task.text}
                                  </span>
                                </label>
                                <button
                                  onClick={() => removeTask(cat, task.id)}
                                  className="text-xs px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300"
                                  aria-label="タスク削除"
                                >
                                  ×
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )
                    })}
                    
                    {/* カスタムタスク */}
                    {customTasks.length > 0 && (
                      <div className="task-category">
                        <h4 className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                          📝 自由記入 ({customTasks.length}件)
                        </h4>
                        <ul className="task-list space-y-1">
                          {customTasks.slice(0, 5).map(task => (
                            <li key={task.id} className="flex items-center justify-between gap-2">
                              <label className="flex items-center gap-2 cursor-pointer select-none flex-1">
                                <input
                                  aria-label={`自由記入 - ${task.text}`}
                                  type="checkbox"
                                  checked={task.completed}
                                  onChange={() => toggleCustomTask(task.id)}
                                  className="text-[#ff8a15] focus:ring-[#ff8a15] w-3 h-3"
                                />
                                <span className={`text-xs ${task.completed ? 'line-through text-slate-400' : 'text-slate-700 dark:text-slate-300'}`}>
                                  {task.text}
                                </span>
                              </label>
                              <button
                                onClick={() => removeCustomTask(task.id)}
                                className="text-xs px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-600 dark:text-slate-300"
                                aria-label="タスク削除"
                              >
                                ×
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}
              </div>
              
              {/* カスタムタスク入力 */}
              <div className={`mt-4 flex gap-2 ${allTasks.length === 0 ? 'border-2 border-dashed border-orange-300 dark:border-orange-600 rounded-lg p-4 bg-orange-50 dark:bg-orange-900/20' : ''}`}>
                <input
                  type="text"
                  value={newTaskText}
                  onChange={(e) => setNewTaskText(e.target.value)}
                  placeholder={allTasks.length === 0 ? "例: 今日の投稿を作成する" : "新しいタスクを追加..."}
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-[#ff8a15] focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                  onKeyPress={(e) => e.key === 'Enter' && addCustomTask()}
                />
                <button
                  onClick={addCustomTask}
                  className={`px-3 py-2 text-white text-sm rounded-md transition-colors ${
                    allTasks.length === 0 
                      ? 'bg-orange-500 hover:bg-orange-600' 
                      : 'bg-[#ff8a15] hover:bg-[#e67e00]'
                  }`}
                >
                  {allTasks.length === 0 ? '開始' : '追加'}
                </button>
              </div>
              
              {allTasks.length === 0 && (
                <div className="mt-2 text-xs text-orange-600 dark:text-orange-400 text-center">
                  ✨ 最初のタスクを追加して、今日の目標を設定しましょう
                </div>
              )}
            </div>

            {/* 昨日の投稿の速報 */}
            <div className="block yesterday-post-block bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200 flex items-center">
                <span className="text-orange-600 dark:text-orange-400 mr-2">📊</span>
                昨日の投稿の速報
              </h2>
              
              {!hasAnalysisData ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">📊</div>
                  <h3 className="text-lg font-medium text-slate-600 dark:text-slate-400 mb-2">
                    分析データがありません
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-500 mb-4">
                    投稿データを入力して分析を開始しましょう
                  </p>
                  <button 
                    onClick={() => router.push('/tool/instagram/analysis')}
                    className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm rounded-lg transition-colors"
                  >
                    分析ページへ
                  </button>
                </div>
              ) : yesterdayPost ? (
                <div className="post-preview flex gap-4">
                  <div className="post-thumbnail">
                    <div className="w-full h-32 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-700 dark:to-slate-600 rounded-lg flex items-center justify-center">
                      <span className="text-slate-500 dark:text-slate-400">📷 投稿サムネイル</span>
                    </div>
                  </div>
                  <div className="post-stats space-y-2">
                    <p className="text-slate-700 dark:text-slate-300">
                      <strong>保存数：</strong> {yesterdayPost.saves}件
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      <strong>いいね：</strong> {yesterdayPost.likes}件
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      <strong>コメント：</strong> {yesterdayPost.comments}件
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      <strong>リーチ：</strong> {yesterdayPost.reach}件
                    </p>
                    <p className="text-slate-700 dark:text-slate-300">
                      <strong>エンゲージメント率：</strong> {yesterdayPost.engagement?.toFixed(1) || '0.0'}%
                    </p>
                    <button 
                      onClick={() => router.push('/tool/instagram/analysis')}
                      className="mt-3 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-sm rounded-lg transition-colors"
                    >
                      詳細分析へ
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">📝</div>
                  <h3 className="text-lg font-medium text-slate-600 dark:text-slate-400 mb-2">
                    昨日の投稿がありません
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-500 mb-4">
                    投稿を記録して分析データを蓄積しましょう
                  </p>
                  <button 
                    onClick={() => router.push('/tool/instagram/analysis')}
                    className="px-4 py-2 bg-[#ff8a15] hover:bg-[#e67e00] text-white text-sm rounded-lg transition-colors"
                  >
                    分析ページへ
                  </button>
                </div>
              )}
            </div>

          </section>
        </main>
      </SNSPermissionGuard>
    </ToolLayout>
  )
}