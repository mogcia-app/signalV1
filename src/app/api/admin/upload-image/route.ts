import { NextRequest, NextResponse } from 'next/server'
import { adminAuth, adminDb, adminStorage } from '@/lib/firebase/admin'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    // 管理者認証チェック
    const authHeader = request.headers.get('Authorization')
    if (authHeader) {
      const idToken = authHeader.replace('Bearer ', '')
      try {
        const decodedToken = await adminAuth.verifyIdToken(idToken)
        if (decodedToken.role !== 'admin') {
          return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
        }
      } catch (error) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
      }
    }

    const formData = await request.formData()
    const file = formData.get('image') as File
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // ファイルサイズチェック（5MB制限）
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large (max 5MB)' }, { status: 400 })
    }

    // ファイルタイプチェック
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Only image files are allowed' }, { status: 400 })
    }

    // ガイド画像用のファイル名
    const fileName = `guides/guide-${Date.now()}-${file.name}`
    const fileBuffer = await file.arrayBuffer()
    
    console.log('アップロード開始:', fileName)
    
    try {
      // Firebase Storageにアップロード
      const bucketName = `${process.env.FIREBASE_PROJECT_ID}.firebasestorage.app`
      const bucket = adminStorage.bucket(bucketName)
      
      console.log('Firebase Storage使用:', bucketName)
      console.log('プロジェクトID:', process.env.FIREBASE_PROJECT_ID)
      
      // バケットの存在確認
      try {
        const [exists] = await bucket.exists()
        console.log('バケット存在確認:', exists)
        if (!exists) {
          throw new Error(`バケット ${bucketName} が存在しません`)
        }
      } catch (bucketError) {
        console.log('バケット確認エラー:', bucketError)
        throw bucketError
      }
      
      const fileUpload = bucket.file(fileName)
      await fileUpload.save(Buffer.from(fileBuffer), {
        metadata: {
          contentType: file.type,
        },
      })

      console.log('Firebase Storage保存完了:', fileName)

      // 公開URLを取得
      await fileUpload.makePublic()
      const publicUrl = `https://storage.googleapis.com/${bucket.name}/${fileName}`
      
      console.log('Firebase Storage公開URL生成:', publicUrl)
      
      return NextResponse.json({
        success: true,
        url: publicUrl,
        fileName: fileName,
        storage: 'firebase'
      })
      
    } catch (firebaseError) {
      console.log('Firebase Storage失敗、ローカル保存に切り替え:', firebaseError)
      
      // Firebase Storageが失敗した場合はローカルファイルシステムを使用
      const localFileName = `guide-${Date.now()}-${file.name}`
      const uploadDir = join(process.cwd(), 'public', 'uploads', 'guides')
      const filePath = join(uploadDir, localFileName)
      
      // ディレクトリが存在しない場合は作成
      try {
        await mkdir(uploadDir, { recursive: true })
      } catch (mkdirError) {
        // ディレクトリが既に存在する場合は無視
      }
      
      // ファイルを保存
      await writeFile(filePath, Buffer.from(fileBuffer))
      
      const publicUrl = `/uploads/guides/${localFileName}`
      
      console.log('ローカル保存完了:', publicUrl)
      
      return NextResponse.json({
        success: true,
        url: publicUrl,
        fileName: localFileName,
        storage: 'local'
      })
    }

  } catch (error) {
    console.error('画像アップロードエラー:', error)
    return NextResponse.json(
      { error: '画像のアップロードに失敗しました' },
      { status: 500 }
    )
  }
}
