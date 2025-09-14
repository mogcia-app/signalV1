import { NextRequest, NextResponse } from 'next/server'
import { AIPromptSystem } from '../../../../../../../packages/ai/promptSystem'

// AI出力フォールバック用のスケジュール生成
function generateAIFallbackSchedule(planData: any, postingSettings: any) {
  const totalDays = 31
  
  // 業界を判定（planDataから）
  const businessType = inferBusinessType(planData)
  
  // 業界別のテンプレートを生成
  const templates = generateBusinessTemplates(businessType)
  
  return {
    story: Array.from({ length: totalDays }, (_, i) => {
      const contentIndex = i % templates.story.length
      const content = templates.story[contentIndex]
      return {
        day: i + 1,
        content,
        hashtags: generateBusinessHashtags(businessType, 'story'),
        expectedKPI: '-',
        status: 'planned',
        timing: '09:00',
        purpose: inferContentPurpose(content)
      }
    }),
    feed: Array.from({ length: totalDays }, (_, i) => {
      const contentIndex = i % templates.feed.length
      const content = templates.feed[contentIndex]
      return {
        day: i + 1,
        content,
        hashtags: generateBusinessHashtags(businessType, 'feed'),
        expectedKPI: '-',
        status: 'planned',
        timing: '12:00',
        purpose: inferContentPurpose(content)
      }
    }),
    reel: Array.from({ length: totalDays }, (_, i) => {
      const contentIndex = i % templates.reel.length
      const content = templates.reel[contentIndex]
      return {
        day: i + 1,
        content,
        hashtags: generateBusinessHashtags(businessType, 'reel'),
        expectedKPI: '-',
        status: 'planned',
        timing: '18:00',
        purpose: inferContentPurpose(content)
      }
    })
  }
}

// 業界を判定
function inferBusinessType(planData: any): string {
  const brandName = planData?.planInfo?.brandName?.toLowerCase() || ''
  const targetAudience = planData?.planInfo?.targetAudience?.toLowerCase() || ''
  const strategy = planData?.planInfo?.strategy?.toLowerCase() || ''
  
  const text = `${brandName} ${targetAudience} ${strategy}`
  
  // 業界判定ロジック
  if (text.includes('コーヒー') || text.includes('カフェ') || text.includes('ドリンク')) {
    return 'コーヒー・カフェ'
  }
  if (text.includes('美容') || text.includes('コスメ') || text.includes('スキンケア') || text.includes('メイク')) {
    return '美容・コスメ'
  }
  if (text.includes('ファッション') || text.includes('服') || text.includes('コーデ') || text.includes('スタイル')) {
    return 'ファッション'
  }
  if (text.includes('料理') || text.includes('レシピ') || text.includes('フード') || text.includes('食べ物')) {
    return '料理・レシピ'
  }
  if (text.includes('旅行') || text.includes('観光') || text.includes('ホテル') || text.includes('旅')) {
    return '旅行・観光'
  }
  if (text.includes('教育') || text.includes('学習') || text.includes('講座') || text.includes('スクール')) {
    return '教育・学習'
  }
  if (text.includes('健康') || text.includes('フィットネス') || text.includes('ヨガ') || text.includes('ジム')) {
    return '健康・フィットネス'
  }
  if (text.includes('テック') || text.includes('IT') || text.includes('アプリ') || text.includes('ソフトウェア')) {
    return 'テクノロジー'
  }
  
  return 'デフォルト'
}

// 業界別テンプレート生成
function generateBusinessTemplates(businessType: string) {
  const templates = {
    'コーヒー・カフェ': {
      story: ['朝のコーヒータイム', '商品紹介', 'ライフスタイル', 'カフェ雰囲気', 'ドリンク'],
      feed: ['新商品紹介', 'ハウツー記事', 'お客様の声', 'キャンペーン告知', '豆の知識'],
      reel: ['コーヒー淹れ方', '商品レビュー', 'ライフスタイル', 'Q&A', 'トレンド', 'ラテアート']
    },
    '美容・コスメ': {
      story: ['今日のメイク', 'スキンケア', 'お気に入り', '美容ネタ', 'ライフスタイル'],
      feed: ['新商品紹介', 'メイクハウツー', 'お客様の声', 'キャンペーン告知', '美容情報'],
      reel: ['メイク手順', 'スキンケア', 'アイテム使い方', 'Q&A', 'トレンド', 'ビフォーアフター']
    },
    'ファッション': {
      story: ['今日のコーデ', 'お気に入り', 'スタイリング', '季節ファッション', 'ライフスタイル'],
      feed: ['新商品紹介', 'コーデ術', 'お客様の声', 'キャンペーン告知', 'ファッション情報'],
      reel: ['コーデ術', '着こなし', 'スタイリング', 'Q&A', 'トレンド', 'ファッション動画']
    },
    '料理・レシピ': {
      story: ['今日のごはん', 'レシピ', '調理中', 'お気に入り', 'ライフスタイル'],
      feed: ['新レシピ紹介', 'ハウツー記事', 'お客様の声', 'キャンペーン告知', '料理情報'],
      reel: ['レシピ作り方', '調理コツ', '盛り付け', 'Q&A', 'トレンド', '料理動画']
    },
    '旅行・観光': {
      story: ['今日の旅先', 'おすすめ', '旅の思い出', '現地様子', 'ライフスタイル'],
      feed: ['新スポット紹介', '旅行ハウツー', 'お客様の声', 'キャンペーン告知', '旅行情報'],
      reel: ['現地様子', 'おすすめ', '旅の準備', 'Q&A', 'トレンド', '旅行動画']
    },
    '教育・学習': {
      story: ['今日の学習', '知識共有', 'お気に入り', '学習ネタ', 'ライフスタイル'],
      feed: ['新講座紹介', '学習ハウツー', 'お客様の声', 'キャンペーン告知', '教育情報'],
      reel: ['学習方法', '知識解説', 'Q&A', 'トレンド', '教育動画', 'スキルアップ']
    },
    '健康・フィットネス': {
      story: ['今日の運動', '健康管理', 'お気に入り', 'フィットネス', 'ライフスタイル'],
      feed: ['新プログラム紹介', '健康ハウツー', 'お客様の声', 'キャンペーン告知', '健康情報'],
      reel: ['エクササイズ', '健康管理', 'Q&A', 'トレンド', 'フィットネス動画', 'ワークアウト']
    },
    'テクノロジー': {
      story: ['今日のテック', '技術紹介', 'お気に入り', 'ITネタ', 'ライフスタイル'],
      feed: ['新サービス紹介', '技術ハウツー', 'お客様の声', 'キャンペーン告知', 'テック情報'],
      reel: ['技術解説', '使い方', 'Q&A', 'トレンド', 'テック動画', 'デモ']
    },
    'デフォルト': {
      story: ['今日の出来事', 'お気に入り', '小さな発見', '日常', 'ハイライト'],
      feed: ['新商品・サービス紹介', 'ハウツー記事', 'お客様の声', 'キャンペーン告知', '情報発信'],
      reel: ['ハウツー', 'レビュー', 'ライフスタイル', 'Q&A', 'トレンド', '今日のハイライト']
    }
  }
  
  return templates[businessType as keyof typeof templates] || templates['デフォルト']
}

