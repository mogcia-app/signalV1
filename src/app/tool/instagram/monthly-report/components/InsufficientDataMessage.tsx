import React from 'react'
import Link from 'next/link'

interface InsufficientDataMessageProps {
  analysisCount: number
  minRequiredCount: number
  month: string
}

export default function InsufficientDataMessage({ 
  analysisCount, 
  minRequiredCount, 
  month 
}: InsufficientDataMessageProps) {
  const formatMonth = (monthString: string) => {
    const [year, month] = monthString.split('-')
    return `${year}年${parseInt(month)}月`
  }

  const remainingCount = minRequiredCount - analysisCount

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <div className="text-center">
        {/* アイコン */}
        <div className="w-20 h-20 bg-gradient-to-r from-orange-400 to-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>

        {/* メッセージ */}
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
          データが不足しています
        </h2>
        
        <p className="text-slate-600 dark:text-slate-400 mb-6 max-w-md mx-auto">
          {formatMonth(month)}の月次レポートを生成するには、投稿分析記録が{minRequiredCount}件以上必要です。
        </p>

        {/* 現在の状況 */}
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-6 mb-8 max-w-md mx-auto">
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-slate-800 dark:text-slate-200">
                {analysisCount}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                現在の記録数
              </div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-500">
                {remainingCount}
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                あと{remainingCount}件必要
              </div>
            </div>
          </div>
        </div>

        {/* プログレスバー */}
        <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3 mb-8 max-w-md mx-auto">
          <div 
            className="bg-gradient-to-r from-orange-400 to-red-500 h-3 rounded-full transition-all duration-500"
            style={{ width: `${Math.min((analysisCount / minRequiredCount) * 100, 100)}%` }}
          ></div>
        </div>

        {/* アクションボタン */}
        <div className="space-y-4">
          <Link
            href="/tool/instagram/analysis"
            className="inline-flex items-center px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white font-semibold rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            投稿分析を開始する
          </Link>

          <div className="text-sm text-slate-500 dark:text-slate-400">
            投稿分析を{remainingCount}件以上行うと、月次レポートが生成できるようになります
          </div>
        </div>

        {/* ヒント */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg max-w-md mx-auto">
          <h3 className="text-sm font-semibold text-blue-800 dark:text-blue-200 mb-2">
            💡 ヒント
          </h3>
          <ul className="text-xs text-blue-700 dark:text-blue-300 space-y-1 text-left">
            <li>• 毎日1-2件の投稿を分析しましょう</li>
            <li>• フィード、リール、ストーリーをバランスよく分析</li>
            <li>• 分析記録は自動的に蓄積されます</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
