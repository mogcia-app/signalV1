import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  try {
    // 認証チェック
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)
    const userId = decodedToken.uid

    // クエリパラメータから月を取得
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month')
    
    if (!month) {
      return NextResponse.json({ error: '月の指定が必要です' }, { status: 400 })
    }

    // 月の開始日と終了日を計算
    const [year, monthNum] = month.split('-')
    const startDate = new Date(parseInt(year), parseInt(monthNum) - 1, 1)
    const endDate = new Date(parseInt(year), parseInt(monthNum), 0, 23, 59, 59)

    console.log('📊 分析記録件数チェック:', { userId, month, startDate, endDate })

    // 投稿分析記録の件数を取得
    const analysisQuery = await adminDb
      .collection('users')
      .doc(userId)
      .collection('analysis')
      .where('createdAt', '>=', startDate)
      .where('createdAt', '<=', endDate)
      .get()

    const analysisCount = analysisQuery.size

    // レポート生成に必要な最小件数
    const minRequiredCount = 10
    const canGenerateReport = analysisCount >= minRequiredCount

    // データの詳細情報
    const analysisData = analysisQuery.docs.map(doc => ({
      id: doc.id,
      createdAt: doc.data().createdAt,
      postType: doc.data().postType,
      engagement: doc.data().engagement
    }))

    console.log('📈 分析記録結果:', { 
      analysisCount, 
      canGenerateReport, 
      minRequiredCount,
      dataCount: analysisData.length 
    })

    return NextResponse.json({
      success: true,
      data: {
        analysisCount,
        canGenerateReport,
        minRequiredCount,
        month,
        analysisData: analysisData.slice(0, 5), // 最新5件のみ返す
        message: canGenerateReport 
          ? `分析記録が${analysisCount}件あります。レポートを生成できます。`
          : `分析記録が${analysisCount}件です。${minRequiredCount}件以上必要です。`
      }
    })

  } catch (error) {
    console.error('分析記録件数取得エラー:', error)
    return NextResponse.json({ 
      error: '分析記録の取得に失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}
