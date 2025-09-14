import React, { useState, useEffect } from 'react'

interface ActionItemsProps {
  data: {
    totalPosts: number
    totalLikes: number
    totalComments: number
    totalSaves: number
    avgEngagementRate: string
    followers: number
    newFollowers: number
    bestTime: string
    topPostType: string
    topHashtag: string
    weeklyData?: any[]
    dailyData?: any[]
    hashtagPerformance?: any[]
    timeSlotData?: any[]
  }
  selectedMonth: string
}

interface ActionItem {
  id: string
  priority: 'high' | 'medium' | 'low'
  category: string
  title: string
  description: string
  actions: string[]
}

interface Insight {
  type: 'positive' | 'warning' | 'info'
  title: string
  description: string
}

interface ActionItemsData {
  actionItems: ActionItem[]
  insights: Insight[]
  month: string
  generatedAt: string
}

export default function ActionItems({ data, selectedMonth }: ActionItemsProps) {
  const [actionItemsData, setActionItemsData] = useState<ActionItemsData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // アクションアイテムデータを取得
  const fetchActionItems = async () => {
    setIsLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/tool/instagram/monthly-report/action-items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ month: selectedMonth })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setActionItemsData(result.data)
        } else {
          setError('アクションアイテムの取得に失敗しました')
        }
      } else {
        setError('アクションアイテムの取得に失敗しました')
      }
    } catch (err) {
      setError('アクションアイテムの取得中にエラーが発生しました')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchActionItems()
  }, [selectedMonth])

  const actionItems = actionItemsData?.actionItems || []
  
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="animate-pulse">
          <div className="h-6 bg-slate-200 dark:bg-slate-600 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-slate-200 dark:bg-slate-600 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
        <div className="text-center text-red-500 dark:text-red-400">
          <p>{error}</p>
          <button 
            onClick={fetchActionItems}
            className="mt-4 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
          >
            再試行
          </button>
        </div>
      </div>
    )
  }
  
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'border-red-200 bg-red-50 dark:border-red-700 dark:bg-red-900/20'
      case 'medium':
        return 'border-yellow-200 bg-yellow-50 dark:border-yellow-700 dark:bg-yellow-900/20'
      case 'low':
        return 'border-green-200 bg-green-50 dark:border-green-700 dark:bg-green-900/20'
      default:
        return 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-900/20'
    }
  }
  
  const getPriorityText = (priority: string) => {
    switch (priority) {
      case 'high':
        return '🔴 高優先度'
      case 'medium':
        return '🟡 中優先度'
      case 'low':
        return '🟢 低優先度'
      default:
        return '⚪ 通常'
    }
  }
  
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">🎯 アクションアイテム</h2>
        <div className="text-sm text-slate-500 dark:text-slate-400">
          {actionItems.length}件の改善提案
        </div>
      </div>
      
      <div className="space-y-6">
        {actionItems.map((item, index) => (
          <div
            key={index}
            className={`rounded-xl p-6 border ${getPriorityColor(item.priority)}`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-2">
                  <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                    {item.category}
                  </span>
                  <span className="text-xs px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400">
                    {getPriorityText(item.priority)}
                  </span>
                </div>
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  {item.title}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 mb-4">
                  {item.description}
                </p>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                具体的なアクション:
              </h4>
              <ul className="space-y-2">
                {item.actions.map((action, actionIndex) => (
                  <li key={actionIndex} className="flex items-start space-x-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {action}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
      
      {/* 次のステップ */}
      <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl border border-blue-200 dark:border-blue-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-3">
          📋 次のステップ
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">1</div>
            <span className="text-slate-600 dark:text-slate-400">優先度の高いアクションから実行</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">2</div>
            <span className="text-slate-600 dark:text-slate-400">1週間後に進捗を確認</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-xs font-bold">3</div>
            <span className="text-slate-600 dark:text-slate-400">来月のレポートで効果を測定</span>
          </div>
        </div>
      </div>
    </div>
  )
}
