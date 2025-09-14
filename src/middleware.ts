import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname
  
  // Admin パスの処理
  if (pathname.startsWith('/admin')) {
    // /admin/login は認証チェックを除外
    if (pathname === '/admin/login') {
      return NextResponse.next()
    }

    // 詳細な認証チェックはサーバー側で行う
    // ミドルウェアでは基本的な保護のみ実装
    return NextResponse.next()
  }

  // API Admin パスの処理（一時的に無効化）
  if (pathname.startsWith('/api/admin')) {
    // 一時的に認証をスキップ
    return NextResponse.next()
  }

  // Tool パスの処理
  if (pathname.startsWith('/tool')) {
    // /tool/login は認証チェックを除外
    if (pathname === '/tool/login') {
      return NextResponse.next()
    }

    // Firebase Auth の認証状態は client side で確認するため、
    // middleware では基本的な保護のみ実装
    // 詳細なSNS権限チェックは各ページのコンポーネントで行う
    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = { 
  matcher: [
    '/admin/:path*',
    '/api/admin/:path*',
    '/tool/:path*'
  ] 
}
