import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { getActivePlanContext } from '../../../../../../packages/firestore/masterContext'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  console.log('🚀 GET /api/tool/instagram/schedule が呼ばれました')
  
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

    // ユーザーの最新のmasterContextを取得
    const activeContext = await getActivePlanContext(decodedToken.uid, 'instagram')
    console.log('📄 アクティブなmasterContext取得:', activeContext ? '成功' : '失敗')

    if (!activeContext) {
      console.log('❌ アクティブなmasterContextが存在しません')
      return NextResponse.json({ error: 'planデータが見つかりません' }, { status: 404 })
    }

    console.log('🎯 アクティブなmasterContext:', activeContext.id)

    // 以下、既存のコード...
    const planData = activeContext.planData
    const simulation = activeContext.simulation
    const selectedPostingPlan = activeContext.extras?.selectedPostingPlan || 'user'
    const recommendedSimulation = activeContext.extras?.recommendedSimulation || null

    console.log('📋 planData:', planData ? '存在' : 'なし')
    console.log('📈 simulation:', simulation ? '存在' : 'なし')
    console.log('🎯 selectedPostingPlan:', selectedPostingPlan)
    console.log('💡 recommendedSimulation:', recommendedSimulation ? '存在' : 'なし')

    // アクティブなシミュレーションを決定
    const activeSimulation = selectedPostingPlan === 'recommended' && recommendedSimulation 
      ? recommendedSimulation 
      : simulation

    if (!activeSimulation) {
      console.log('❌ アクティブなシミュレーションがありません')
      return NextResponse.json({ error: 'シミュレーションデータが見つかりません' }, { status: 404 })
    }

    console.log('✅ アクティブなシミュレーションを決定:', selectedPostingPlan)

    // 投稿設定の計算
    const monthlyGoal = (activeSimulation as any).monthlyPostCount || 0
    const postsPerWeek = {
      feed: Math.round((monthlyGoal * 0.4) / 4.33),
      reel: Math.round((monthlyGoal * 0.35) / 4.33),
      story: Math.round((monthlyGoal * 0.25) / 4.33)
    }

    const formatDistribution = {
      feed: Math.round((postsPerWeek.feed / (postsPerWeek.feed + postsPerWeek.reel + postsPerWeek.story)) * 100),
      reel: Math.round((postsPerWeek.reel / (postsPerWeek.feed + postsPerWeek.reel + postsPerWeek.story)) * 100),
      story: Math.round((postsPerWeek.story / (postsPerWeek.feed + postsPerWeek.reel + postsPerWeek.story)) * 100)
    }

    console.log('📊 投稿設定計算完了:', { monthlyGoal, postsPerWeek, formatDistribution })

    const scheduleData = {
      planInfo: {
        brandName: planData?.brandConcept || '未設定',
        targetAudience: planData?.targetAudience || '未設定',
        strategy: planData?.strategyValues?.join(', ') || '未設定',
        focusProducts: planData?.referenceAccounts || '未設定',
        kpi: planData?.goalName || '未設定',
      },
      postingSettings: {
        monthlyGoal,
        formatDistribution,
        postsPerWeek
      }
    }

    console.log('✅ スケジュールデータ構築完了')
    return NextResponse.json({ success: true, data: scheduleData })

  } catch (error) {
    console.error('❌ エラーが発生しました:', error)
    return NextResponse.json({ 
      error: 'サーバーエラーが発生しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = req.headers.get('authorization')
    if (!auth || !auth.startsWith('Bearer ')) {
      return NextResponse.json({ success: false, error: 'unauthorized' }, { status: 401 })
    }

    const idToken = auth.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    const body = await req.json()
    const { action, scheduleData } = body

    if (action === 'generate_schedule') {
      const postingSettings = scheduleData?.postingSettings
      if (!postingSettings) {
        return NextResponse.json({ success: false, error: 'invalid payload' }, { status: 400 })
      }

      // ユーザーのplanデータを取得
      const activeContext = await getActivePlanContext(userId, 'instagram')
      if (!activeContext) {
        return NextResponse.json({ success: false, error: 'planデータが見つかりません' }, { status: 404 })
      }
      
      const planData = activeContext.planData

      console.log('🚀 新しいBFF設計でスケジュール生成を開始')

      try {
        // 1. RAG検索で個人学習データを取得
        const ragResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/tool/instagram/schedule/rag`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            userId,
            query: `Instagram投稿スケジュール生成 ${planData?.brandConcept || ''} ${planData?.targetAudience || ''}`,
            options: { limit: 5 }
          })
        })

        if (!ragResponse.ok) {
          throw new Error('RAG検索に失敗しました')
        }

        const ragResult = await ragResponse.json()
        const ragContexts = ragResult.data?.contexts || []

        // 2. 個人学習テンプレート生成
        const templatesResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/tool/instagram/schedule/templates`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            userId,
            ragContexts
          })
        })

        if (!templatesResponse.ok) {
          throw new Error('テンプレート生成に失敗しました')
        }

        const templatesResult = await templatesResponse.json()
        const personalTemplates = templatesResult.data

        // 3. 個人化スケジュール生成
        const personalizedResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/tool/instagram/schedule/personalized`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            userId,
            ragContexts,
            personalTemplates,
            postingSettings
          })
        })

        if (!personalizedResponse.ok) {
          throw new Error('個人化スケジュール生成に失敗しました')
        }

        const personalizedResult = await personalizedResponse.json()
        const schedule = personalizedResult.data

        // データを正規化してFirestoreに保存
        const normalizedSchedule = normalizeScheduleData(schedule)
        
        await adminDb.collection('users').doc(userId).collection('schedules').add({
          createdAt: new Date(),
          planId: activeContext.id,
          scheduleData: normalizedSchedule,
          postingSettings: postingSettings,
          aiPrompt: 'RAG-based personalized generation', // 新しいプロンプト方式
          status: 'generated'
        })

        return NextResponse.json({ success: true, data: { schedule } })

      } catch (error) {
        console.error('RAG-based generation failed, trying AI fallback:', error)
        
        // 4. AI出力フォールバック
        const aiResponse = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/tool/instagram/schedule/ai-fallback`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${idToken}`
          },
          body: JSON.stringify({
            userId,
            planData,
            postingSettings
          })
        })

        if (!aiResponse.ok) {
          throw new Error('AI出力フォールバックに失敗しました')
        }

        const aiResult = await aiResponse.json()
        const schedule = aiResult.data

        // データを正規化してFirestoreに保存
        const normalizedSchedule = normalizeScheduleData(schedule)
        
        await adminDb.collection('users').doc(userId).collection('schedules').add({
          createdAt: new Date(),
          planId: activeContext.id,
          scheduleData: normalizedSchedule,
          postingSettings: postingSettings,
          aiPrompt: 'AI fallback generation',
          status: 'generated'
        })

        return NextResponse.json({ success: true, data: { schedule } })
      }
    }

    return NextResponse.json({ success: false, error: 'invalid action' }, { status: 400 })

  } catch (e: any) {
    console.error('POST error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'POST failed' }, { status: 500 })
  }
}

// 古いプロンプト生成関数は削除（BFFに移行済み）

// フォールバックスケジュール生成
function generateFallbackSchedule(postType: string, postingSettings: any) {
  const businessType = 'ユーザーの事業'
  const totalDays = 31
  
  const contentTemplates = {
    feed: ['新商品紹介', 'ハウツー記事', 'お客様の声', 'キャンペーン告知'],
    reel: ['コーヒー淹れ方', '商品レビュー', 'ライフスタイル', 'Q&A', 'トレンド'],
    story: ['朝のコーヒータイム', '商品紹介', 'ライフスタイル']
  }

  const templates = contentTemplates[postType as keyof typeof contentTemplates] || ['コンテンツ1', 'コンテンツ2', 'コンテンツ3']
  
  return Array.from({ length: totalDays }, (_, i) => {
    // 自社KPIロジックで現実的な値を計算
    const realisticKPI = calculateRealisticKPI(postType, businessType, 1000);
    
    return {
      day: i + 1,
      content: templates[i % templates.length],
      hashtags: [`#${businessType}`, `#${postType}`, '#フォールバック'],
      expectedKPI: `${realisticKPI.metric}: ${realisticKPI.expected}% (${realisticKPI.reasoning})`,
      status: 'planned',
      postType: postType,
      timing: getOptimalTiming(postType, i),
      purpose: 'コンテンツ配信',
      aiGenerated: false
    };
  });
}

