'use client'

import { useEffect } from 'react'

interface DynamicTitleProps {
  title: string
  isLoading?: boolean
}

export default function DynamicTitle({ title, isLoading = false }: DynamicTitleProps) {
  useEffect(() => {
    const originalTitle = document.title
    
    if (isLoading) {
      // ローディング中のタイトルを設定
      document.title = `🔄 ${title} - Signal`
      
      // アニメーション効果でタイトルを動的に変更
      const interval = setInterval(() => {
        const dots = document.title.match(/\./g)?.length || 0
        const newDots = '.'.repeat((dots % 3) + 1)
        document.title = `🔄 ${title}${newDots} - Signal`
      }, 500)
      
      return () => {
        clearInterval(interval)
        document.title = originalTitle
      }
    } else {
      // 通常のタイトルを設定
      document.title = `${title} - Signal`
    }
  }, [title, isLoading])

  return null
}
