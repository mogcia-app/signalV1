import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { findRelevantContexts } from '../../../../../../../packages/ai/ragService'
import { performInstagramAIAnalysis } from '../../../../../../../packages/ai/llmService'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  console.log('🚀 POST /api/tool/instagram/analysis/individual が呼ばれました')
  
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

    // リクエストボディの取得
    const { post, includeUserFeedback } = await req.json()
    console.log('📊 個別分析リクエスト:', { postId: post?.id, includeUserFeedback })

    if (!post) {
      return NextResponse.json({ error: '投稿データが不足しています' }, { status: 400 })
    }

    // ユーザー評価データを取得（オプション）
    let userFeedback = null
    if (includeUserFeedback) {
      userFeedback = await getUserFeedback(decodedToken.uid, post.id)
      console.log('📝 ユーザー評価データ:', userFeedback)
    }

    // 個別分析の実行
    const analysisResults = await performIndividualAnalysis(post, userFeedback)
    
    // RAGとLLMを使用した高度なAI分析
    const enhancedAnalysis = await performEnhancedIndividualAIAnalysis(
      decodedToken.uid, 
      post, 
      analysisResults, 
      userFeedback
    )

    console.log('✅ 個別分析完了:', analysisResults)

    return NextResponse.json({ 
      success: true, 
      data: { ...analysisResults, ...enhancedAnalysis }
    })

  } catch (e: any) {
    console.error('POST error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'POST failed' }, { status: 500 })
  }
}

// ユーザー評価データを取得
async function getUserFeedback(userId: string, postId: string) {
  try {
    const feedbackDoc = await adminDb.collection('post_feedback')
      .where('userId', '==', userId)
      .where('postId', '==', postId)
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get()

    if (feedbackDoc.empty) {
      return null
    }

    const feedback = feedbackDoc.docs[0].data()
    return {
      expectation: feedback.expectation,
      satisfaction: feedback.satisfaction,
      comments: feedback.comments,
      tags: feedback.tags || [],
      createdAt: feedback.createdAt?.toDate?.() || feedback.createdAt
    }
  } catch (error) {
    console.error('ユーザー評価データ取得エラー:', error)
    return null
  }
}

// 個別分析の実行
async function performIndividualAnalysis(post: any, userFeedback: any) {
  // 基本的な分析
  const basicAnalysis = {
    postType: post.type,
    engagement: {
      likes: post.engagement?.likes || 0,
      comments: post.engagement?.comments || 0,
      shares: post.engagement?.shares || 0,
      saves: post.engagement?.saves || 0,
      reach: post.engagement?.reach || 0,
      impressions: post.engagement?.impressions || 0
    },
    performance: post.performance || {},
    content: post.content || '',
    hashtags: post.hashtags || []
  }

  // エンゲージメント率の計算
  const totalEngagement = basicAnalysis.engagement.likes + 
                         basicAnalysis.engagement.comments + 
                         basicAnalysis.engagement.shares + 
                         basicAnalysis.engagement.saves

  const engagementRate = basicAnalysis.engagement.reach > 0 
    ? (totalEngagement / basicAnalysis.engagement.reach) * 100 
    : 0

  // ユーザー評価を考慮した分析
  let userFeedbackAnalysis = null
  if (userFeedback) {
    userFeedbackAnalysis = generateUserFeedbackAnalysis(userFeedback, basicAnalysis)
  }

  return {
    ...basicAnalysis,
    engagementRate: Math.round(engagementRate * 100) / 100,
    userFeedbackAnalysis,
    analysisDate: new Date().toISOString()
  }
}

// ユーザー評価を考慮した分析を生成
function generateUserFeedbackAnalysis(userFeedback: any, basicAnalysis: any) {
  const { expectation, satisfaction, comments, tags } = userFeedback
  const { engagement, engagementRate } = basicAnalysis

  let analysis = `ユーザー評価に基づく分析:\n`
  
  // 期待値の分析
  if (expectation === 'exceeded') {
    analysis += `• 期待を上回る結果: エンゲージメント率${engagementRate}%は良好な数値です。\n`
  } else if (expectation === 'met') {
    analysis += `• 期待通りの結果: エンゲージメント率${engagementRate}%は予想範囲内です。\n`
  } else {
    analysis += `• 期待を下回る結果: エンゲージメント率${engagementRate}%は改善の余地があります。\n`
  }

  // 満足度の分析
  if (satisfaction >= 4) {
    analysis += `• 高満足度: ユーザーはこの投稿に満足しています。\n`
  } else if (satisfaction >= 3) {
    analysis += `• 中程度の満足度: ユーザーはこの投稿にやや満足しています。\n`
  } else {
    analysis += `• 低満足度: ユーザーはこの投稿に不満を感じています。\n`
  }

  // コメントの分析
  if (comments) {
    analysis += `• ユーザーコメント: "${comments}"\n`
  }

  // タグの分析
  if (tags && tags.length > 0) {
    analysis += `• 関連タグ: ${tags.join(', ')}\n`
  }

  return analysis
}

// 高度なAI分析（RAG + LLM）
async function performEnhancedIndividualAIAnalysis(
  userId: string, 
  post: any, 
  analysisResults: any, 
  userFeedback: any
) {
  try {
    // RAGで関連コンテキストを取得
    const ragQuery = generateIndividualRAGQuery(post, analysisResults, userFeedback)
    const ragContext = await findRelevantContexts(userId, ragQuery)

    // ユーザープロフィールを取得
    const userProfile = await getUserProfile(userId)

    // LLMで高度な分析を実行
    const aiAnalysis = await performInstagramAIAnalysis(
      [post], // 単一投稿の配列
      analysisResults,
      ragContext,
      userProfile,
      userFeedback // ユーザー評価を追加
    )

    return {
      ragContext: ragContext.length,
      aiAnalysis: aiAnalysis.analysis,
      aiRecommendations: aiAnalysis.recommendations,
      aiNextSteps: aiAnalysis.nextSteps,
      detailedAnalysis: aiAnalysis.detailedReport
    }

  } catch (error) {
    console.error('高度なAI分析エラー:', error)
    return {
      ragContext: 0,
      aiAnalysis: 'AI分析中にエラーが発生しました',
      aiRecommendations: ['基本的な分析結果を参考にしてください'],
      aiNextSteps: ['エラーが解決したら再分析を実行してください'],
      detailedAnalysis: '詳細なAI分析は利用できません'
    }
  }
}

// 個別分析用のRAGクエリを生成
function generateIndividualRAGQuery(post: any, analysisResults: any, userFeedback: any) {
  let query = `Instagram投稿分析: ${post.type}投稿, エンゲージメント率${analysisResults.engagementRate}%`
  
  if (userFeedback) {
    query += `, ユーザー評価: ${userFeedback.expectation}, 満足度${userFeedback.satisfaction}/5`
    if (userFeedback.comments) {
      query += `, コメント: ${userFeedback.comments}`
    }
  }

  return query
}

// ユーザープロフィールを取得
async function getUserProfile(userId: string) {
  try {
    const profileDoc = await adminDb.collection('user_ai_profiles')
      .doc(userId)
      .get()

    if (profileDoc.exists) {
      return profileDoc.data()
    }

    return {
      instagram: {
        goals: [],
        preferences: {},
        learningData: {}
      }
    }
  } catch (error) {
    console.error('ユーザープロフィール取得エラー:', error)
    return {
      instagram: {
        goals: [],
        preferences: {},
        learningData: {}
      }
    }
  }
}

