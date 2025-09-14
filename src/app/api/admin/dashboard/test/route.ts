import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    console.log('=== テストAPI開始 ===')
    
    return NextResponse.json({ 
      success: true, 
      message: 'テストAPIが正常に動作しています',
      timestamp: new Date().toISOString()
    })
    
  } catch (error) {
    console.error('Test API error:', error)
    return NextResponse.json(
      { success: false, error: 'Test API failed' },
      { status: 500 }
    )
  }
}