// 最適な投稿タイミングを取得
function getOptimalTiming(postType: string, dayIndex: number): string {
  switch (postType) {
    case 'story':
      return dayIndex % 3 === 0 ? '07:00' : dayIndex % 3 === 1 ? '12:00' : '19:00'
    case 'feed':
      return dayIndex % 2 === 0 ? '09:00' : '18:00'
    case 'reel':
      return dayIndex % 2 === 0 ? '20:00' : '21:00'
    default:
      return '09:00'
  }
}

// 自社独自のKPI計算ロジック
function calculateRealisticKPI(postType: string, businessType: string, currentFollowers: number = 1000): {
  metric: 'saveRate' | 'playRate' | 'engagement' | 'viewRate' | 'tapRate';
  expected: number;
  reasoning: string;
} {
  // 業界標準のKPI基準値
  const industryStandards = {
    feed: {
      saveRate: { min: 2, max: 8, avg: 5 },
      engagement: { min: 1.5, max: 4, avg: 2.5 }
    },
    reel: {
      playRate: { min: 15, max: 35, avg: 25 },
      engagement: { min: 2, max: 6, avg: 4 }
    },
    story: {
      viewRate: { min: 20, max: 40, avg: 30 },
      tapRate: { min: 3, max: 8, avg: 5 }
    }
  };

  // フォロワー数による調整係数
  const followerAdjustment = Math.min(currentFollowers / 1000, 2); // 最大2倍まで
  
  // 事業ジャンルによる調整係数
  const businessAdjustment = getBusinessAdjustment(businessType);
  
  // 投稿タイプ別のKPI計算
  if (postType === 'feed') {
    const saveRate = Math.round(
      (industryStandards.feed.saveRate.avg * followerAdjustment * businessAdjustment) * 10
    ) / 10;
    
    return {
      metric: 'saveRate',
      expected: Math.min(saveRate, 15), // 最大15%まで
      reasoning: `業界標準(${industryStandards.feed.saveRate.avg}%) × フォロワー調整(${followerAdjustment.toFixed(1)}x) × 事業調整(${businessAdjustment.toFixed(1)}x)`
    };
  }
  
  if (postType === 'reel') {
    const playRate = Math.round(
      (industryStandards.reel.playRate.avg * followerAdjustment * businessAdjustment) * 10
    ) / 10;
    
    return {
      metric: 'playRate',
      expected: Math.min(playRate, 50), // 最大50%まで
      reasoning: `業界標準(${industryStandards.reel.playRate.avg}%) × フォロワー調整(${followerAdjustment.toFixed(1)}x) × 事業調整(${businessAdjustment.toFixed(1)}x)`
    };
  }
  
  if (postType === 'story') {
    const viewRate = Math.round(
      (industryStandards.story.viewRate.avg * followerAdjustment * businessAdjustment) * 10
    ) / 10;
    
    return {
      metric: 'viewRate',
      expected: Math.min(viewRate, 60), // 最大60%まで
      reasoning: `業界標準(${industryStandards.story.viewRate.avg}%) × フォロワー調整(${followerAdjustment.toFixed(1)}x) × 事業調整(${businessAdjustment.toFixed(1)}x)`
    };
  }
  
  // デフォルト
  return {
    metric: 'engagement',
    expected: 2.5,
    reasoning: '業界標準値'
  };
}

