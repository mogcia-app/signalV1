'use client'

import React, { memo, useCallback, useMemo } from 'react'

export interface FilterOption {
  value: string
  label: string
  count?: number
}

export interface FilterConfig {
  key: string
  label: string
  type: 'select' | 'search' | 'date' | 'multiselect'
  options?: FilterOption[]
  placeholder?: string
  className?: string
}

export interface FilterBarProps {
  filters: Record<string, any>
  onFilterChange: (key: string, value: any) => void
  onClearFilters: () => void
  configs: FilterConfig[]
  loading?: boolean
  className?: string
}

function FilterBarComponent({
  filters,
  onFilterChange,
  onClearFilters,
  configs,
  loading = false,
  className = ''
}: FilterBarProps) {
  
  // フィルター変更ハンドラーのメモ化
  const handleFilterChange = useCallback((key: string, value: any) => {
    onFilterChange(key, value)
  }, [onFilterChange])

  // クリアボタンの有効状態をメモ化
  const hasActiveFilters = useMemo(() => {
    return Object.values(filters).some(value => 
      value !== '' && value !== 'all' && 
      (Array.isArray(value) ? value.length > 0 : true)
    )
  }, [filters])

  // 検索フィールドのレンダリング
  const renderSearchField = useCallback((config: FilterConfig) => (
    <div key={config.key} className={`relative ${config.className || ''}`}>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {config.label}
      </label>
      <div className="relative">
        <input
          type="text"
          value={filters[config.key] || ''}
          onChange={(e) => handleFilterChange(config.key, e.target.value)}
          placeholder={config.placeholder || `検索...`}
          disabled={loading}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>
    </div>
  ), [filters, handleFilterChange, loading])

  // セレクトフィールドのレンダリング
  const renderSelectField = useCallback((config: FilterConfig) => (
    <div key={config.key} className={`${config.className || ''}`}>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {config.label}
      </label>
      <select
        value={filters[config.key] || 'all'}
        onChange={(e) => handleFilterChange(config.key, e.target.value)}
        disabled={loading}
        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <option value="all">すべて</option>
        {config.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label} {option.count !== undefined && `(${option.count})`}
          </option>
        ))}
      </select>
    </div>
  ), [filters, handleFilterChange, loading])

  // マルチセレクトフィールドのレンダリング
  const renderMultiSelectField = useCallback((config: FilterConfig) => (
    <div key={config.key} className={`${config.className || ''}`}>
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
        {config.label}
      </label>
      <div className="space-y-2 max-h-32 overflow-y-auto">
        {config.options?.map((option) => (
          <label key={option.value} className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={(filters[config.key] || []).includes(option.value)}
              onChange={(e) => {
                const currentValues = filters[config.key] || []
                const newValues = e.target.checked
                  ? [...currentValues, option.value]
                  : currentValues.filter((v: string) => v !== option.value)
                handleFilterChange(config.key, newValues)
              }}
              disabled={loading}
              className="w-4 h-4 text-red-600 bg-gray-100 border-gray-300 rounded focus:ring-red-500 dark:focus:ring-red-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              {option.label} {option.count !== undefined && `(${option.count})`}
            </span>
          </label>
        ))}
      </div>
    </div>
  ), [filters, handleFilterChange, loading])

  // フィルターフィールドのレンダリング
  const renderFilterField = useCallback((config: FilterConfig) => {
    switch (config.type) {
      case 'search':
        return renderSearchField(config)
      case 'select':
        return renderSelectField(config)
      case 'multiselect':
        return renderMultiSelectField(config)
      default:
        return null
    }
  }, [renderSearchField, renderSelectField, renderMultiSelectField])

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4 ${className}`}>
      <div className="flex flex-wrap items-end gap-4">
        {configs.map(renderFilterField)}
        
        {/* クリアボタン */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onClearFilters}
            disabled={!hasActiveFilters || loading}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            クリア
          </button>
          
          {loading && (
            <div className="flex items-center text-sm text-gray-500 dark:text-gray-400">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600 mr-2"></div>
              読み込み中...
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// メモ化されたコンポーネントとしてエクスポート
export const FilterBar = memo(FilterBarComponent)
