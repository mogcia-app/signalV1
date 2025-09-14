import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

interface Template {
  id?: string
  start: string[]
  end: string[]
  tags: string[]
  createdAt?: Date
  updatedAt?: Date
}

export async function GET(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    // ユーザーのテンプレートを取得
    const templateDoc = await adminDb
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc('instagram')
      .get()

    if (templateDoc.exists) {
      const templateData = templateDoc.data() as Template
      return NextResponse.json({ 
        success: true, 
        data: templateData 
      })
    } else {
      // デフォルトテンプレートを返す
      const defaultTemplate: Template = {
        start: ['こんにちは、Signal.です✨', '今日も素敵な一日を✨'],
        end: ['ーーーーー Signal. 渋谷駅から徒歩5分', 'お気軽にお立ち寄りください'],
        tags: ['#Signal', '#手作りスイーツ', '#渋谷']
      }
      return NextResponse.json({ 
        success: true, 
        data: defaultTemplate 
      })
    }

  } catch (error) {
    console.error('テンプレート取得エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    const body = await req.json()
    const { start, end, tags } = body

    if (!start || !end || !tags) {
      return NextResponse.json(
        { error: '必須フィールドが不足しています' },
        { status: 400 }
      )
    }

    const templateData: Template = {
      start: Array.isArray(start) ? start : [],
      end: Array.isArray(end) ? end : [],
      tags: Array.isArray(tags) ? tags : [],
      createdAt: new Date(),
      updatedAt: new Date()
    }

    // テンプレートを保存
    await adminDb
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc('instagram')
      .set(templateData)

    return NextResponse.json({ 
      success: true, 
      message: 'テンプレートが保存されました' 
    })

  } catch (error) {
    console.error('テンプレート保存エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}

export async function PUT(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    const body = await req.json()
    const { start, end, tags } = body

    if (!start || !end || !tags) {
      return NextResponse.json(
        { error: '必須フィールドが不足しています' },
        { status: 400 }
      )
    }

    const updateData = {
      start: Array.isArray(start) ? start : [],
      end: Array.isArray(end) ? end : [],
      tags: Array.isArray(tags) ? tags : [],
      updatedAt: new Date()
    }

    // テンプレートを更新
    await adminDb
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc('instagram')
      .update(updateData)

    return NextResponse.json({ 
      success: true, 
      message: 'テンプレートが更新されました' 
    })

  } catch (error) {
    console.error('テンプレート更新エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const authHeader = req.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    // テンプレートを削除
    await adminDb
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc('instagram')
      .delete()

    return NextResponse.json({ 
      success: true, 
      message: 'テンプレートが削除されました' 
    })

  } catch (error) {
    console.error('テンプレート削除エラー:', error)
    return NextResponse.json(
      { error: 'サーバーエラーが発生しました' },
      { status: 500 }
    )
  }
}