// 事業ジャンル別の調整係数
function getBusinessAdjustment(businessType: string): number {
  const adjustments: { [key: string]: number } = {
    'コーヒー・カフェ': 1.2,      // 人気ジャンル
    '美容・コスメ': 1.3,          // 高エンゲージメント
    'ファッション': 1.1,          // 標準
    'フード・グルメ': 1.2,        // 人気ジャンル
    '旅行・観光': 1.0,            // 標準
    'ビジネス・起業': 0.9,        // やや低め
    '教育・学習': 0.8,            // 低め
    '健康・フィットネス': 1.1,    // 標準
    'ペット': 1.4,                // 高エンゲージメント
    'DIY・クラフト': 1.0,         // 標準
    '未設定': 1.0                 // デフォルト
  };
  
  // 部分一致で検索
  for (const [key, value] of Object.entries(adjustments)) {
    if (businessType.includes(key) || key.includes(businessType)) {
      return value;
    }
  }
  
  return adjustments['未設定'];
}

// 段階的KPI予測システム
async function getPredictiveKPI(userId: string, postType: string, businessType: string): Promise<string> {
  try {
    // 1. 分析データの蓄積状況をチェック
    const analysisData = await getUserAnalysisData(userId);
    
    if (!analysisData || analysisData.dataPoints < 30) {
      // 初期段階：データ不足
      return '-';
    }
    
    // 2. データ蓄積済み：実際の分析結果から予測
    if (analysisData.monthlyData && analysisData.monthlyData.length >= 1) {
      const predictedKPI = calculatePredictedKPI(analysisData, postType, businessType);
      return `${predictedKPI.metric}: ${predictedKPI.expected}% (予測精度: ${predictedKPI.confidence}%)`;
    }
    
    // 3. 中間段階：業界標準 + 初期データ
    const hybridKPI = calculateHybridKPI(analysisData, postType, businessType);
    return `${hybridKPI.metric}: ${hybridKPI.expected}% (業界標準 + 初期データ)`;
    
  } catch (error) {
    console.error('KPI予測エラー:', error);
    return '-';
  }
}

