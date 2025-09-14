import { NextRequest } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminDb } from '@/lib/firebase/admin'
import { handleAdminRequest, ValidationError } from '@/lib/errors'

export async function POST(request: NextRequest) {
  return handleAdminRequest(request, async (user) => {
    const body = await request.json()
    const { salesProcess, salesScripts, faqs } = body

    // バリデーション
    if (!salesProcess || !salesScripts || !faqs) {
      throw new ValidationError('必要なデータが不足しています')
    }

    // マニュアルを更新
    const manualData = {
      salesProcess,
      salesScripts,
      faqs,
      templates: body.templates || [], // 追加
      templateCategories: body.templateCategories || [], // 追加
      lastUpdated: new Date().toISOString(),
      updatedBy: user.uid
    }

    await adminDb.collection('manuals').doc('sales-manual').set(manualData, { merge: true })

    // 監査ログに記録
    await adminDb.collection('audit_logs').add({
      action: 'manual_updated',
      details: {
        manualType: 'sales-manual',
        updatedBy: user.uid,
        timestamp: new Date()
      },
      performedBy: user.uid,
      timestamp: new Date()
    })

    return { 
      success: true, 
      message: 'マニュアルが正常に更新されました',
      manual: manualData
    }
  })
}
