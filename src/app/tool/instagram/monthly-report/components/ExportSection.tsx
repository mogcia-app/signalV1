import React, { useState } from 'react'

interface ExportSectionProps {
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
    selectedMonth: string
  }
}

export default function ExportSection({ data }: ExportSectionProps) {
  const [isExporting, setIsExporting] = useState<string | null>(null)

  const formatMonth = (monthString: string) => {
    const [year, month] = monthString.split('-')
    return `${year}年${parseInt(month)}月`
  }

  const handleExport = async (format: 'pdf' | 'csv' | 'image') => {
    setIsExporting(format)
    
    try {
      const response = await fetch('/api/tool/instagram/monthly-report/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          format,
          data,
          month: formatMonth(data.selectedMonth)
        })
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        
        const filename = `instagram-report-${data.selectedMonth}.${format === 'image' ? 'png' : format}`
        a.download = filename
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else {
        throw new Error('エクスポートに失敗しました')
      }
    } catch (error) {
      console.error('エクスポートエラー:', error)
      alert('エクスポートに失敗しました。もう一度お試しください。')
    } finally {
      setIsExporting(null)
    }
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-lg border border-slate-200 dark:border-slate-700">
      <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-6">📤 レポートエクスポート</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* PDFエクスポート */}
        <div className="bg-gradient-to-br from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 rounded-xl p-6 border border-red-200 dark:border-red-700">
          <div className="flex items-center mb-4">
            <div className="w-12 h-12 bg-red-500 rounded-lg flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">PDFレポート</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">印刷・共有用</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            グラフとチャートを含む美しいPDFレポートを生成します。プレゼンテーションや印刷に最適です。
          </p>
          <button
            onClick={() => handleExport('pdf')}
            disabled={isExporting === 'pdf'}
            className="w-full bg-red-500 hover:bg-red-600 disabled:bg-slate-400 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
          >
            {isExporting === 'pdf' ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>生成中...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>PDFをダウンロード</span>
              </>
            )}
          </button>
        </div>

        {/* CSVエクスポート */}
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-6 border border-green-200 dark:border-green-700">
          <div className="flex items-center mb-4">
            <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">CSVデータ</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">分析・編集用</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            詳細なデータをCSV形式でエクスポートします。ExcelやGoogleスプレッドシートで編集・分析できます。
          </p>
          <button
            onClick={() => handleExport('csv')}
            disabled={isExporting === 'csv'}
            className="w-full bg-green-500 hover:bg-green-600 disabled:bg-slate-400 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
          >
            {isExporting === 'csv' ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>生成中...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>CSVをダウンロード</span>
              </>
            )}
          </button>
        </div>

        {/* 画像エクスポート */}
        <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-700">
          <div className="flex items-center mb-4">
            <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center mr-4">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">画像レポート</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">SNS共有用</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            レポートの要約を画像としてエクスポートします。Instagramストーリーや投稿で共有できます。
          </p>
          <button
            onClick={() => handleExport('image')}
            disabled={isExporting === 'image'}
            className="w-full bg-purple-500 hover:bg-purple-600 disabled:bg-slate-400 text-white py-2 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2"
          >
            {isExporting === 'image' ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>生成中...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>画像をダウンロード</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* エクスポート履歴 */}
      <div className="mt-8 p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">💡 エクスポートのヒント</h3>
        <ul className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
          <li>• PDF: プレゼンテーションや印刷に最適です</li>
          <li>• CSV: データの詳細分析や他ツールとの連携に便利です</li>
          <li>• 画像: SNSでの成果共有やクライアント報告に活用できます</li>
        </ul>
      </div>
    </div>
  )
}
