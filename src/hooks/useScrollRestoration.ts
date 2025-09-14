'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

export function useScrollRestoration() {
  const pathname = usePathname()

  useEffect(() => {
    // ページ遷移時にトップにスクロール
    // 少し遅延を入れてレンダリング完了後にスクロール
    const timer = setTimeout(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
    }, 100)

    return () => clearTimeout(timer)
  }, [pathname])

  // ページロード時にもスクロール位置をリセット
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
}
