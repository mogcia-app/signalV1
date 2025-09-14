import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import * as FirebaseFirestore from 'firebase-admin/firestore'

// 開発環境用のメモリストレージ
let guidesStorage: Guide[] = []

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// ブログコンテンツの型定義
interface BlogContent {
  type: 'text' | 'heading' | 'image' | 'subheading'
  content: string
  id: string
  imageUrl?: string
  imageAlt?: string
}

// ガイドの型定義
interface Guide {
  id: string
  title: string
  category: string
  description: string
  content: BlogContent[] // ブログ形式のコンテンツ
  thumbnail?: string
  href: string
  features: string[]
  published: boolean
  publishStartDate?: string
  publishEndDate?: string
  createdAt: string
  updatedAt: string
  createdBy: string
}

// GET: ガイド一覧取得
export async function GET(request: NextRequest) {
  try {
    // 管理者認証チェック
    const authHeader = request.headers.get('Authorization')
    if (authHeader) {
      const idToken = authHeader.replace('Bearer ', '')
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (decodedToken.role !== 'admin') {
          return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
        }
      } catch (error) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
      }
    }
    
    const { searchParams } = new URL(request.url)
    const published = searchParams.get('published')
    const category = searchParams.get('category')
    
    if (process.env.NODE_ENV === 'development' && !process.env.FIREBASE_PROJECT_ID) {
      // 開発環境でFirebase設定がない場合はメモリストレージを使用
      console.log('開発環境: メモリストレージから取得')
      
      let filteredGuides = [...guidesStorage]
      
      // フィルタリング
      if (published !== null) {
        const isPublished = published === 'true'
        filteredGuides = filteredGuides.filter(guide => guide.published === isPublished)
      }
      
      if (category) {
        filteredGuides = filteredGuides.filter(guide => guide.category === category)
      }
      
      // 作成日時でソート（新しい順）
      filteredGuides.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      
      return NextResponse.json({
        success: true,
        data: filteredGuides
      })
    } else {
      // Firestoreからガイドを取得
      let query: FirebaseFirestore.Query = adminDb.collection('guides')
      
      // フィルタリング
      if (published !== null) {
        const isPublished = published === 'true'
        query = query.where('published', '==', isPublished)
      }
      
      if (category) {
        query = query.where('category', '==', category)
      }
      
      // 作成日時でソート（新しい順）
      query = query.orderBy('createdAt', 'desc')
      
      const snapshot = await query.get()
      const guides: Guide[] = []
      
      snapshot.forEach(doc => {
        const data = doc.data()
        guides.push({
          id: doc.id,
          title: data.title,
          category: data.category,
          description: data.description,
          content: data.content || [], // ブログ形式のコンテンツ
          thumbnail: data.thumbnail,
          href: data.href,
          features: data.features || [],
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
        data: guides
      })
    }
  } catch (error) {
    console.error('ガイド一覧取得エラー:', error)
    return NextResponse.json(
      { success: false, error: 'ガイド一覧の取得に失敗しました' },
      { status: 500 }
    )
  }
}

