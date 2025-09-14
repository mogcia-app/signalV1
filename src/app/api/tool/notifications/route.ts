import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 通知データ取得API
export async function GET(req: NextRequest) {
  try {
    // 認証スキップ機能は無効化（本番環境と同様に認証を必須とする）

    // 本番環境での認証処理
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    
    // Firestoreから通知を取得
    const notificationsRef = adminDb
      .collection('notifications')
      .where('userId', '==', decodedToken.uid)
      .orderBy('createdAt', 'desc')
      .limit(50)

    const snapshot = await notificationsRef.get()
    const notifications = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate?.()?.toISOString() || new Date().toISOString()
    }))

    return NextResponse.json({
      success: true,
      data: notifications
    })

  } catch (error) {
    console.error('通知取得エラー:', error)
    
    // エラー時はダミーデータを返す（開発時）
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({
        success: true,
        data: []
      })
    }
    
    return NextResponse.json({ 
      error: 'Failed to fetch notifications',
      success: false 
    }, { status: 500 })
  }
}

// 通知の既読化API
export async function POST(req: NextRequest) {
  try {
    const { notificationId, markAsRead } = await req.json()

    // 認証スキップ機能は無効化（本番環境と同様に認証を必須とする）

    // 本番環境での認証処理
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'missing_token' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)

    if (!notificationId || !markAsRead) {
      return NextResponse.json({ error: 'Invalid parameters' }, { status: 400 })
    }

    // Firestoreで通知を既読にする
    const notificationRef = adminDb.collection('notifications').doc(notificationId)
    const notificationDoc = await notificationRef.get()

    if (!notificationDoc.exists) {
      return NextResponse.json({ error: 'Notification not found' }, { status: 404 })
    }

    const notificationData = notificationDoc.data()
    if (notificationData?.userId !== decodedToken.uid) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 })
    }

    // 既読状態を更新
    await notificationRef.update({
      read: true,
      readAt: new Date()
    })

    return NextResponse.json({
      success: true,
      message: 'Notification marked as read'
    })

  } catch (error) {
    console.error('通知既読化エラー:', error)
    
    // 開発時はエラーでも成功を返す
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({
        success: true,
        message: 'Notification marked as read (dev mode fallback)'
      })
    }
    
    return NextResponse.json({ 
      error: 'Failed to mark notification as read',
      success: false 
    }, { status: 500 })
  }
}