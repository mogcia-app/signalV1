'use client'

import React from 'react'
import ToolLayout from '../../components/ToolLayout'
import MonthSelector from './components/MonthSelector'
import KPIDashboard from './components/KPIDashboard'
import HybridInsights from './components/HybridInsights'
import { useMonthlyReport } from './hooks/useMonthlyReport'

export default function InstagramMonthlyReportPage() {
  const {
    monthlyReportData,
    isLoadingReport,
    reportError,
    selectedMonth,
    setSelectedMonth,
    fetchMonthlyReport,
    hybridInsights,
    isGeneratingInsights,
    insightsError
  } = useMonthlyReport()

  return (
    <ToolLayout
      title="Instagram 月次レポート" 
      subtitle="月次の投稿パフォーマンスを分析し、レポートを生成できます。"
    >
      <div>
        {/* 月選択とレポート管理 */}
        <MonthSelector
          selectedMonth={selectedMonth}
          onMonthChange={setSelectedMonth}
          onRefresh={() => fetchMonthlyReport(selectedMonth)}
          isLoading={isLoadingReport}
          error={reportError}
        />

        {/* KPIダッシュボード */}
        {monthlyReportData && !isLoadingReport && (
          <KPIDashboard
            data={monthlyReportData}
            selectedMonth={selectedMonth}
          />
        )}

        {/* ハイブリッドインサイト */}
        {monthlyReportData && !isLoadingReport && (
          <HybridInsights
            insights={hybridInsights}
            isGenerating={isGeneratingInsights}
            error={insightsError}
          />
        )}
      </div>
    </ToolLayout>
  )
}