// POST: ガイド作成
export async function POST(request: NextRequest) {
  try {
    console.log('=== ガイド作成API開始 ===')
    
    // 管理者認証チェック
    const authHeader = request.headers.get('Authorization')
    if (authHeader) {
      const idToken = authHeader.replace('Bearer ', '')
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (decodedToken.role !== 'admin') {
          return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
        }
      } catch (error) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
      }
    }
    
    const body = await request.json()
    console.log('リクエストボディ:', body)
    
    const {
      title,
      category,
      description,
      content,
      thumbnail,
      href,
      features = [],
      published = false,
      publishStartDate,
      publishEndDate
    } = body
    
    // バリデーション
    if (!title || !category || !description) {
      console.log('バリデーションエラー: 必須フィールドが不足')
      return NextResponse.json(
        { success: false, error: 'タイトル、カテゴリ、説明は必須です' },
        { status: 400 }
      )
    }
    
    const newGuide: Guide = {
      id: Date.now().toString(), // 開発環境用のID
      title,
      category,
      description,
      content: content || [],
      thumbnail,
      href,
      features,
      published,
      publishStartDate,
      publishEndDate,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'admin'
    }
    
    // Firestoreを使用
    const guideData = {
      title,
      category,
      description,
      content: content || [],
      thumbnail: thumbnail || '',
      href,
      features,
      published,
      publishStartDate: publishStartDate ? new Date(publishStartDate) : null,
      publishEndDate: publishEndDate ? new Date(publishEndDate) : null,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'admin'
    }
    
    console.log('Firestoreに保存するデータ:', guideData)
    
    try {
      const docRef = await adminDb.collection('guides').add(guideData)
      console.log('Firestore保存成功, ID:', docRef.id)
      newGuide.id = docRef.id
    } catch (firestoreError) {
      console.error('[Guide Create Error] Firestore保存エラー:', firestoreError)
      console.error('[Guide Create Error] エラーの詳細:', firestoreError instanceof Error ? firestoreError.message : firestoreError)
      console.error('[Guide Create Error] エラースタック:', firestoreError instanceof Error ? firestoreError.stack : 'No stack trace')
      throw firestoreError
    }
    
    console.log('ガイド作成成功:', newGuide)
    return NextResponse.json({
      success: true,
      data: newGuide
    })
  } catch (error) {
    console.error('[Guide Create Error] ガイド作成エラー:', error)
    console.error('[Guide Create Error] エラーの詳細:', error instanceof Error ? error.message : error)
    console.error('[Guide Create Error] エラースタック:', error instanceof Error ? error.stack : 'No stack trace')
    
    const errorMessage = error instanceof Error ? error.message : String(error)
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    )
  }
}

// PUT: ガイド更新
export async function PUT(request: NextRequest) {
  try {
    // 管理者認証チェック
    const authHeader = request.headers.get('Authorization')
    if (authHeader) {
      const idToken = authHeader.replace('Bearer ', '')
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (decodedToken.role !== 'admin') {
          return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
        }
      } catch (error) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
      }
    }
    
    const body = await request.json()
    const { id, ...updateData } = body
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ガイドIDが必要です' },
        { status: 400 }
      )
    }
    
    // Firestoreでガイドを更新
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
    
    await adminDb.collection('guides').doc(id).update(updateDataWithTimestamp)
    
    // 更新されたガイドを取得
    const updatedDoc = await adminDb.collection('guides').doc(id).get()
    if (!updatedDoc.exists) {
      return NextResponse.json(
        { success: false, error: 'ガイドが見つかりません' },
        { status: 404 }
      )
    }
    
    const data = updatedDoc.data()!
    const updatedGuide: Guide = {
      id: updatedDoc.id,
      title: data.title,
      category: data.category,
      description: data.description,
      content: data.content || [],
      thumbnail: data.thumbnail,
      href: data.href,
      features: data.features || [],
      published: data.published,
      publishStartDate: data.publishStartDate?.toDate?.()?.toISOString(),
      publishEndDate: data.publishEndDate?.toDate?.()?.toISOString(),
      createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      createdBy: data.createdBy
    }
    
    return NextResponse.json({
      success: true,
      data: updatedGuide
    })
  } catch (error) {
    console.error('ガイド更新エラー:', error)
    return NextResponse.json(
      { success: false, error: 'ガイドの更新に失敗しました' },
      { status: 500 }
    )
  }
}

// DELETE: ガイド削除
export async function DELETE(request: NextRequest) {
  try {
    // 管理者認証チェック
    const authHeader = request.headers.get('Authorization')
    if (authHeader) {
      const idToken = authHeader.replace('Bearer ', '')
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (decodedToken.role !== 'admin') {
          return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
        }
      } catch (error) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
      }
    }
    
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ガイドIDが必要です' },
        { status: 400 }
      )
    }
    
    // Firestoreからガイドを削除
    const docRef = adminDb.collection('guides').doc(id)
    const doc = await docRef.get()
    
    if (!doc.exists) {
      return NextResponse.json(
        { success: false, error: 'ガイドが見つかりません' },
        { status: 404 }
      )
    }
    
    await docRef.delete()
    
    return NextResponse.json({
      success: true,
      message: 'ガイドが削除されました'
    })
  } catch (error) {
    console.error('ガイド削除エラー:', error)
    return NextResponse.json(
      { success: false, error: 'ガイドの削除に失敗しました' },
      { status: 500 }
    )
  }
}