// 業界別ハッシュタグ生成
function generateBusinessHashtags(businessType: string, postType: string): string {
  const hashtags = {
    'コーヒー・カフェ': {
      story: ['#Signal', '#コーヒー', '#朝活', '#カフェ'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#コーヒー'],
      reel: ['#Signal', '#リール', '#コーヒー', '#ハウツー']
    },
    '美容・コスメ': {
      story: ['#Signal', '#美容', '#メイク', '#スキンケア'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#美容'],
      reel: ['#Signal', '#リール', '#美容', '#ハウツー']
    },
    'ファッション': {
      story: ['#Signal', '#ファッション', '#コーデ', '#スタイル'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#ファッション'],
      reel: ['#Signal', '#リール', '#ファッション', '#ハウツー']
    },
    '料理・レシピ': {
      story: ['#Signal', '#料理', '#レシピ', '#フード'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#料理'],
      reel: ['#Signal', '#リール', '#料理', '#ハウツー']
    },
    '旅行・観光': {
      story: ['#Signal', '#旅行', '#観光', '#旅'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#旅行'],
      reel: ['#Signal', '#リール', '#旅行', '#ハウツー']
    },
    '教育・学習': {
      story: ['#Signal', '#教育', '#学習', '#知識'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#教育'],
      reel: ['#Signal', '#リール', '#教育', '#ハウツー']
    },
    '健康・フィットネス': {
      story: ['#Signal', '#健康', '#フィットネス', '#運動'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#健康'],
      reel: ['#Signal', '#リール', '#健康', '#ハウツー']
    },
    'テクノロジー': {
      story: ['#Signal', '#テック', '#IT', '#技術'],
      feed: ['#Signal', '#新商品', '#ハウツー', '#テック'],
      reel: ['#Signal', '#リール', '#テック', '#ハウツー']
    },
    'デフォルト': {
      story: ['#Signal', '#日常', '#ライフスタイル'],
      feed: ['#Signal', '#情報発信', '#ハウツー'],
      reel: ['#Signal', '#リール', '#トレンド']
    }
  }
  
  const businessHashtags = hashtags[businessType as keyof typeof hashtags] || hashtags['デフォルト']
  return businessHashtags[postType as keyof typeof businessHashtags].join(' ')
}

// コンテンツの目的を推定
function inferContentPurpose(content: string): string {
  if (content.includes('商品') || content.includes('新商品')) return '商品紹介'
  if (content.includes('ハウツー') || content.includes('方法') || content.includes('やり方')) return '教育コンテンツ'
  if (content.includes('お客様') || content.includes('レビュー') || content.includes('声')) return '信頼構築'
  if (content.includes('キャンペーン') || content.includes('告知') || content.includes('イベント')) return 'プロモーション'
  return 'エンゲージメント'
}

export async function POST(request: NextRequest) {
  try {
    const { userId, planData, postingSettings } = await request.json()

    if (!userId || !planData) {
      return NextResponse.json(
        { success: false, error: 'userId and planData are required' },
        { status: 400 }
      )
    }

    console.log('🤖 BFF AIフォールバック生成開始:', { userId, businessType: inferBusinessType(planData) })

    // AI出力フォールバックでスケジュール生成
    const aiFallbackSchedule = generateAIFallbackSchedule(planData, postingSettings)

    console.log('✅ BFF AIフォールバック生成完了:', {
      story: aiFallbackSchedule.story.length,
      feed: aiFallbackSchedule.feed.length,
      reel: aiFallbackSchedule.reel.length
    })

    return NextResponse.json({
      success: true,
      data: aiFallbackSchedule
    })

  } catch (error) {
    console.error('❌ BFF AIフォールバック生成エラー:', error)
    return NextResponse.json(
      { success: false, error: 'AIフォールバック生成に失敗しました' },
      { status: 500 }
    )
  }
}