// ユーザーの分析データを取得
async function getUserAnalysisData(userId: string) {
  try {
    const userDoc = await adminDb.collection('users').doc(userId).get();
    const userData = userDoc.data();
    
    return {
      dataPoints: userData?.analysisData?.totalPosts || 0,
      monthlyData: userData?.analysisData?.monthlyPerformance || [],
      engagementTrends: userData?.analysisData?.engagementTrends || {},
      followerGrowth: userData?.analysisData?.followerGrowth || {}
    };
  } catch (error) {
    console.error('分析データ取得エラー:', error);
    return null;
  }
}

// 分析データベースの予測KPI計算
function calculatePredictedKPI(analysisData: any, postType: string, businessType: string) {
  const monthlyData = analysisData.monthlyData;
  const lastMonth = monthlyData[monthlyData.length - 1];
  
  // 実際のパフォーマンスデータから予測
  const actualPerformance = {
    feed: lastMonth?.feed?.engagement || 0,
    reel: lastMonth?.reel?.playRate || 0,
    story: lastMonth?.story?.viewRate || 0
  };
  
  // トレンド分析
  const trend = calculateTrend(monthlyData, postType);
  
  // 予測値計算
  let predictedValue = actualPerformance[postType as keyof typeof actualPerformance] || 0;
  predictedValue = predictedValue * (1 + trend * 0.1); // 10%の成長率を考慮
  
  return {
    metric: getMetricForPostType(postType),
    expected: Math.round(predictedValue * 10) / 10,
    confidence: calculateConfidence(monthlyData.length, trend)
  };
}

