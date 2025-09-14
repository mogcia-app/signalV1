import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { getActivePlanContext } from '../../../../../../packages/firestore/masterContext'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * 統一されたプランデータ取得API
 * すべてのInstagramページで同じデータ形式を提供
 */
export async function GET(req: NextRequest) {
  try {
    console.log('📋 統一プランデータ取得開始')
    
    // 認証チェック
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    console.log('👤 ユーザーID:', userId)

    // 1. masterContextからアクティブなプランを取得
    let planData = null
    try {
      const activeContext = await getActivePlanContext(userId, 'instagram')
      
      if (activeContext) {
        console.log('✅ masterContext取得成功:', activeContext.id)
        
        // masterContextのデータを統一形式に変換
        planData = {
          planInfo: {
            brandName: activeContext.planData?.brandConcept || '未設定',
            targetAudience: activeContext.planData?.targetAudience || '未設定',
            strategy: activeContext.planData?.strategyValues?.join(', ') || '未設定',
            focusProducts: activeContext.planData?.referenceAccounts || '未設定',
            kpi: activeContext.planData?.goalName || '未設定',
            goalCategory: activeContext.planData?.goalCategory || '未設定',
            currentFollowers: activeContext.planData?.currentFollowers || 0,
            followerGain: activeContext.planData?.followerGain || 0,
            planPeriod: activeContext.planData?.planPeriod || '1ヶ月'
          },
          postingSettings: {
            monthlyGoal: activeContext.simulation?.monthlyPostCount || 0,
            formatDistribution: {
              feed: 40,
              reel: 35,
              story: 25
            },
            postsPerWeek: {
              feed: activeContext.simulation?.monthlyPostCount ? Math.round(activeContext.simulation.monthlyPostCount * 0.4 / 4.33) : 0,
              reel: activeContext.simulation?.monthlyPostCount ? Math.round(activeContext.simulation.monthlyPostCount * 0.35 / 4.33) : 0,
              story: activeContext.simulation?.monthlyPostCount ? Math.round(activeContext.simulation.monthlyPostCount * 0.25 / 4.33) : 0
            }
          },
          simulation: activeContext.simulation || null,
          aiStrategy: activeContext.aiStrategy || null,
          contextId: activeContext.id,
          createdAt: activeContext.createdAt?.toISOString(),
          updatedAt: activeContext.updatedAt?.toISOString()
        }
        
        console.log('✅ プランデータ変換完了')
      } else {
        console.log('⚠️ アクティブなmasterContextが見つかりません')
      }
    } catch (error) {
      console.error('❌ masterContext取得エラー:', error)
    }

    // 2. masterContextが取得できない場合、従来のplanコレクションから取得
    if (!planData) {
      console.log('🔄 従来のplanコレクションから取得を試行...')
      
      try {
        const planDoc = await adminDb
          .collection('users')
          .doc(userId)
          .collection('plans')
          .orderBy('createdAt', 'desc')
          .limit(1)
          .get()

        if (!planDoc.empty) {
          const plan = planDoc.docs[0].data()
          planData = {
            planInfo: {
              brandName: plan.brandName || '未設定',
              targetAudience: plan.targetAudience || '未設定',
              strategy: plan.strategy || '未設定',
              focusProducts: plan.focusProducts || '未設定',
              kpi: plan.kpi || '未設定',
              goalCategory: plan.goalCategory || '未設定',
              currentFollowers: plan.currentFollowers || 0,
              followerGain: plan.followerGain || 0,
              planPeriod: plan.planPeriod || '1ヶ月'
            },
            postingSettings: {
              monthlyGoal: plan.postingSimulation?.monthlyGoal || 0,
              formatDistribution: {
                feed: 40,
                reel: 35,
                story: 25
              },
              postsPerWeek: {
                feed: plan.postingSimulation?.monthlyGoal ? Math.round(plan.postingSimulation.monthlyGoal * 0.4 / 4.33) : 0,
                reel: plan.postingSimulation?.monthlyGoal ? Math.round(plan.postingSimulation.monthlyGoal * 0.35 / 4.33) : 0,
                story: plan.postingSimulation?.monthlyGoal ? Math.round(plan.postingSimulation.monthlyGoal * 0.25 / 4.33) : 0
              }
            },
            simulation: plan.postingSimulation || null,
            aiStrategy: null,
            contextId: null,
            createdAt: plan.createdAt?.toISOString(),
            updatedAt: plan.updatedAt?.toISOString()
          }
          
          console.log('✅ 従来のplanデータ取得成功')
        }
      } catch (error) {
        console.error('❌ 従来のplanデータ取得エラー:', error)
      }
    }

    // 3. データがない場合はデフォルト値を返す
    if (!planData) {
      console.log('📋 デフォルトプランデータを生成中...')
      planData = {
        planInfo: {
          brandName: '未設定',
          targetAudience: '未設定',
          strategy: '未設定',
          focusProducts: '未設定',
          kpi: '未設定',
          goalCategory: '未設定',
          currentFollowers: 0,
          followerGain: 0,
          planPeriod: '1ヶ月'
        },
        postingSettings: {
          monthlyGoal: 0,
          formatDistribution: {
            feed: 40,
            reel: 35,
            story: 25
          },
          postsPerWeek: {
            feed: 0,
            reel: 0,
            story: 0
          }
        },
        simulation: null,
        aiStrategy: null,
        contextId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    }

    console.log('✅ 統一プランデータ取得成功:', {
      hasPlanInfo: !!planData.planInfo,
      hasPostingSettings: !!planData.postingSettings,
      contextId: planData.contextId
    })

    return NextResponse.json({
      success: true,
      data: planData
    })

  } catch (error) {
    console.error('❌ 統一プランデータ取得エラー:', error)
    return NextResponse.json({ 
      success: false,
      error: 'プランデータの取得に失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}
