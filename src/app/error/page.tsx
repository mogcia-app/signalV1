'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

export default function ErrorPage() {
  const searchParams = useSearchParams()
  const error = searchParams.get('error') || '内部サーバーエラー'
  const requestId = searchParams.get('requestId') || '不明'
  const timestamp = searchParams.get('timestamp') || new Date().toISOString()

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-6xl font-bold text-red-600 mb-4">500</h1>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            内部サーバーエラー
          </h2>
          <p className="text-gray-600">
            申し訳ございません。サーバーでエラーが発生しました。
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">エラー詳細</h3>
              <p className="text-gray-700">{error}</p>
            </div>

            <div className="border-t pt-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-500">リクエストID:</span>
                  <p className="text-gray-700 font-mono">{requestId}</p>
                </div>
                <div>
                  <span className="font-medium text-gray-500">発生時刻:</span>
                  <p className="text-gray-700">{new Date(timestamp).toLocaleString('ja-JP')}</p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h4 className="font-medium text-gray-900 mb-2">対処方法</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• ページを再読み込みしてください</li>
                <li>• しばらく時間をおいてから再度お試しください</li>
                <li>• 問題が解決しない場合は管理者にお問い合わせください</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex justify-center space-x-4">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            再読み込み
          </button>
          <Link
            href="/"
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            ホームに戻る
          </Link>
        </div>

        <div className="text-center text-sm text-gray-500">
          <p>エラーが継続する場合は、リクエストID: {requestId} をお知らせください。</p>
        </div>
      </div>
    </div>
  )
}
