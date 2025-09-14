import React from 'react'
import { PerformanceData } from '../types/dashboard'

interface PerformanceSectionProps {
  data: PerformanceData | null
}

export function PerformanceSection({ data }: PerformanceSectionProps) {
  if (!data) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded mb-6"></div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-red-200 dark:border-red-700 p-6 mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
          <span className="text-red-500 mr-3">⚡</span>
          パフォーマンス監視
        </h2>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          最終更新: {new Date(data.lastUpdated).toLocaleTimeString('ja-JP')}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 総合スコア */}
        <div className="bg-gradient-to-br from-red-50 to-rose-100 dark:from-red-900/20 dark:to-rose-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">総合スコア</h3>
          <div className="text-center">
            <div className="text-4xl font-bold text-red-600 dark:text-red-400 mb-2">
              {data.summary.overallScore}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">/ 100</div>
          </div>
          <div className="mt-4">
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-red-500 to-rose-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${data.summary.overallScore}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* ページ読み込み時間 */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">ページ読み込み時間</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">平均</span>
              <span className="text-2xl font-bold text-red-600 dark:text-red-400">
                {data.pageLoadTimes.average}ms
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">P95</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.pageLoadTimes.p95}ms
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">トレンド</span>
              <span className={`text-sm px-2 py-1 rounded-full ${
                data.pageLoadTimes.trend === 'improving' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' :
                data.pageLoadTimes.trend === 'degrading' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' :
                'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
              }`}>
                {data.pageLoadTimes.trend === 'improving' ? '改善中' :
                 data.pageLoadTimes.trend === 'degrading' ? '悪化中' : '安定'}
              </span>
            </div>
          </div>
        </div>

        {/* メモリ使用量 */}
        <div className="bg-gradient-to-br from-rose-50 to-pink-100 dark:from-rose-900/20 dark:to-pink-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">メモリ使用量</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">使用率</span>
              <span className="text-2xl font-bold text-rose-600 dark:text-rose-400">
                {data.memoryUsage.percentage}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">使用量</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.memoryUsage.current}GB / {data.memoryUsage.total}GB
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-rose-500 to-pink-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${data.memoryUsage.percentage}%` }}
              ></div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Heap</span>
                <span className="text-gray-900 dark:text-white">{data.memoryUsage.breakdown.heap}GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Stack</span>
                <span className="text-gray-900 dark:text-white">{data.memoryUsage.breakdown.stack}GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Cache</span>
                <span className="text-gray-900 dark:text-white">{data.memoryUsage.breakdown.cache}GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">Buffers</span>
                <span className="text-gray-900 dark:text-white">{data.memoryUsage.breakdown.buffers}GB</span>
              </div>
            </div>
          </div>
        </div>

        {/* CPU使用率 */}
        <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-xl p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">CPU使用率</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">現在</span>
              <span className="text-2xl font-bold text-red-600 dark:text-red-400">
                {data.cpuUsage.current}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">コア数</span>
              <span className="text-lg font-semibold text-gray-900 dark:text-white">
                {data.cpuUsage.cores}コア
              </span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-red-500 to-red-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${data.cpuUsage.current}%` }}
              ></div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">ピーク</span>
                <span className="text-gray-900 dark:text-white">{data.cpuUsage.peak}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">平均</span>
                <span className="text-gray-900 dark:text-white">{data.cpuUsage.average}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">温度</span>
                <span className="text-gray-900 dark:text-white">{data.cpuUsage.temperature}°C</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">周波数</span>
                <span className="text-gray-900 dark:text-white">{data.cpuUsage.frequency}MHz</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ボトルネックと推奨事項 */}
      {(data.summary.bottlenecks.length > 0 || data.summary.recommendations.length > 0) && (
        <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">検出されたボトルネック</h4>
              <div className="space-y-2">
                {data.summary.bottlenecks.map((bottleneck, index) => (
                  <div key={index} className="flex items-center space-x-2 text-sm">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span className="text-gray-700 dark:text-gray-300">{bottleneck}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">推奨事項</h4>
              <div className="space-y-2">
                {data.summary.recommendations.map((recommendation, index) => (
                  <div key={index} className="flex items-center space-x-2 text-sm">
                    <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                    <span className="text-gray-700 dark:text-gray-300">{recommendation}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
