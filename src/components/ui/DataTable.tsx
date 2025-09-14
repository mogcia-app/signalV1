'use client'

import React, { memo, useMemo, useCallback } from 'react'

export interface Column<T> {
  key: string
  label: string
  render?: (value: any, row: T) => React.ReactNode
  sortable?: boolean
  width?: string
  className?: string
}

export interface DataTableProps<T> {
  data: T[]
  columns: Column<T>[]
  loading?: boolean
  error?: string
  onRowClick?: (row: T) => void
  onSort?: (key: string, direction: 'asc' | 'desc') => void
  sortKey?: string
  sortDirection?: 'asc' | 'desc'
  emptyMessage?: string
  className?: string
}

function DataTableComponent<T extends Record<string, any>>({
  data,
  columns,
  loading = false,
  error,
  onRowClick,
  onSort,
  sortKey,
  sortDirection = 'asc',
  emptyMessage = 'データがありません',
  className = ''
}: DataTableProps<T>) {
  
  // ソート機能のメモ化
  const handleSort = useCallback((key: string) => {
    if (!onSort) return
    
    const newDirection = sortKey === key && sortDirection === 'asc' ? 'desc' : 'asc'
    onSort(key, newDirection)
  }, [onSort, sortKey, sortDirection])

  // ソートアイコンのメモ化
  const getSortIcon = useCallback((key: string) => {
    if (sortKey !== key) return null
    
    return (
      <span className="ml-1">
        {sortDirection === 'asc' ? '↑' : '↓'}
      </span>
    )
  }, [sortKey, sortDirection])

  // 行クリックハンドラーのメモ化
  const handleRowClick = useCallback((row: T) => {
    if (onRowClick) {
      onRowClick(row)
    }
  }, [onRowClick])

  // ローディング状態のメモ化
  const loadingRows = useMemo(() => {
    return Array.from({ length: 5 }, (_, index) => (
      <tr key={`loading-${index}`} className="animate-pulse">
        {columns.map((column) => (
          <td key={column.key} className="px-6 py-4">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </td>
        ))}
      </tr>
    ))
  }, [columns])

  // 空状態のメモ化
  const emptyState = useMemo(() => (
    <tr>
      <td colSpan={columns.length} className="px-6 py-12 text-center text-gray-500 dark:text-gray-400">
        {emptyMessage}
      </td>
    </tr>
  ), [columns.length, emptyMessage])

  // エラー状態のメモ化
  const errorState = useMemo(() => (
    <tr>
      <td colSpan={columns.length} className="px-6 py-12 text-center">
        <div className="text-red-600 dark:text-red-400">
          <svg className="w-8 h-8 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
          <p>{error}</p>
        </div>
      </td>
    </tr>
  ), [columns.length, error])

  if (loading) {
    return (
      <div className={`overflow-x-auto ${className}`}>
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${column.className || ''}`}
                  style={{ width: column.width }}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {loadingRows}
          </tbody>
        </table>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`overflow-x-auto ${className}`}>
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${column.className || ''}`}
                  style={{ width: column.width }}
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
            {errorState}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className={`overflow-x-auto ${className}`}>
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className={`px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider ${
                  column.sortable ? 'cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700' : ''
                } ${column.className || ''}`}
                style={{ width: column.width }}
                onClick={() => column.sortable && handleSort(column.key)}
              >
                <div className="flex items-center">
                  {column.label}
                  {column.sortable && getSortIcon(column.key)}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
          {data.length === 0 ? (
            emptyState
          ) : (
            data.map((row, index) => (
              <tr
                key={row.id || index}
                className={`hover:bg-gray-50 dark:hover:bg-gray-800 ${
                  onRowClick ? 'cursor-pointer' : ''
                }`}
                onClick={() => handleRowClick(row)}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100 ${column.className || ''}`}
                  >
                    {column.render 
                      ? column.render(row[column.key], row)
                      : row[column.key]
                    }
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}

// メモ化されたコンポーネントとしてエクスポート
export const DataTable = memo(DataTableComponent) as <T extends Record<string, any>>(
  props: DataTableProps<T>
) => React.ReactElement
