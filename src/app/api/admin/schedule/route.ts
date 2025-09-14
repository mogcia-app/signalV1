import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'
import { handleAdminRequest } from '@/lib/errors'
import { FieldValue } from 'firebase-admin/firestore'
import { z } from 'zod'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Zod スキーマ定義
const todoSchema = z.object({
  title: z.string().min(1, 'タイトルは必須です').max(100, 'タイトルは100文字以内で入力してください').trim(),
  description: z.string().max(500, '説明は500文字以内で入力してください').optional().default(''),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '正しい日付形式で入力してください'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  category: z.string().max(50, 'カテゴリは50文字以内で入力してください').optional().default('')
})

const eventSchema = z.object({
  title: z.string().min(1, 'タイトルは必須です').max(100, 'タイトルは100文字以内で入力してください').trim(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '正しい日付形式で入力してください'),
  time: z.string().regex(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, '正しい時間形式で入力してください').optional().default(''),
  description: z.string().max(500, '説明は500文字以内で入力してください').optional().default(''),
  eventType: z.enum(['meeting', 'deadline', 'reminder', 'other']).default('other')
})

const scheduleRequestSchema = z.object({
  type: z.enum(['todo', 'event']),
  data: z.union([todoSchema, eventSchema])
})

// スケジュールデータ取得
export async function GET(request: NextRequest) {
  return handleAdminRequest(request, async (user) => {
    console.log('[GET /admin/schedule] 開始')
    console.log('[GET /admin/schedule] 認証成功, uid:', user.uid)

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // 'todos' or 'events' or 'all'
    const date = searchParams.get('date') // 特定の日付でフィルタリング

    let todos: any[] = []
    let events: any[] = []

    // TODOデータを取得
    if (type === 'todos' || type === 'all' || !type) {
      try {
        console.log('[GET /admin/schedule] TODOデータ取得開始')
        let todosQuery: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> = 
          adminDb.collection('schedule-todos').where('createdBy', '==', user.uid)
        
        if (date) {
          todosQuery = todosQuery.where('dueDate', '==', date)
        }
        
        const todosSnapshot = await todosQuery.orderBy('dueDate', 'asc').get()
        todos = todosSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        console.log('[GET /admin/schedule] TODOデータ取得成功, 件数:', todos.length)
      } catch (todoError) {
        console.error('[GET /admin/schedule] TODOデータ取得エラー:', todoError)
        // TODOデータ取得に失敗しても続行
      }
    }

    // イベントデータを取得
    if (type === 'events' || type === 'all' || !type) {
      try {
        console.log('[GET /admin/schedule] イベントデータ取得開始')
        let eventsQuery: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> = 
          adminDb.collection('schedule-events').where('createdBy', '==', user.uid)
        
        if (date) {
          eventsQuery = eventsQuery.where('date', '==', date)
        }
        
        const eventsSnapshot = await eventsQuery.orderBy('date', 'asc').get()
        events = eventsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        console.log('[GET /admin/schedule] イベントデータ取得成功, 件数:', events.length)
      } catch (eventError) {
        console.error('[GET /admin/schedule] イベントデータ取得エラー:', eventError)
        // イベントデータ取得に失敗しても続行
      }
    }

    console.log('[GET /admin/schedule] 完了, 総件数:', todos.length + events.length)
    return { todos, events }
  })
}

// スケジュールデータ作成
export async function POST(request: NextRequest) {
  return handleAdminRequest(request, async (user) => {
    console.log('[POST /admin/schedule] 開始')
    console.log('[POST /admin/schedule] 認証成功, uid:', user.uid)

    const body = await request.json()
    console.log('[POST /admin/schedule] リクエストボディ:', body)

    // バリデーション
    const validationResult = scheduleRequestSchema.safeParse(body)
    if (!validationResult.success) {
      throw new Error('無効なリクエストデータです')
    }

    const { type, data } = validationResult.data
    const now = new Date()

    if (type === 'todo') {
      const { title, description, dueDate, priority, category } = data as z.infer<typeof todoSchema>
      
      const todoData = {
        title,
        description: description || '',
        dueDate,
        priority: priority || 'medium',
        category: category || '',
        status: 'pending',
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
        teamId: user.teamId || null,
      }

      const docRef = await adminDb.collection('schedule-todos').add(todoData)
      console.log('[POST /admin/schedule] TODO作成成功, ID:', docRef.id)

      return {
        success: true,
        message: 'TODOが正常に作成されました',
        todoId: docRef.id,
        type: 'todo'
      }
    } else if (type === 'event') {
      const { title, date, time, description, eventType } = data as z.infer<typeof eventSchema>
      
      const eventData = {
        title,
        date,
        time: time || '',
        description: description || '',
        eventType: eventType || 'other',
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
        teamId: user.teamId || null,
      }

      const docRef = await adminDb.collection('schedule-events').add(eventData)
      console.log('[POST /admin/schedule] イベント作成成功, ID:', docRef.id)

      return {
        success: true,
        message: 'イベントが正常に作成されました',
        eventId: docRef.id,
        type: 'event'
      }
    }

    throw new Error('無効なスケジュールタイプです')
  })
}
