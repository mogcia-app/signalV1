import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    // 認証チェック
    const authHeader = req.headers.get('authorization')
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: '認証が必要です' }, { status: 401 })
    }

    const idToken = authHeader.replace('Bearer ', '')
    const decodedToken = await adminAuth.verifyIdToken(idToken)

    const { format, data, month } = await req.json()

    if (!format || !data) {
      return NextResponse.json({ error: '必要なパラメータが不足しています' }, { status: 400 })
    }

    let result: Buffer

    switch (format) {
      case 'pdf':
        result = await generatePDF(data, month)
        break
      case 'csv':
        result = await generateCSV(data, month)
        break
      case 'image':
        result = await generateImage(data, month)
        break
      default:
        return NextResponse.json({ error: 'サポートされていない形式です' }, { status: 400 })
    }

    const contentType = format === 'pdf' ? 'application/pdf' : 
                       format === 'csv' ? 'text/csv' : 'image/png'

    return new NextResponse(result, {
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="instagram-report-${data.selectedMonth}.${format === 'image' ? 'png' : format}"`
      }
    })

  } catch (error) {
    console.error('エクスポートエラー:', error)
    return NextResponse.json({ 
      error: 'エクスポートに失敗しました', 
      details: error instanceof Error ? error.message : '不明なエラー'
    }, { status: 500 })
  }
}

// PDF生成関数
async function generatePDF(data: any, month: string): Promise<Buffer> {
  // ここでPDF生成ライブラリ（例：puppeteer, jsPDF）を使用
  // 現在はダミーのPDFを返す
  const pdfContent = `
    %PDF-1.4
    1 0 obj
    <<
    /Type /Catalog
    /Pages 2 0 R
    >>
    endobj
    
    2 0 obj
    <<
    /Type /Pages
    /Kids [3 0 R]
    /Count 1
    >>
    endobj
    
    3 0 obj
    <<
    /Type /Page
    /Parent 2 0 R
    /MediaBox [0 0 612 792]
    /Contents 4 0 R
    >>
    endobj
    
    4 0 obj
    <<
    /Length 44
    >>
    stream
    BT
    /F1 12 Tf
    100 700 Td
    (Instagram Monthly Report - ${month}) Tj
    ET
    endstream
    endobj
    
    xref
    0 5
    0000000000 65535 f 
    0000000009 00000 n 
    0000000058 00000 n 
    0000000115 00000 n 
    0000000204 00000 n 
    trailer
    <<
    /Size 5
    /Root 1 0 R
    >>
    startxref
    297
    %%EOF
  `
  
  return Buffer.from(pdfContent, 'utf-8')
}

// CSV生成関数
async function generateCSV(data: any, month: string): Promise<Buffer> {
  const csvContent = [
    '項目,値',
    `月,${month}`,
    `総投稿数,${data.totalPosts}`,
    `総いいね数,${data.totalLikes}`,
    `総コメント数,${data.totalComments}`,
    `総保存数,${data.totalSaves}`,
    `平均エンゲージメント率,${data.avgEngagementRate}`,
    `フォロワー数,${data.followers}`,
    `新規フォロワー,${data.newFollowers}`,
    `最適投稿時間,${data.bestTime}`,
    `人気投稿タイプ,${data.topPostType}`,
    `人気ハッシュタグ,${data.topHashtag}`
  ].join('\n')
  
  return Buffer.from(csvContent, 'utf-8')
}

// 画像生成関数
async function generateImage(data: any, month: string): Promise<Buffer> {
  // ここで画像生成ライブラリ（例：canvas, sharp）を使用
  // 現在はダミーのPNGを返す
  const pngHeader = Buffer.from([
    0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
    0x00, 0x00, 0x00, 0x0D, // IHDR chunk length
    0x49, 0x48, 0x44, 0x52, // IHDR
    0x00, 0x00, 0x00, 0x01, // width: 1
    0x00, 0x00, 0x00, 0x01, // height: 1
    0x08, 0x02, 0x00, 0x00, 0x00, // bit depth, color type, compression, filter, interlace
    0x90, 0x77, 0x53, 0xDE, // CRC
    0x00, 0x00, 0x00, 0x0C, // IDAT chunk length
    0x49, 0x44, 0x41, 0x54, // IDAT
    0x08, 0x99, 0x01, 0x01, 0x00, 0x00, 0xFF, 0xFF, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, // compressed data
    0xE2, 0x21, 0xBC, 0x33, // CRC
    0x00, 0x00, 0x00, 0x00, // IEND chunk length
    0x49, 0x45, 0x4E, 0x44, // IEND
    0xAE, 0x42, 0x60, 0x82  // CRC
  ])
  
  return pngHeader
}
