import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'
import { getActivePlanContext } from '../../../../../../packages/firestore/masterContext'
import { SNSType, ActivePlanResponse } from '../../../../../../packages/schemas/masterContext'

const VALID_SNS: SNSType[] = ['instagram', 'x', 'youtube', 'tiktok']

export async function GET(
  request: NextRequest,
  { params }: { params: { sns: string } }
) {
  try {
    console.log('🔍 アクティブプラン取得リクエスト:', params.sns)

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

    // アクティブプランを取得
    const activePlan = await getActivePlanContext(userId, sns)
    
    console.log('📋 アクティブプラン取得結果:', {
      userId,
      sns,
      hasActivePlan: !!activePlan,
      planId: activePlan?.id
    })

    const response: ActivePlanResponse = {
      activePlan
    }

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'no-store', // キャッシュなし（常に最新を取得）
        'ETag': activePlan ? `"${activePlan.id}-${activePlan.version}"` : '"none"'
      }
    })

  } catch (error) {
    console.error('❌ アクティブプラン取得エラー:', error)
    return NextResponse.json(
      { error: 'Failed to get active plan' },
      { status: 500 }
    )
  }
}
