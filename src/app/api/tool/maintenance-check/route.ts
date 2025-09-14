import { NextRequest, NextResponse } from 'next/server'
import { adminDb } from '@/lib/firebase/admin'

export async function GET(request: NextRequest) {
  try {
    // 開発環境ではFirestore接続をスキップしてデフォルト値を返す
    if (process.env.NODE_ENV === 'development') {
      console.log('Development mode: Skipping Firestore connection for maintenance check')
      return NextResponse.json({ 
        maintenanceMode: false,
        message: null 
      })
    }

    // メンテナンスモードの設定を取得
    const maintenanceDoc = await adminDb.collection('system_settings').doc('maintenance').get()
    
    if (!maintenanceDoc.exists) {
      return NextResponse.json({ 
        maintenanceMode: false,
        message: null 
      })
    }

    const maintenanceData = maintenanceDoc.data()
    const isMaintenanceMode = maintenanceData?.enabled || false

    if (isMaintenanceMode) {
      return NextResponse.json({ 
        maintenanceMode: true,
        message: 'システムメンテナンス中です。しばらくお待ちください。',
        estimatedEndTime: maintenanceData?.estimatedEndTime || null
      })
    }

    return NextResponse.json({ 
      maintenanceMode: false,
      message: null 
    })
  } catch (error) {
    console.error('Error checking maintenance mode:', error)
    
    // DNS解決エラーの場合は開発環境として扱う
    if (error instanceof Error && error.message.includes('Name resolution failed')) {
      console.log('DNS resolution failed, treating as development mode')
      return NextResponse.json({ 
        maintenanceMode: false,
        message: null 
      })
    }
    
    return NextResponse.json({ 
      maintenanceMode: false,
      message: null 
    })
  }
}
