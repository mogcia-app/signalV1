import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/requireAdmin'
import { adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 通知の型定義
interface Notification {
  id: string
  type: 'system' | 'alert' | 'update' | 'achievement' | 'reminder' | 'warning'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  title: string
  message: string
  category?: string
  icon?: string
  actionUrl?: string
  actionText?: string
  published: boolean
  publishStartDate?: string
  publishEndDate?: string
  createdAt: string
  updatedAt: string
  createdBy: string
}


// GET: 通知一覧取得
export async function GET(request: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('開発環境: 認証をスキップします')
    } else {
      await requireAdmin(request as any)
    }
    
    const { searchParams } = new URL(request.url)
    const published = searchParams.get('published')
    const type = searchParams.get('type')
    const priority = searchParams.get('priority')
    
    // Firestoreから通知を取得
    let query = adminDb.collection('notifications')
    
    // フィルタリング
    if (published !== null) {
      const isPublished = published === 'true'
      query = query.where('published', '==', isPublished)
    }
    
    if (type) {
      query = query.where('type', '==', type)
    }
    
    if (priority) {
      query = query.where('priority', '==', priority)
    }
    
    // 作成日時でソート（新しい順）
    query = query.orderBy('createdAt', 'desc')
    
    const snapshot = await query.get()
    const notifications: Notification[] = []
    
    snapshot.forEach(doc => {
      const data = doc.data()
      notifications.push({
        id: doc.id,
        type: data.type,
        priority: data.priority,
        title: data.title,
        message: data.message,
        category: data.category,
        icon: data.icon,
        actionUrl: data.actionUrl,
        actionText: data.actionText,
        published: data.published,
        publishStartDate: data.publishStartDate?.toDate?.()?.toISOString(),
        publishEndDate: data.publishEndDate?.toDate?.()?.toISOString(),
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
        createdBy: data.createdBy
      })
    })
    
    return NextResponse.json({
      success: true,
      data: notifications
    })
  } catch (error) {
    console.error('通知一覧取得エラー:', error)
    return NextResponse.json(
      { success: false, error: '通知一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// POST: 通知作成
export async function POST(request: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('開発環境: 認証をスキップします')
    } else {
      await requireAdmin(request as any)
    }
    
    const body = await request.json()
    const {
      type,
      priority,
      title,
      message,
      category,
      icon,
      actionUrl,
      actionText,
      published = false,
      publishStartDate,
      publishEndDate
    } = body
    
    // バリデーション
    if (!type || !priority || !title || !message) {
      return NextResponse.json(
        { success: false, error: '必須フィールドが不足しています' },
        { status: 400 }
      )
    }
    
    // Firestoreに通知を保存
    const notificationData = {
      type,
      priority,
      title,
      message,
      category,
      icon,
      actionUrl,
      actionText,
      published,
      publishStartDate: publishStartDate ? new Date(publishStartDate) : null,
      publishEndDate: publishEndDate ? new Date(publishEndDate) : null,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'admin'
    }
    
    const docRef = await adminDb.collection('notifications').add(notificationData)
    
    const newNotification: Notification = {
      id: docRef.id,
      type,
      priority,
      title,
      message,
      category,
      icon,
      actionUrl,
      actionText,
      published,
      publishStartDate,
      publishEndDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'admin'
    }
    
    return NextResponse.json({
      success: true,
      data: newNotification
    })
  } catch (error) {
    console.error('通知作成エラー:', error)
    return NextResponse.json(
      { success: false, error: '通知の作成に失敗しました' },
      { status: 500 }
    )
  }
}

// PUT: 通知更新
export async function PUT(request: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('開発環境: 認証をスキップします')
    } else {
      await requireAdmin(request as any)
    }
    
    const body = await request.json()
    const { id, ...updateData } = body
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: '通知IDが必要です' },
        { status: 400 }
      )
    }
    
    // Firestoreで通知を更新
    const updateDataWithTimestamp = {
      ...updateData,
      updatedAt: new Date()
    }
    
    // 日付フィールドを適切に変換
    if (updateData.publishStartDate) {
      updateDataWithTimestamp.publishStartDate = new Date(updateData.publishStartDate)
    }
    if (updateData.publishEndDate) {
      updateDataWithTimestamp.publishEndDate = new Date(updateData.publishEndDate)
    }
    
    await adminDb.collection('notifications').doc(id).update(updateDataWithTimestamp)
    
    // 更新された通知を取得
    const updatedDoc = await adminDb.collection('notifications').doc(id).get()
    if (!updatedDoc.exists) {
      return NextResponse.json(
        { success: false, error: '通知が見つかりません' },
        { status: 404 }
      )
    }
    
    const data = updatedDoc.data()!
    const updatedNotification: Notification = {
      id: updatedDoc.id,
      type: data.type,
      priority: data.priority,
      title: data.title,
      message: data.message,
      category: data.category,
      icon: data.icon,
      actionUrl: data.actionUrl,
      actionText: data.actionText,
      published: data.published,
      publishStartDate: data.publishStartDate?.toDate?.()?.toISOString(),
      publishEndDate: data.publishEndDate?.toDate?.()?.toISOString(),
      createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      createdBy: data.createdBy
    }
    
    return NextResponse.json({
      success: true,
      data: updatedNotification
    })
  } catch (error) {
    console.error('通知更新エラー:', error)
    return NextResponse.json(
      { success: false, error: '通知の更新に失敗しました' },
      { status: 500 }
    )
  }
}

// DELETE: 通知削除
export async function DELETE(request: NextRequest) {
  try {
    // 開発環境では認証をスキップ
    if (process.env.NODE_ENV === 'development') {
      console.log('開発環境: 認証をスキップします')
    } else {
      await requireAdmin(request as any)
    }
    
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: '通知IDが必要です' },
        { status: 400 }
      )
    }
    
    // Firestoreから通知を削除
    const docRef = adminDb.collection('notifications').doc(id)
    const doc = await docRef.get()
    
    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: '通知が見つかりません' },
        { status: 404 }
      )
    }
    
    await docRef.delete()
    
    return NextResponse.json({
      success: true,
      message: '通知が削除されました'
    })
  } catch (error) {
    console.error('通知削除エラー:', error)
    return NextResponse.json(
      { success: false, error: '通知の削除に失敗しました' },
      { status: 500 }
    )
  }
}
