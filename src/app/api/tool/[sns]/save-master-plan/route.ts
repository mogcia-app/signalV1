import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { saveMasterPlanContext, logMasterContextAction } from '../../../../../../packages/firestore/masterContext'
import { SNSType, MasterPlanContext } from '../../../../../../packages/schemas/masterContext'

const VALID_SNS: SNSType[] = ['instagram', 'x', 'youtube', 'tiktok']

export async function POST(
  request: NextRequest,
  { params }: { params: { sns: string } }
) {
  try {
    console.log('💾 マスターコンテキスト保存リクエスト:', params.sns)

    // 認証確認
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Authorization required' }, { status: 401 })
    }

    const idToken = authHeader.split('Bearer ')[1]
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    // SNSバリデーション
    const sns = params.sns as SNSType
    if (!VALID_SNS.includes(sns)) {
      return NextResponse.json({ error: 'Invalid SNS type' }, { status: 400 })
    }

    // リクエストボディの解析
    const requestData = await request.json()
    const { aiSettings, planData, simulation, aiStrategy, selectedPostingPlan, recommendedSimulation } = requestData

    // 必須フィールドのバリデーション
    if (!planData || !aiStrategy) {
      return NextResponse.json({ 
        error: 'Missing required fields: planData, aiStrategy' 
      }, { status: 400 })
    }

    // マスターコンテキストを構築
    const masterContext: Omit<MasterPlanContext, 'id' | 'createdAt' | 'updatedAt'> = {
      userId,
      sns,
      status: 'active',
      version: 0, // saveMasterPlanContextで+1される
      aiSettings: aiSettings || {},
      planData,
      simulation: simulation || {},
      aiStrategy,
      extras: {
        selectedPostingPlan: selectedPostingPlan || 'user',
        recommendedSimulation: recommendedSimulation || null
      }
    }

    // 保存実行
    const contextId = await saveMasterPlanContext(masterContext)

    // 監査ログ記録
    await logMasterContextAction(userId, 'create_master_plan', contextId, {
      sns,
      planTitle: planData.goalName,
      hasSimulation: !!simulation
    })

    console.log('✅ マスターコンテキスト保存成功:', {
      userId,
      sns,
      contextId,
      planTitle: planData.goalName
    })

    return NextResponse.json({
      success: true,
      contextId,
      message: 'マスターコンテキストを保存しました'
    })

  } catch (error) {
    console.error('❌ マスターコンテキスト保存エラー:', error)
    return NextResponse.json(
      { 
        error: 'Failed to save master plan context',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