// ハイブリッドKPI計算（業界標準 + 初期データ）
function calculateHybridKPI(analysisData: any, postType: string, businessType: string) {
  const industryKPI = calculateRealisticKPI(postType, businessType, 1000);
  const userData = analysisData.dataPoints;
  
  // 初期データの重み付け
  const userWeight = Math.min(userData / 100, 0.3); // 最大30%
  const industryWeight = 1 - userWeight;
  
  const hybridValue = (industryKPI.expected * industryWeight) + 
                     (getUserAveragePerformance(analysisData, postType) * userWeight);
  
  return {
    metric: industryKPI.metric,
    expected: Math.round(hybridValue * 10) / 10
  };
}

// 投稿タイプ別のメトリック取得
function getMetricForPostType(postType: string): string {
  switch (postType) {
    case 'feed': return 'saveRate';
    case 'reel': return 'playRate';
    case 'story': return 'viewRate';
    default: return 'engagement';
  }
}

// トレンド計算
function calculateTrend(monthlyData: any[], postType: string): number {
  if (monthlyData.length < 2) return 0;
  
  const recent = monthlyData[monthlyData.length - 1];
  const previous = monthlyData[monthlyData.length - 2];
  
  const recentValue = recent?.[postType]?.engagement || recent?.[postType]?.playRate || recent?.[postType]?.viewRate || 0;
  const previousValue = previous?.[postType]?.engagement || previous?.[postType]?.playRate || previous?.[postType]?.viewRate || 0;
  
  if (previousValue === 0) return 0;
  return (recentValue - previousValue) / previousValue;
}

// ユーザー平均パフォーマンス取得
function getUserAveragePerformance(analysisData: any, postType: string): number {
  const monthlyData = analysisData.monthlyData;
  if (!monthlyData || monthlyData.length === 0) return 0;
  
  const performances = monthlyData.map((month: any) => {
    return month?.[postType]?.engagement || month?.[postType]?.playRate || month?.[postType]?.viewRate || 0;
  }).filter((p: number) => p > 0);
  
  if (performances.length === 0) return 0;
  return performances.reduce((a: number, b: number) => a + b, 0) / performances.length;
}

// 予測精度計算
function calculateConfidence(dataPoints: number, trend: number): number {
  let confidence = Math.min(dataPoints * 2, 80); // データポイントに基づく基本精度
  
  // トレンドの安定性を考慮
  const trendStability = Math.max(0, 1 - Math.abs(trend));
  confidence = confidence * (0.7 + 0.3 * trendStability);
  
  return Math.round(confidence);
}

// ============================================================================
// データ正規化関数
// ============================================================================

/**
 * Firestoreに保存する前にスケジュールデータを正規化
 */
function normalizeScheduleData(schedule: any): any {
  try {
    // 深いコピーを作成
    const normalized = JSON.parse(JSON.stringify(schedule))
    
    // 特殊文字や無効なフィールドを除去
    const cleanSchedule = {
      feed: normalizePostArray(normalized.feed || []),
      reel: normalizePostArray(normalized.reel || []),
      story: normalizePostArray(normalized.story || [])
    }
    
    console.log('🔧 正規化後のスケジュール:', JSON.stringify(cleanSchedule, null, 2))
    return cleanSchedule
  } catch (error) {
    console.error('データ正規化エラー:', error)
    // エラーの場合は元のデータを返す
    return schedule
  }
}

/**
 * 投稿配列を正規化
 */
function normalizePostArray(posts: any[]): any[] {
  if (!Array.isArray(posts)) return []
  
  return posts.map((post, index) => ({
    day: Number(post.day) || index + 1,
    content: String(post.content || ''),
    hashtags: Array.isArray(post.hashtags) ? post.hashtags.map(String) : [],
    expectedKPI: String(post.expectedKPI || ''),
    timing: String(post.timing || ''),
    purpose: String(post.purpose || ''),
    // インデックスを安全な文字列に変換
    _index: `post_${index}`
  }))
}
