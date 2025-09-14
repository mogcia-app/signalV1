'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SmilePlus } from 'lucide-react'

export default function AIChatFloatingButton() {
  const [isHovered, setIsHovered] = useState(false)
  const router = useRouter()

  const handleClick = () => {
    router.push('/admin/ai-chat')
  }

  return (
    <div className="fixed bottom-6 right-6 z-[9999]">
      <button
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group relative bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white rounded-full p-5 shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-110 w-16 h-16 flex items-center justify-center"
        aria-label="AIチャットを開く"
      >
        {/* AIチャットアイコン */}
        <SmilePlus className="w-7 h-7" />

        {/* ツールチップ */}
        {isHovered && (
          <div className="absolute bottom-full right-0 mb-2 px-3 py-2 bg-gray-900 text-white text-sm rounded-lg shadow-lg whitespace-nowrap">
            AIチャット
            <div className="absolute top-full right-4 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
          </div>
        )}

        {/* パルスアニメーション */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-red-500 to-rose-600 animate-ping opacity-20"></div>
      </button>
    </div>
  )
}
