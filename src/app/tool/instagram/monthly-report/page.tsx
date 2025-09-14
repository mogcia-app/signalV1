'use client'

import React, { useState, useEffect } from 'react'
import ToolLayout from '../../components/ToolLayout'
import { useAuth } from '../../../../contexts/AuthContext'
import KPIDashboard from './components/KPIDashboard'
import AnalysisSection from './components/AnalysisSection'
import ContentMindMap from './components/ContentMindMap'
import MonthlyComparison from './components/MonthlyComparison'
import TrendAnalysis from './components/TrendAnalysis'
import HashtagAnalysis from './components/HashtagAnalysis'
import TimeAnalysis from './components/TimeAnalysis'
import ActionItems from './components/ActionItems'
import EngagementRanking from './components/EngagementRanking'
import AIAnalysis from './components/AIAnalysis'
import ExportSection from './components/ExportSection'
import InsufficientDataMessage from './components/InsufficientDataMessage'
import PlanDataDisplay from './components/PlanDataDisplay'
import LoadingState from './components/LoadingState'
import ErrorState from './components/ErrorState'

export default function InstagramMonthlyReportPage() {
  const { user } = useAuth()
  
  // 状態管理
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth())
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [reportData, setReportData] = useState<any>(null)
  const [planData, setPlanData] = useState<any>(null)
  const [isLoadingPlan, setIsLoadingPlan] = useState(false)
  
  // データ蓄積チェック
  const [analysisCount, setAnalysisCount] = useState(0)
  const [canGenerateReport, setCanGenerateReport] = useState(false)
  const [isCheckingData, setIsCheckingData] = useState(false)

  // 現在の月を取得
  function getCurrentMonth(): string {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  }


  // プランデータを取得（統一API使用）
  const fetchPlanData = async (month?: string) => {
    console.log('🚀 統一プランデータ取得開始:', { user: !!user, month })
    if (!user) {
      console.log('❌ ユーザーが存在しないため、プランデータ取得をスキップ')
      return
    }

    console.log('🔄 プランデータ取得開始...', month ? `対象月: ${month}` : '')
    setIsLoadingPlan(true)
    setError('') // エラーをリセット
    
    try {
      const idToken = await user.getIdToken()
      
      // 統一プランデータAPIを使用
      const response = await fetch('/api/tool/instagram/plan-data', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      console.log('📡 統一プランデータAPI応答:', response.status, response.statusText)

      if (response.ok) {
        const data = await response.json()
        console.log('📊 統一プランデータ取得結果:', data)
        
        if (data.success && data.data) {
          console.log('✅ 統一プランデータ取得成功:', data.data)
          setPlanData(data.data)
        } else {
          console.log('⚠️ プランデータが存在しません')
          setPlanData(null)
        }
      } else {
        const errorData = await response.json().catch(() => ({}))
        console.error('❌ 統一プランデータAPI失敗:', response.status, errorData)
        setError(`プランデータの取得に失敗しました: ${errorData.error || '不明なエラー'}`)
        setPlanData(null)
      }
    } catch (err) {
      console.error('❌ プランデータ取得エラー:', err)
      setError(`プランデータの取得中にエラーが発生しました: ${err instanceof Error ? err.message : '不明なエラー'}`)
      setPlanData(null)
    } finally {
      setIsLoadingPlan(false)
    }
  }

  // データ蓄積チェック
  const checkAnalysisData = async (month: string) => {
    if (!user) return

    console.log('🔍 分析データ蓄積チェック開始:', month)
    setIsCheckingData(true)
    try {
      const idToken = await user.getIdToken()
      const response = await fetch(`/api/tool/instagram/monthly-report/analysis-count?month=${month}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${idToken}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        console.log('📊 分析データチェック結果:', data)
        if (data.success) {
          setAnalysisCount(data.data.analysisCount)
          setCanGenerateReport(data.data.canGenerateReport)
        }
      } else {
        console.error('❌ 分析データチェック失敗:', response.status)
      }
    } catch (err) {
      console.error('❌ 分析データチェックエラー:', err)
    } finally {
      setIsCheckingData(false)
    }
  }

  // 月次レポートを取得
  const fetchMonthlyReport = async (month: string) => {
    if (!user) return

    setIsLoading(true)
    setError('')
    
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

      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          setReportData(result.data)
        } else {
          setError('月次レポートの取得に失敗しました')
        }
      } else {
        setError('月次レポートの取得に失敗しました')
      }
    } catch (err) {
      console.error('月次レポート取得エラー:', err)
      setError('月次レポートの取得に失敗しました')
    } finally {
      setIsLoading(false)
    }
  }

  // 初期データ読み込み
  useEffect(() => {
    console.log('🔄 useEffect実行:', { user: !!user, selectedMonth })
    if (user) {
      console.log('🔍 分析データ蓄積チェック開始')
      checkAnalysisData(selectedMonth)
      console.log('📊 月次レポート取得開始')
      fetchMonthlyReport(selectedMonth)
      console.log('📋 プランデータ取得開始')
      fetchPlanData(selectedMonth)
    } else {
      console.log('❌ ユーザーが存在しません')
      setPlanData(null)
      setReportData(null)
    }
  }, [user, selectedMonth])

  return (
    <ToolLayout
      title="Instagram 月次レポート"
    >
      <div className="space-y-8">
        {/* ヘッダーセクション */}
        <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-2xl p-8 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Instagram 月次レポート</h1>
              <p className="text-white/90 text-lg">月間パフォーマンスを詳細分析して戦略を最適化</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold">{selectedMonth}</div>
              <div className="text-white/80">対象月</div>
            </div>
          </div>
        </div>

        {/* プランデータ表示 */}
        <PlanDataDisplay 
          planData={planData} 
          isLoading={isLoadingPlan}
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          onRefresh={() => fetchMonthlyReport(selectedMonth)}
          isReportLoading={isLoading}
        />

        {/* エラー表示 */}
        {error && <ErrorState error={error} />}

        {/* ローディング表示 */}
        {isLoading && <LoadingState />}

        {/* データ不足表示 */}
        {!isLoading && !error && !canGenerateReport && !isCheckingData && (
          <InsufficientDataMessage 
            analysisCount={analysisCount}
            minRequiredCount={10}
            month={selectedMonth}
          />
        )}

        {/* レポートデータ表示 */}
        {reportData && !isLoading && canGenerateReport && (
          <>
            {/* KPIダッシュボード */}
            <KPIDashboard data={reportData} />

             {/* 分析セクション */}
             <AnalysisSection data={reportData} />

            {/* コンテンツマインドマップ */}
            <ContentMindMap 
              data={reportData}
              selectedMonth={selectedMonth}
            />

            {/* 前月比較 */}
            <MonthlyComparison 
              current={reportData} 
              previous={reportData.previousMonth} 
            />

            {/* トレンド分析 */}
            <TrendAnalysis 
              weeklyData={reportData.weeklyData}
              dailyData={reportData.dailyData}
            />

            {/* ハッシュタグ分析 */}
            <HashtagAnalysis 
              hashtagPerformance={reportData.hashtagPerformance}
            />

            {/* 時間帯分析 */}
            <TimeAnalysis 
              timeSlotData={reportData.timeSlotData}
            />

            {/* エンゲージメントランキング */}
            <EngagementRanking 
              data={reportData}
              selectedMonth={selectedMonth}
            />

            {/* アクションアイテム */}
            <ActionItems 
              data={reportData}
              selectedMonth={selectedMonth}
            />

            {/* AI分析 */}
            <AIAnalysis 
              data={reportData}
              selectedMonth={selectedMonth}
            />

            {/* レポートエクスポート */}
            <ExportSection data={{...reportData, selectedMonth}} />

          </>
        )}
      </div>
    </ToolLayout>
  )
}
