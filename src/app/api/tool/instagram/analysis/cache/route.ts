import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

// 分析結果のキャッシュを取得
export async function GET(req: NextRequest) {
  console.log('🚀 GET /api/tool/instagram/analysis/cache が呼ばれました')
  
  try {
    // Authorization header の取得
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)

    // クエリパラメータの取得
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month') || getCurrentMonth()
    
    // キャッシュされた分析結果を取得
    const cachedResult = await getCachedAnalysis(decodedToken.uid, month)
    
    if (cachedResult) {
      console.log('✅ キャッシュされた分析結果を取得')
      return NextResponse.json({ 
        success: true, 
        data: cachedResult,
        cached: true
      })
    } else {
      console.log('❌ キャッシュされた分析結果が見つかりません')
      return NextResponse.json({ 
        success: false, 
        error: 'キャッシュされた分析結果が見つかりません' 
      }, { status: 404 })
    }

  } catch (e: any) {
    console.error('GET error:', e)
    return NextResponse.json({ success: false, error: e?.message ?? 'GET failed' }, { status: 500 })
  }
}

// 分析結果のキャッシュをクリア
export async function DELETE(req: NextRequest) {
  console.log('🚀 DELETE /api/tool/instagram/analysis/cache が呼ばれました')
  
  try {
    // Authorization header の取得
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)

    // クエリパラメータの取得
    const { searchParams } = new URL(req.url)
    const month = searchParams.get('month')
    
    // キャッシュをクリア
    await clearCachedAnalysis(decodedToken.uid, month)
    
    console.log('✅ 分析結果のキャッシュをクリアしました')
    return NextResponse.json({ 
      success: true, 
      message: 'キャッシュがクリアされました' 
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

// キャッシュされた分析結果を取得
async function getCachedAnalysis(userId: string, month: string) {
  try {
    const userRef = adminDb.collection('users').doc(userId)
    const userDoc = await userRef.get()
    
    if (!userDoc.exists) {
      return null
    }

    const userData = userDoc.data()
    const analysisData = userData?.analysisData
    
    if (!analysisData || !analysisData.monthlyAnalysis || !analysisData.monthlyAnalysis[month]) {
      return null
    }

    const cachedResult = analysisData.monthlyAnalysis[month]
    const cacheAge = new Date().getTime() - new Date(cachedResult.analyzedAt).getTime()
    const maxCacheAge = 24 * 60 * 60 * 1000 // 24時間

    // キャッシュが古い場合は無効とする
    if (cacheAge > maxCacheAge) {
      console.log('キャッシュが古いため無効とします')
      return null
    }

    return cachedResult
  } catch (error) {
    console.error('キャッシュ取得エラー:', error)
    return null
  }
}

// キャッシュされた分析結果をクリア
async function clearCachedAnalysis(userId: string, month?: string) {
  try {
    const userRef = adminDb.collection('users').doc(userId)
    
    if (month) {
      // 特定の月のキャッシュをクリア
      await userRef.update({
        [`analysisData.monthlyAnalysis.${month}`]: adminDb.FieldValue.delete()
      })
    } else {
      // 全てのキャッシュをクリア
      await userRef.update({
        analysisData: adminDb.FieldValue.delete()
      })
    }
  } catch (error) {
    console.error('キャッシュクリアエラー:', error)
    throw error
  }
}
