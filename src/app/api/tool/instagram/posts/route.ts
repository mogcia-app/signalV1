import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

// 投稿データの取得
export async function GET(req: NextRequest) {
  console.log('🚀 GET /api/tool/instagram/posts が呼ばれました')
  
  try {
    // Authorization header の取得
    const authHeader = req.headers.get('authorization')
    console.log('🔑 Authorization header:', authHeader ? '存在' : 'なし')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ 認証ヘッダーが不正です')
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    console.log('✅ ID Token を取得しました（長さ:', idToken.length, '）')

    // Firebase Admin SDK でユーザー認証
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    console.log('✅ ユーザー認証成功:', decodedToken.uid)

    // クエリパラメータの取得
    const { searchParams } = new URL(req.url)
    const period = searchParams.get('period') || 'month'
    const month = searchParams.get('month') || getCurrentMonth()
    
    console.log('📊 取得パラメータ:', { period, month })

    // Firestoreから投稿データを取得
    const posts = await getPostsFromFirestore(decodedToken.uid, period, month)
    
    console.log('✅ 投稿データ取得完了:', posts.length, '件')

    return NextResponse.json({ 
      success: true, 
      data: { posts } 
    })

  } catch (e: any) {
    console.error('GET error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'GET failed' }, { status: 500 })
  }
}

// 投稿データの追加
export async function POST(req: NextRequest) {
  console.log('🚀 POST /api/tool/instagram/posts が呼ばれました')
  
  try {
    // Authorization header の取得
    const authHeader = req.headers.get('authorization')
    console.log('🔑 Authorization header:', authHeader ? '存在' : 'なし')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ 認証ヘッダーが不正です')
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    console.log('✅ ID Token を取得しました（長さ:', idToken.length, '）')

    // Firebase Admin SDK でユーザー認証
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    console.log('✅ ユーザー認証成功:', decodedToken.uid)

    // リクエストボディの取得とバリデーション
    const postData = await req.json()
    console.log('📝 投稿データ:', postData)

    const validationResult = validatePostData(postData)
    if (!validationResult.isValid) {
      return NextResponse.json({ 
        success: false, 
        error: validationResult.error 
      }, { status: 400 })
    }

    // 投稿データをFirestoreに保存
    const savedPost = await savePostToFirestore(decodedToken.uid, postData)
    
    // 監査ログ記録
    try {
      await adminDb.collection('audit_logs').add({
        action: 'tool_post_created',
        performedBy: decodedToken.uid,
        timestamp: new Date(),
        details: {
          postId: savedPost.id,
          postType: postData.type,
          contentLength: postData.content?.length || 0,
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'instagram_post',
        resourceId: savedPost.id,
        severity: 'low',
        source: 'tool'
      })
    } catch (auditError) {
      console.warn('監査ログ記録に失敗:', auditError)
    }
    
    console.log('✅ 投稿データ保存完了:', savedPost.id)

    return NextResponse.json({ 
      success: true, 
      data: { post: savedPost } 
    })

  } catch (e: any) {
    console.error('POST error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'POST failed' }, { status: 500 })
  }
}

// 投稿データの更新
export async function PUT(req: NextRequest) {
  console.log('🚀 PUT /api/tool/instagram/posts が呼ばれました')
  
  try {
    // Authorization header の取得
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)

    // リクエストボディの取得
    const { postId, ...updateData } = await req.json()
    
    if (!postId) {
      return NextResponse.json({ 
        success: false, 
        error: '投稿IDが必要です' 
      }, { status: 400 })
    }

    // バリデーション
    const validationResult = validatePostData(updateData)
    if (!validationResult.isValid) {
      return NextResponse.json({ 
        success: false, 
        error: validationResult.error 
      }, { status: 400 })
    }

    // 投稿データを更新
    const updatedPost = await updatePostInFirestore(decodedToken.uid, postId, updateData)
    
    // 監査ログ記録
    try {
      await adminDb.collection('audit_logs').add({
        action: 'tool_post_updated',
        performedBy: decodedToken.uid,
        timestamp: new Date(),
        details: {
          postId,
          postType: updateData.type,
          contentLength: updateData.content?.length || 0,
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'instagram_post',
        resourceId: postId,
        severity: 'low',
        source: 'tool'
      })
    } catch (auditError) {
      console.warn('監査ログ記録に失敗:', auditError)
    }
    
    console.log('✅ 投稿データ更新完了:', postId)

    return NextResponse.json({ 
      success: true, 
      data: { post: updatedPost } 
    })

  } catch (e: any) {
    console.error('PUT error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'PUT failed' }, { status: 500 })
  }
}

// 投稿データの削除
export async function DELETE(req: NextRequest) {
  console.log('🚀 DELETE /api/tool/instagram/posts が呼ばれました')
  
  try {
    // Authorization header の取得
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)

    // クエリパラメータから投稿IDを取得
    const { searchParams } = new URL(req.url)
    const postId = searchParams.get('postId')
    
    if (!postId) {
      return NextResponse.json({ 
        success: false, 
        error: '投稿IDが必要です' 
      }, { status: 400 })
    }

    // 投稿データを削除
    await deletePostFromFirestore(decodedToken.uid, postId)
    
    // 監査ログ記録
    try {
      await adminDb.collection('audit_logs').add({
        action: 'tool_post_deleted',
        performedBy: decodedToken.uid,
        timestamp: new Date(),
        details: {
          postId,
          ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
          userAgent: req.headers.get('user-agent') || 'unknown'
        },
        resourceType: 'instagram_post',
        resourceId: postId,
        severity: 'low',
        source: 'tool'
      })
    } catch (auditError) {
      console.warn('監査ログ記録に失敗:', auditError)
    }
    
    console.log('✅ 投稿データ削除完了:', postId)

    return NextResponse.json({ 
      success: true, 
      message: '投稿が削除されました' 
    })

  } catch (e: any) {
    console.error('DELETE error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'DELETE failed' }, { status: 500 })
  }
}

// 現在の月を取得
function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

// 投稿データのバリデーション
function validatePostData(postData: any): { isValid: boolean; error?: string } {
  // 必須フィールドのチェック
  if (!postData.date) {
    return { isValid: false, error: '投稿日は必須です' }
  }
  
  if (!postData.type || !['feed', 'reel', 'story'].includes(postData.type)) {
    return { isValid: false, error: '有効な投稿タイプを選択してください' }
  }
  
  if (!postData.content || postData.content.trim().length === 0) {
    return { isValid: false, error: '投稿内容は必須です' }
  }

  // エンゲージメントデータのバリデーション
  if (!postData.engagement) {
    return { isValid: false, error: 'エンゲージメントデータは必須です' }
  }

  const engagement = postData.engagement
  const requiredEngagementFields = ['likes', 'comments', 'shares', 'saves', 'reach', 'impressions']
  
  for (const field of requiredEngagementFields) {
    if (typeof engagement[field] !== 'number' || engagement[field] < 0) {
      return { isValid: false, error: `エンゲージメントの${field}は0以上の数値である必要があります` }
    }
  }

  // パフォーマンスデータのバリデーション
  if (!postData.performance) {
    return { isValid: false, error: 'パフォーマンスデータは必須です' }
  }

  const performance = postData.performance
  const performanceFields = ['saveRate', 'playRate', 'viewRate', 'tapRate']
  
  for (const field of performanceFields) {
    if (typeof performance[field] !== 'number' || performance[field] < 0 || performance[field] > 100) {
      return { isValid: false, error: `パフォーマンスの${field}は0-100の範囲の数値である必要があります` }
    }
  }

  return { isValid: true }
}

// Firestoreから投稿データを取得
async function getPostsFromFirestore(userId: string, period: string, month: string) {
  try {
    const userRef = adminDb.collection('users').doc(userId)
    const userDoc = await userRef.get()
    
    if (!userDoc.exists) {
      return []
    }

    const userData = userDoc.data()
    const posts = userData?.instagramPosts || []
    
    // 期間に応じてフィルタリング
    const filteredPosts = filterPostsByPeriod(posts, period, month)
    
    return filteredPosts
  } catch (error) {
    console.error('Firestore取得エラー:', error)
    return []
  }
}

// 期間に応じて投稿をフィルタリング
function filterPostsByPeriod(posts: any[], period: string, month: string) {
  const now = new Date()
  const targetMonth = new Date(month + '-01')
  
  return posts.filter(post => {
    const postDate = new Date(post.date)
    
    switch (period) {
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        return postDate >= weekAgo
      
      case 'month':
        return postDate.getFullYear() === targetMonth.getFullYear() && 
               postDate.getMonth() === targetMonth.getMonth()
      
      case 'quarter':
        const quarterStart = new Date(targetMonth.getFullYear(), Math.floor(targetMonth.getMonth() / 3) * 3, 1)
        const quarterEnd = new Date(quarterStart.getFullYear(), quarterStart.getMonth() + 3, 0)
        return postDate >= quarterStart && postDate <= quarterEnd
      
      default:
        return true
    }
  })
}

// 投稿データをFirestoreに保存
async function savePostToFirestore(userId: string, postData: any) {
  try {
    const userRef = adminDb.collection('users').doc(userId)
    
    // 投稿IDを生成
    const postId = adminDb.collection('temp').doc().id
    
    const postWithId = {
      id: postId,
      ...postData,
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    // ユーザードキュメントに投稿を追加
    await userRef.set({
      instagramPosts: adminDb.FieldValue.arrayUnion(postWithId)
    }, { merge: true })
    
    return postWithId
  } catch (error) {
    console.error('Firestore保存エラー:', error)
    throw error
  }
}

// 投稿データを更新
async function updatePostInFirestore(userId: string, postId: string, updateData: any) {
  try {
    const userRef = adminDb.collection('users').doc(userId)
    const userDoc = await userRef.get()
    
    if (!userDoc.exists) {
      throw new Error('ユーザーが見つかりません')
    }

    const userData = userDoc.data()
    const posts = userData?.instagramPosts || []
    
    // 更新対象の投稿を検索
    const postIndex = posts.findIndex((post: any) => post.id === postId)
    
    if (postIndex === -1) {
      throw new Error('投稿が見つかりません')
    }

    // 投稿を更新
    const updatedPost = {
      ...posts[postIndex],
      ...updateData,
      updatedAt: new Date()
    }
    
    posts[postIndex] = updatedPost
    
    // Firestoreを更新
    await userRef.update({
      instagramPosts: posts
    })
    
    return updatedPost
  } catch (error) {
    console.error('Firestore更新エラー:', error)
    throw error
  }
}

// 投稿データを削除
async function deletePostFromFirestore(userId: string, postId: string) {
  try {
    const userRef = adminDb.collection('users').doc(userId)
    const userDoc = await userRef.get()
    
    if (!userDoc.exists) {
      throw new Error('ユーザーが見つかりません')
    }

    const userData = userDoc.data()
    const posts = userData?.instagramPosts || []
    
    // 削除対象の投稿を検索
    const postToDelete = posts.find((post: any) => post.id === postId)
    
    if (!postToDelete) {
      throw new Error('投稿が見つかりません')
    }

    // 投稿を削除
    const updatedPosts = posts.filter((post: any) => post.id !== postId)
    
    // Firestoreを更新
    await userRef.update({
      instagramPosts: updatedPosts
    })
    
  } catch (error) {
    console.error('Firestore削除エラー:', error)
    throw error
  }
}
