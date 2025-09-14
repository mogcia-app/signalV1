'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '../../../../../contexts/AuthContext'

export function useMonthlyReport() {
  const { user } = useAuth()
  
  // 状態管理
  const [monthlyReportData, setMonthlyReportData] = useState<any>(null)
  const [isLoadingReport, setIsLoadingReport] = useState(false)
  const [reportError, setReportError] = useState('')
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  
  // ハイブリッドインサイトの状態
  const [hybridInsights, setHybridInsights] = useState<{
    statistical: any[],
    aiPredicted: any[],
    customLogic: any[]
  }>({
    statistical: [],
    aiPredicted: [],
    customLogic: []
  })
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false)
  const [insightsError, setInsightsError] = useState('')

  // 現在の月を取得
  function getCurrentMonth(): string {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }

  // 月次レポートデータを取得
  const fetchMonthlyReport = async (month: string) => {
    if (!user) return

    setIsLoadingReport(true)
    setReportError('')
    
    try {
      const idToken = await user.getIdToken()
      const response = await fetch('/api/tool/instagram/monthly-report', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ month })
      })

      if (!response.ok) {
        throw new Error('月次レポートの取得に失敗しました')
      }

      const data = await response.json()
      if (data.success) {
        setMonthlyReportData(data.data)
        // ハイブリッドインサイトを生成
        generateHybridInsights(data.data)
      }
    } catch (error) {
      console.error('月次レポート取得エラー:', error)
      setReportError(error instanceof Error ? error.message : '月次レポートの取得に失敗しました')
    } finally {
      setIsLoadingReport(false)
    }
  }

  // ハイブリッドインサイト生成
  const generateHybridInsights = async (reportData: any) => {
    setIsGeneratingInsights(true)
    setInsightsError('')
    
    try {
      // 1. 統計分析インサイト（自社ロジック）
      const statisticalInsights = generateStatisticalInsights(reportData)
      
      // 2. AI予測インサイト（AI + 自社ロジック）
      const aiPredictedInsights = await generateAIPredictedInsights(reportData)
      
      // 3. 独自ロジックインサイト（自社ロジック）
      const customLogicInsights = generateCustomLogicInsights(reportData)
      
      setHybridInsights({
        statistical: statisticalInsights,
        aiPredicted: aiPredictedInsights,
        customLogic: customLogicInsights
      })
    } catch (error) {
      console.error('インサイト生成エラー:', error)
      setInsightsError(error instanceof Error ? error.message : 'インサイトの生成に失敗しました')
    } finally {
      setIsGeneratingInsights(false)
    }
  }

  // 統計分析インサイト生成（自社ロジック）
  const generateStatisticalInsights = (data: any) => {
    const insights = []
    
    // エンゲージメント率の分析
    if (data.avgEngagementRate) {
      const engagementRate = data.avgEngagementRate
      if (engagementRate > 10) {
        insights.push({
          id: 'stat-1',
          type: 'statistical',
          category: 'パフォーマンス分析',
          title: '高いエンゲージメント率を維持',
          description: `現在のエンゲージメント率${engagementRate}%は業界平均を上回っています。この傾向を維持するための戦略を継続してください。`,
          impact: 'high',
          confidence: 95,
          dataPoints: [
            { metric: '現在のエンゲージメント率', value: `${engagementRate}%` },
            { metric: '業界平均', value: '3-5%' },
            { metric: '優位性', value: `${(engagementRate - 5).toFixed(1)}%` }
          ],
          actionSteps: [
            '現在の投稿戦略を維持',
            '高パフォーマンス投稿のパターン分析',
            '成功要因の文書化'
          ],
          expectedOutcome: '現在の高パフォーマンス維持',
          timeline: '継続的',
          source: '統計分析'
        })
      } else if (engagementRate < 3) {
        insights.push({
          id: 'stat-2',
          type: 'statistical',
          category: '改善要因',
          title: 'エンゲージメント率の改善が必要',
          description: `現在のエンゲージメント率${engagementRate}%は業界平均を下回っています。投稿内容とタイミングの見直しが必要です。`,
          impact: 'high',
          confidence: 90,
          dataPoints: [
            { metric: '現在のエンゲージメント率', value: `${engagementRate}%` },
            { metric: '業界平均', value: '3-5%' },
            { metric: '改善余地', value: `${(5 - engagementRate).toFixed(1)}%` }
          ],
          actionSteps: [
            '投稿時間の最適化',
            'コンテンツ品質の向上',
            'ハッシュタグ戦略の見直し'
          ],
          expectedOutcome: 'エンゲージメント率+2%',
          timeline: '2-4週間',
          source: '統計分析'
        })
      }
    }

    // 投稿頻度の分析
    if (data.totalPosts) {
      const weeklyPosts = data.totalPosts / 4
      if (weeklyPosts < 3) {
        insights.push({
          id: 'stat-3',
          type: 'statistical',
          category: '投稿戦略',
          title: '投稿頻度の増加でリーチ拡大',
          description: `現在の週間投稿数${weeklyPosts.toFixed(1)}件は最適な頻度を下回っています。週3-5回の投稿でリーチを拡大できます。`,
          impact: 'medium',
          confidence: 85,
          dataPoints: [
            { metric: '現在の週間投稿数', value: `${weeklyPosts.toFixed(1)}件` },
            { metric: '推奨投稿数', value: '3-5件/週' },
            { metric: '改善余地', value: `${(4 - weeklyPosts).toFixed(1)}件/週` }
          ],
          actionSteps: [
            '投稿スケジュールの最適化',
            'コンテンツカレンダーの作成',
            '投稿リマインダーの設定'
          ],
          expectedOutcome: 'リーチ数+20%',
          timeline: '1-2週間',
          source: '統計分析'
        })
      }
    }

    return insights
  }

  // AI予測インサイト生成（AI + 自社ロジック）
  const generateAIPredictedInsights = async (data: any) => {
    try {
      // 実際のAI API呼び出し
      const response = await fetch('/api/ai/monthly-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data })
      })
      
      if (response.ok) {
        const aiInsights = await response.json()
        return aiInsights.insights || []
      }
    } catch (error) {
      console.error('AI予測インサイト生成エラー:', error)
    }
    
    return []
  }

  // 独自ロジックインサイト生成（自社ロジック）
  const generateCustomLogicInsights = (data: any) => {
    const insights = []
    
    // 投稿タイプ別パフォーマンス分析
    if (data.postTypeDistribution) {
      const feedPosts = data.postTypeDistribution.find((p: any) => p.type === 'フィード')?.count || 0
      const reelPosts = data.postTypeDistribution.find((p: any) => p.type === 'リール')?.count || 0
      const storyPosts = data.postTypeDistribution.find((p: any) => p.type === 'ストーリー')?.count || 0
      
      if (reelPosts > feedPosts && reelPosts > storyPosts) {
        insights.push({
          id: 'custom-1',
          type: 'custom_logic',
          category: 'コンテンツ戦略',
          title: 'リール中心戦略の効果確認',
          description: 'リール投稿が最も多く、Instagramのアルゴリズムに最適化されています。この戦略を継続することで、リーチとエンゲージメントの向上が期待できます。',
          impact: 'high',
          confidence: 88,
          dataPoints: [
            { metric: 'リール投稿数', value: `${reelPosts}件` },
            { metric: 'フィード投稿数', value: `${feedPosts}件` },
            { metric: 'ストーリー投稿数', value: `${storyPosts}件` }
          ],
          actionSteps: [
            'リール投稿の品質向上',
            'トレンドハッシュタグの活用',
            'リール専用の投稿スケジュール維持'
          ],
          expectedOutcome: 'リーチ数+15%、エンゲージメント+10%',
          timeline: '継続的',
          source: '独自ロジック分析'
        })
      }
    }

    return insights
  }

  // 月次レポートデータを取得
  useEffect(() => {
    if (user && selectedMonth) {
      fetchMonthlyReport(selectedMonth)
    }
  }, [user, selectedMonth])

  return {
    monthlyReportData,
    isLoadingReport,
    reportError,
    selectedMonth,
    setSelectedMonth,
    fetchMonthlyReport,
    hybridInsights,
    isGeneratingInsights,
    insightsError
  }
}
