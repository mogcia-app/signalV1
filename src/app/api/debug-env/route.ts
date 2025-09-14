import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    console.log('=== 環境変数デバッグ ===')
    console.log('FIREBASE_PROJECT_ID:', process.env.FIREBASE_PROJECT_ID)
    console.log('FIREBASE_CLIENT_EMAIL:', process.env.FIREBASE_CLIENT_EMAIL)
    console.log('FIREBASE_PRIVATE_KEY exists:', !!process.env.FIREBASE_PRIVATE_KEY)
    console.log('FIREBASE_PRIVATE_KEY length:', process.env.FIREBASE_PRIVATE_KEY?.length)
    
    // クライアント側の環境変数も確認
    console.log('NEXT_PUBLIC_FIREBASE_API_KEY exists:', !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY)
    console.log('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN exists:', !!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN)
    console.log('NEXT_PUBLIC_FIREBASE_PROJECT_ID exists:', !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID)
    console.log('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET exists:', !!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET)
    console.log('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID exists:', !!process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID)
    console.log('NEXT_PUBLIC_FIREBASE_APP_ID exists:', !!process.env.NEXT_PUBLIC_FIREBASE_APP_ID)
    
    // サーバー側のStorage Bucket設定も確認
    console.log('FIREBASE_STORAGE_BUCKET exists:', !!process.env.FIREBASE_STORAGE_BUCKET)
    console.log('FIREBASE_STORAGE_BUCKET value:', process.env.FIREBASE_STORAGE_BUCKET)
    
    return NextResponse.json({
      success: true,
      data: {
        // サーバー側環境変数
        FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
        FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
        FIREBASE_PRIVATE_KEY_EXISTS: !!process.env.FIREBASE_PRIVATE_KEY,
        FIREBASE_PRIVATE_KEY_LENGTH: process.env.FIREBASE_PRIVATE_KEY?.length,
        FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
        NODE_ENV: process.env.NODE_ENV,
        
        // クライアント側環境変数
        NEXT_PUBLIC_FIREBASE_API_KEY_EXISTS: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN_EXISTS: !!process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        NEXT_PUBLIC_FIREBASE_PROJECT_ID_EXISTS: !!process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET_EXISTS: !!process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID_EXISTS: !!process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        NEXT_PUBLIC_FIREBASE_APP_ID_EXISTS: !!process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        
        // 実際の値（セキュリティ上、一部のみ表示）
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      }
    })
  } catch (error) {
    console.error('環境変数デバッグエラー:', error)
    return NextResponse.json({
      success: false,
      error: '環境変数の確認に失敗しました'
    }, { status: 500 })
  }
}
