'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Laugh } from 'lucide-react'

export default function FloatingAIButton() {
  const pathname = usePathname()
  
  // パスからSNSを判定
  const getCurrentSNS = () => {
    if (pathname.includes('/instagram')) return 'instagram'
    if (pathname.includes('/x')) return 'x'
    if (pathname.includes('/youtube')) return 'youtube'
    if (pathname.includes('/tiktok')) return 'tiktok'
    return 'instagram' // デフォルト
  }
  
  const currentSNS = getCurrentSNS()
  
  // AI-chatページの場合は表示しない
  if (pathname.includes('/ai-chat')) {
    return null
  }
  
  return (
    <Link
      href={`/tool/${currentSNS}/ai-chat`}
      className="fixed bottom-6 right-6 z-50 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white rounded-full p-4 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-110 group"
      title="AIアドバイザーに相談"
    >
      <div className="flex items-center justify-center">
        <Laugh className="w-6 h-6" />
      </div>
      
      {/* ツールチップ */}
      <div className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-slate-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
        AIアドバイザーに相談
        <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-800"></div>
      </div>
    </Link>
  )
}
