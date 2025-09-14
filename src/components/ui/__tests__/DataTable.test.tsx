/**
 * DataTableコンポーネントのユニットテスト
 */

import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import '@testing-library/jest-dom'
import { DataTable, Column } from '../DataTable'

// テスト用のデータ型
interface TestData {
  id: string
  name: string
  email: string
  status: 'active' | 'inactive'
}

// テスト用のデータ
const mockData: TestData[] = [
  { id: '1', name: 'John Doe', email: 'john@example.com', status: 'active' },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com', status: 'inactive' },
  { id: '3', name: 'Bob Johnson', email: 'bob@example.com', status: 'active' }
]

// テスト用のカラム定義
const mockColumns: Column<TestData>[] = [
  { key: 'name', label: '名前', sortable: true },
  { key: 'email', label: 'メールアドレス', sortable: true },
  { 
    key: 'status', 
    label: 'ステータス', 
    sortable: true,
    render: (value) => (
      <span className={value === 'active' ? 'text-green-600' : 'text-red-600'}>
        {value === 'active' ? 'アクティブ' : '非アクティブ'}
      </span>
    )
  }
]

describe('DataTable', () => {
  describe('正常系', () => {
    it('データが正しく表示される', () => {
      render(
        <DataTable
          data={mockData}
          columns={mockColumns}
        />
      )

      expect(screen.getByText('John Doe')).toBeInTheDocument()
      expect(screen.getByText('jane@example.com')).toBeInTheDocument()
      expect(screen.getByText('アクティブ')).toBeInTheDocument()
    })

    it('カスタムレンダリングが正しく動作する', () => {
      render(
        <DataTable
          data={mockData}
          columns={mockColumns}
        />
      )

      const activeElements = screen.getAllByText('アクティブ')
      const inactiveElements = screen.getAllByText('非アクティブ')
      
      expect(activeElements).toHaveLength(2)
      expect(inactiveElements).toHaveLength(1)
    })

    it('空のデータの場合に空メッセージが表示される', () => {
      render(
        <DataTable
          data={[]}
          columns={mockColumns}
          emptyMessage="データがありません"
        />
      )

      expect(screen.getByText('データがありません')).toBeInTheDocument()
    })

    it('ローディング状態が正しく表示される', () => {
      render(
        <DataTable
          data={[]}
          columns={mockColumns}
          loading={true}
        />
      )

      // ローディング行が表示されることを確認
      const loadingRows = document.querySelectorAll('.animate-pulse')
      expect(loadingRows.length).toBeGreaterThan(0)
    })

    it('エラー状態が正しく表示される', () => {
      render(
        <DataTable
          data={[]}
          columns={mockColumns}
          error="エラーが発生しました"
        />
      )

      expect(screen.getByText('エラーが発生しました')).toBeInTheDocument()
    })
  })

  describe('インタラクション', () => {
    it('行クリックが正しく動作する', () => {
      const onRowClick = jest.fn()
      
      render(
        <DataTable
          data={mockData}
          columns={mockColumns}
          onRowClick={onRowClick}
        />
      )

      fireEvent.click(screen.getByText('John Doe'))
      expect(onRowClick).toHaveBeenCalledWith(mockData[0])
    })

    it('ソート機能が正しく動作する', () => {
      const onSort = jest.fn()
      
      render(
        <DataTable
          data={mockData}
          columns={mockColumns}
          onSort={onSort}
        />
      )

      // ソート可能なヘッダーをクリック
      fireEvent.click(screen.getByText('名前'))
      expect(onSort).toHaveBeenCalledWith('name', 'asc')
    })

    it('ソート方向が正しく切り替わる', () => {
      const onSort = jest.fn()
      
      render(
        <DataTable
          data={mockData}
          columns={mockColumns}
          onSort={onSort}
          sortKey="name"
          sortDirection="asc"
        />
      )

      // 同じヘッダーを再度クリック
      fireEvent.click(screen.getByText('名前'))
      expect(onSort).toHaveBeenCalledWith('name', 'desc')
    })
  })

  describe('アクセシビリティ', () => {
    it('テーブルヘッダーが正しくマークアップされる', () => {
      render(
        <DataTable
          data={mockData}
          columns={mockColumns}
        />
      )

      const table = screen.getByRole('table')
      expect(table).toBeInTheDocument()

      const columnHeaders = screen.getAllByRole('columnheader')
      expect(columnHeaders).toHaveLength(3)
    })

    it('ソート可能なヘッダーにカーソルが表示される', () => {
      render(
        <DataTable
          data={mockData}
          columns={mockColumns}
        />
      )

      const sortableHeaders = document.querySelectorAll('.cursor-pointer')
      expect(sortableHeaders.length).toBeGreaterThan(0)
    })
  })

  describe('パフォーマンス', () => {
    it('大量のデータでも正しく表示される', () => {
      const largeData = Array.from({ length: 1000 }, (_, i) => ({
        id: i.toString(),
        name: `User ${i}`,
        email: `user${i}@example.com`,
        status: i % 2 === 0 ? 'active' : 'inactive'
      }))

      render(
        <DataTable
          data={largeData}
          columns={mockColumns}
        />
      )

      expect(screen.getByText('User 0')).toBeInTheDocument()
      expect(screen.getByText('User 999')).toBeInTheDocument()
    })
  })
})
