/**
 * バンドル分析と最適化
 * バンドルサイズの監視と最適化提案
 */

export interface BundleAnalysis {
  totalSize: number
  gzippedSize: number
  chunks: ChunkAnalysis[]
  duplicates: DuplicateAnalysis[]
  recommendations: OptimizationRecommendation[]
}

export interface ChunkAnalysis {
  name: string
  size: number
  gzippedSize: number
  modules: ModuleAnalysis[]
  isOptimizable: boolean
}

export interface ModuleAnalysis {
  name: string
  size: number
  gzippedSize: number
  isDuplicate: boolean
  isUnused: boolean
  isLarge: boolean
}

export interface DuplicateAnalysis {
  moduleName: string
  count: number
  totalSize: number
  locations: string[]
}

export interface OptimizationRecommendation {
  type: 'duplicate' | 'unused' | 'large' | 'lazy' | 'split'
  priority: 'high' | 'medium' | 'low'
  description: string
  impact: string
  action: string
}

/**
 * バンドル分析を実行
 */
export function analyzeBundle(bundleData: any): BundleAnalysis {
  const chunks: ChunkAnalysis[] = []
  const duplicates: DuplicateAnalysis[] = []
  const recommendations: OptimizationRecommendation[] = []

  // チャンク分析
  for (const chunk of bundleData.chunks || []) {
    const chunkAnalysis: ChunkAnalysis = {
      name: chunk.name,
      size: chunk.size,
      gzippedSize: chunk.gzippedSize,
      modules: [],
      isOptimizable: false
    }

    // モジュール分析
    for (const module of chunk.modules || []) {
      const moduleAnalysis: ModuleAnalysis = {
        name: module.name,
        size: module.size,
        gzippedSize: module.gzippedSize,
        isDuplicate: module.duplicate || false,
        isUnused: module.unused || false,
        isLarge: module.size > 100000 // 100KB以上
      }

      chunkAnalysis.modules.push(moduleAnalysis)

      // 最適化可能かチェック
      if (moduleAnalysis.isDuplicate || moduleAnalysis.isUnused || moduleAnalysis.isLarge) {
        chunkAnalysis.isOptimizable = true
      }
    }

    chunks.push(chunkAnalysis)
  }

  // 重複分析
  const duplicateMap = new Map<string, { count: number; totalSize: number; locations: string[] }>()
  
  for (const chunk of chunks) {
    for (const module of chunk.modules) {
      if (module.isDuplicate) {
        const existing = duplicateMap.get(module.name) || { count: 0, totalSize: 0, locations: [] }
        existing.count++
        existing.totalSize += module.size
        existing.locations.push(chunk.name)
        duplicateMap.set(module.name, existing)
      }
    }
  }

  for (const [moduleName, data] of duplicateMap) {
    duplicates.push({
      moduleName,
      count: data.count,
      totalSize: data.totalSize,
      locations: data.locations
    })
  }

  // 最適化提案の生成
  generateRecommendations(chunks, duplicates, recommendations)

  return {
    totalSize: chunks.reduce((sum, chunk) => sum + chunk.size, 0),
    gzippedSize: chunks.reduce((sum, chunk) => sum + chunk.gzippedSize, 0),
    chunks,
    duplicates,
    recommendations
  }
}

/**
 * 最適化提案を生成
 */
function generateRecommendations(
  chunks: ChunkAnalysis[],
  duplicates: DuplicateAnalysis[],
  recommendations: OptimizationRecommendation[]
): void {
  // 重複モジュールの提案
  for (const duplicate of duplicates) {
    if (duplicate.count > 1) {
      recommendations.push({
        type: 'duplicate',
        priority: 'high',
        description: `${duplicate.moduleName}が${duplicate.count}回重複しています`,
        impact: `${Math.round(duplicate.totalSize / 1024)}KBの節約が可能`,
        action: 'webpackのoptimization.splitChunksで重複を排除してください'
      })
    }
  }

  // 未使用モジュールの提案
  const unusedModules = chunks.flatMap(chunk => 
    chunk.modules.filter(module => module.isUnused)
  )

  if (unusedModules.length > 0) {
    const totalUnusedSize = unusedModules.reduce((sum, module) => sum + module.size, 0)
    recommendations.push({
      type: 'unused',
      priority: 'medium',
      description: `${unusedModules.length}個の未使用モジュールが見つかりました`,
      impact: `${Math.round(totalUnusedSize / 1024)}KBの節約が可能`,
      action: 'Tree shakingを有効化し、未使用コードを削除してください'
    })
  }

  // 大きなモジュールの提案
  const largeModules = chunks.flatMap(chunk => 
    chunk.modules.filter(module => module.isLarge)
  )

  for (const module of largeModules) {
    recommendations.push({
      type: 'large',
      priority: 'medium',
      description: `${module.name}が${Math.round(module.size / 1024)}KBと大きすぎます`,
      impact: '初期読み込み時間の短縮',
      action: '動的インポートで遅延読み込みを実装してください'
    })
  }

  // チャンク分割の提案
  const largeChunks = chunks.filter(chunk => chunk.size > 500000) // 500KB以上

  for (const chunk of largeChunks) {
    recommendations.push({
      type: 'split',
      priority: 'high',
      description: `${chunk.name}が${Math.round(chunk.size / 1024)}KBと大きすぎます`,
      impact: '初期読み込み時間の大幅短縮',
      action: 'チャンクを分割してコード分割を実装してください'
    })
  }
}

/**
 * バンドル最適化の設定を生成
 */
export function generateOptimizationConfig(): any {
  return {
    optimization: {
      splitChunks: {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
            priority: 10
          },
          common: {
            name: 'common',
            minChunks: 2,
            chunks: 'all',
            priority: 5,
            reuseExistingChunk: true
          },
          admin: {
            test: /[\\/]src[\\/]app[\\/]admin[\\/]/,
            name: 'admin',
            chunks: 'all',
            priority: 8
          },
          components: {
            test: /[\\/]src[\\/]components[\\/]/,
            name: 'components',
            chunks: 'all',
            priority: 7
          }
        }
      },
      usedExports: true,
      sideEffects: false
    },
    resolve: {
      alias: {
        '@': require('path').resolve(__dirname, 'src'),
        'components': require('path').resolve(__dirname, 'src/components'),
        'lib': require('path').resolve(__dirname, 'src/lib')
      }
    }
  }
}

/**
 * 動的インポートのヘルパー
 */
export function createLazyComponent<T extends React.ComponentType<any>>(
  importFunc: () => Promise<{ default: T }>,
  fallback?: React.ComponentType
) {
  return React.lazy(importFunc)
}

/**
 * バンドルサイズの監視
 */
export function monitorBundleSize(): void {
  if (typeof window !== 'undefined') {
    // ブラウザでのバンドルサイズ監視
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.entryType === 'resource') {
          const resource = entry as PerformanceResourceTiming
          if (resource.name.includes('.js') || resource.name.includes('.css')) {
            console.log(`Bundle loaded: ${resource.name} (${Math.round(resource.transferSize / 1024)}KB)`)
          }
        }
      }
    })
    
    observer.observe({ entryTypes: ['resource'] })
  }
}
