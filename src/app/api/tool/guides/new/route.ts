import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  return NextResponse.json(
    { 
      error: 'Endpoint not found',
      message: 'ガイドの新規作成は管理者側で行ってください',
      redirect: '/admin/guides'
    },
    { status: 404 }
  )
}

export async function POST(req: NextRequest) {
  return NextResponse.json(
    { 
      error: 'Endpoint not found',
      message: 'ガイドの新規作成は管理者側で行ってください',
      redirect: '/admin/guides'
    },
    { status: 404 }
  )
}
