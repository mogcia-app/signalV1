import { NextRequest, NextResponse } from 'next/server'
// Admin SDK を使うので Node ランタイムを明示
export const runtime = "nodejs"
// キャッシュさせない
export const dynamic = "force-dynamic"
import { adminAuth, adminDb } from '@/lib/firebase/admin'
import { requireAdmin } from '@/lib/auth/requireAdmin'

export async function GET(request: NextRequest) {
  try {
    // 認証チェック
          const authResult = await requireAdmin(request)
      if (authResult.error) {
        if (authResult.error === 'missing_token') {
          return NextResponse.json({ error: '認証トークンが必要です' }, { status: 401 })
        }
        if (authResult.error === 'forbidden') {
          return NextResponse.json({ error: '管理者権限が必要です' }, { status: 403 })
        }
        return NextResponse.json({ error: '認証エラー' }, { status: 401 })
      }
      
      // 認証成功
      const { uid } = authResult

    // 現在のマニュアル内容を取得
    const manualDoc = await adminDb.collection('manuals').doc('sales-manual').get()
    
    if (!manualDoc.exists) {
      // 初期データが存在しない場合はデフォルト値を返す
      const defaultManual = {
        salesProcess: [
          {
            step: 1,
            title: 'リード獲得',
            description: 'ターゲット企業へのアプローチと初期接触',
            details: [
              'LinkedInでの企業リサーチ',
              '業界イベントでのネットワーキング',
              '既存顧客からの紹介',
              'ウェブサイトからの問い合わせ'
            ]
          },
          {
            step: 2,
            title: '初期ヒアリング',
            description: '顧客の課題とニーズの把握',
            details: [
              '30分の無料相談セッション',
              '現在のSNS運用状況の確認',
              '目標とKPIの設定',
              '予算感の確認'
            ]
          },
          {
            step: 3,
            title: '提案書作成',
            description: '顧客の課題に合わせたソリューション提案',
            details: [
              '現状分析レポート',
              '改善提案とロードマップ',
              '投資対効果の算出',
              '導入スケジュールの提示'
            ]
          },
          {
            step: 4,
            title: '商談・クロージング',
            description: '最終的な契約締結',
            details: [
              'デモンストレーション',
              '価格交渉',
              '契約条件の調整',
              '決裁者への最終プレゼン'
            ]
          }
        ],
        salesScripts: [
          {
            situation: '初回電話',
            script: '「こんにちは、Signalの[名前]と申します。御社のSNS運用でお困りのことはございませんか？」',
            tips: '相手の時間を尊重し、短時間で価値を伝える'
          },
          {
            situation: '課題の深掘り',
            script: '「現在のSNS運用で最も課題に感じている点は何でしょうか？」',
            tips: 'オープンクエスチョンで相手の本音を引き出す'
          },
          {
            situation: '価格の質問',
            script: '「御社のSNS運用の規模感と、期待される効果を教えていただけますか？」',
            tips: '価格ではなく価値に焦点を当てる'
          },
          {
            situation: '競合との比較',
            script: '「他社のツールと比較して、Signalの独自性は[具体的な機能]にあります」',
            tips: '競合の悪口ではなく、自社の強みを具体的に説明'
          }
        ],
        faqs: [
          {
            question: '導入期間はどのくらいかかりますか？',
            answer: '基本的な設定は1週間以内で完了し、本格運用開始まで2-3週間程度です。'
          },
          {
            question: 'サポート体制はどうなっていますか？',
            answer: '専任のカスタマーサクセスマネージャーがつき、導入から運用まで一貫してサポートいたします。'
          },
          {
            question: '既存のツールとの連携は可能ですか？',
            answer: 'APIを通じて主要なSNS管理ツールとの連携が可能です。詳細は個別にご相談ください。'
          },
          {
            question: '解約時のデータ移行はどうなりますか？',
            answer: '契約終了後30日以内であれば、データのエクスポートをサポートいたします。'
          }
        ],
        lastUpdated: new Date().toISOString(),
        updatedBy: authResult.uid
      }

      return NextResponse.json({ manual: defaultManual })
    }

    const manualData = manualDoc.data()
    return NextResponse.json({ manual: manualData })

  } catch (error) {
    console.error('マニュアル取得エラー:', error)
    return NextResponse.json(
      { error: 'マニュアルの取得に失敗しました' },
      { status: 500 }
    )
  }
}
