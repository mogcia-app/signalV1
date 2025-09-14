import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase/admin'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// 基本投稿タイプ別のフォロワー獲得効率（ベースライン）
const BASE_FOLLOWER_GAIN_RATES = {
  reel: 3,    // リール1投稿で3フォロワー
  feed: 2,    // フィード1投稿で2フォロワー
  story: 1    // ストーリー1投稿で1フォロワー
} as const

// 期間マッピング
const PERIOD_MONTHS = {
  '1ヶ月': 1,
  '3ヶ月': 3,
  '6ヶ月': 6,
  '1年': 12
} as const

// フォロワー数による効率補正係数
const getFollowerEfficiency = (currentFollowers: number): number => {
  if (currentFollowers < 100) return 1.5      // 初期は伸びやすい
  if (currentFollowers < 1000) return 1.3     // 成長期
  if (currentFollowers < 5000) return 1.1     // 拡大期
  if (currentFollowers < 10000) return 1.0    // 標準
  if (currentFollowers < 50000) return 0.8    // 競争激化
  if (currentFollowers < 100000) return 0.6   // 大規模は難しい
  return 0.4                                   // 超大規模
}

// 業界別補正係数
const INDUSTRY_MULTIPLIERS = {
  beauty: { reel: 1.4, feed: 1.2, story: 1.3 },      // 美容・コスメ（視覚的）
  food: { reel: 1.5, feed: 1.3, story: 1.0 },        // グルメ・飲食（映える）
  fashion: { reel: 1.3, feed: 1.4, story: 1.2 },     // ファッション（トレンド）
  business: { reel: 0.7, feed: 1.2, story: 0.6 },    // ビジネス・教育（情報重視）
  lifestyle: { reel: 1.2, feed: 1.1, story: 1.1 },   // ライフスタイル（日常）
  travel: { reel: 1.4, feed: 1.3, story: 1.2 },      // 旅行・観光（体験）
  fitness: { reel: 1.3, feed: 1.0, story: 1.1 },     // フィットネス・健康
  tech: { reel: 0.8, feed: 1.1, story: 0.7 },        // IT・テクノロジー
  entertainment: { reel: 1.6, feed: 1.1, story: 1.0 }, // エンタメ・芸能
  other: { reel: 1.0, feed: 1.0, story: 1.0 }         // その他（標準）
} as const

// 目的別効果補正
const PURPOSE_EFFECTS = {
  awareness: { reach: 1.3, engagement: 0.9 },      // 認知拡大（リーチ重視）
  branding: { reach: 1.0, engagement: 1.4 },       // ブランディング（関係性重視）
  sales: { reach: 0.9, engagement: 1.2 },          // 売上向上（コンバージョン重視）
  community: { reach: 0.8, engagement: 1.5 },      // コミュニティ形成（深い関係）
  engagement: { reach: 0.9, engagement: 1.3 },     // エンゲージメント向上
  traffic: { reach: 1.1, engagement: 1.1 }         // ウェブサイト誘導
} as const

interface SimulationRequest {
  followerGain: number           // 目標フォロワー増加数
  currentFollowers: number       // 現在のフォロワー数
  planPeriod: keyof typeof PERIOD_MONTHS  // 期間
  goalCategory?: string          // KPIカテゴリ（その月の目標）
  strategyValues?: string[]      // 選択した戦略
  postCategories?: string[]      // 投稿カテゴリ
  hashtagStrategy?: string       // ハッシュタグ戦略
  referenceAccounts?: string     // 参考アカウント
}

interface SimulationResponse {
  success: boolean
  data: {
    // 基本計算結果
    targetGain: number
    months: number
    monthlyTarget: number
    weeklyTarget: number
    
    // 投稿計画
    postsPerWeek: {
      reel: number
      feed: number
      story: number
      total: number
    }
    monthlyPostCount: number
    
    // 達成期限
    targetDate: string
    
    // 評価・判定
    feasibilityLevel: 'very_realistic' | 'realistic' | 'moderate' | 'challenging' | 'too_high'
    feasibilityBadge: string
    workloadLevel: 'appropriate' | 'too_low' | 'too_high'
    
    // アドバイス
    mainAdvice: string
    workloadMessage: string
    improvementTips: string[]
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('=== Instagram Simulation API 開始 ===')
    
    // 認証確認
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const idToken = authHeader.slice(7)
    const decoded = await adminAuth.verifyIdToken(idToken)
    console.log('認証成功 - UID:', decoded.uid)
    
    // リクエストボディ取得
    const body: SimulationRequest = await request.json()
    console.log('シミュレーション入力:', body)
    
    const { 
      followerGain, 
      currentFollowers, 
      planPeriod, 
      goalCategory,
      strategyValues, 
      postCategories, 
      hashtagStrategy, 
      referenceAccounts 
    } = body
    
    // TODO: ユーザー情報からindustryとpurposeを取得する
    // 現在は一時的にデフォルト値を使用
    const industry = 'other' // ユーザーのAI設定から取得予定
    const purpose = 'awareness' // ユーザーのAI設定から取得予定
    
    if (!followerGain || !planPeriod) {
      return NextResponse.json({
        success: false,
        error: 'フォロワー増加数と期間は必須です'
      }, { status: 400 })
    }
    
    // === 新しい核心計算ロジック ===
    const months = PERIOD_MONTHS[planPeriod] || 1
    
    // 1. フォロワー数による効率補正を取得
    const followerEfficiency = getFollowerEfficiency(currentFollowers || 0)
    console.log(`フォロワー効率補正: ${followerEfficiency} (現在: ${currentFollowers}人)`)
    
    // 2. 業界別補正を取得
    const industryMultiplier = industry ? INDUSTRY_MULTIPLIERS[industry] : INDUSTRY_MULTIPLIERS.other
    console.log(`業界補正: ${industry}`, industryMultiplier)
    
    // 3. 目的別効果を取得
    const purposeEffect = purpose ? PURPOSE_EFFECTS[purpose] : { reach: 1.0, engagement: 1.0 }
    console.log(`目的効果: ${purpose}`, purposeEffect)
    
    // 4. 補正後の効率値を計算
    const adjustedRates = {
      reel: BASE_FOLLOWER_GAIN_RATES.reel * followerEfficiency * industryMultiplier.reel * purposeEffect.reach,
      feed: BASE_FOLLOWER_GAIN_RATES.feed * followerEfficiency * industryMultiplier.feed * purposeEffect.engagement,
      story: BASE_FOLLOWER_GAIN_RATES.story * followerEfficiency * industryMultiplier.story * purposeEffect.engagement
    }
    console.log('補正後効率値:', adjustedRates)
    
    // 5. 月間・週間目標を計算
    const monthlyTarget = Math.ceil(followerGain / months)
    const weeklyTarget = Math.ceil(monthlyTarget / 4)
    
    // 6. 補正後効率で投稿数を計算
    const reelsPerWeek = Math.max(1, Math.ceil(weeklyTarget / adjustedRates.reel))
    const feedPerWeek = Math.max(1, Math.ceil(weeklyTarget / adjustedRates.feed))
    const storyPerWeek = Math.max(1, Math.ceil(weeklyTarget / adjustedRates.story))
    const totalPostsPerWeek = reelsPerWeek + feedPerWeek + storyPerWeek
    const monthlyPostCount = totalPostsPerWeek * 4
    
    // 達成期限計算
    const targetDate = new Date()
    targetDate.setMonth(targetDate.getMonth() + months)
    const targetDateStr = targetDate.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'short', 
      day: 'numeric'
    })
    
    // === 改善された評価・判定ロジック ===
    let feasibilityLevel: 'very_realistic' | 'realistic' | 'moderate' | 'challenging' | 'too_high'
    let feasibilityBadge: string
    let mainAdvice: string
    
    // 現在のフォロワー数に基づく月間成長率を計算
    const totalGrowthRate = (followerGain / Math.max(currentFollowers, 1)) * 100
    const monthlyGrowthRate = totalGrowthRate / months // 月間成長率に変換
    const growthRate = monthlyGrowthRate // 判定には月間成長率を使用
    
    // フォロワー数規模別・期間別の5段階成長率閾値（月間）
    let veryRealisticThreshold: number
    let realisticThreshold: number
    let moderateThreshold: number
    let challengingThreshold: number
    
    // 期間による調整係数（長期ほど月間成長率は低くて現実的）
    let periodMultiplier: number
    if (months >= 12) {
      periodMultiplier = 0.6        // 1年：継続性重視、低成長でも価値
    } else if (months >= 6) {
      periodMultiplier = 0.8        // 6ヶ月：中期的視点
    } else if (months >= 3) {
      periodMultiplier = 0.9        // 3ヶ月：やや長期
    } else {
      periodMultiplier = 1.0        // 1ヶ月：短期集中
    }
    
    if (currentFollowers < 100) {
      veryRealisticThreshold = 5 * periodMultiplier     // 非常に現実的
      realisticThreshold = 15 * periodMultiplier        // 現実的
      moderateThreshold = 30 * periodMultiplier         // やや高め
      challengingThreshold = 60 * periodMultiplier      // 挑戦的
    } else if (currentFollowers < 500) {
      veryRealisticThreshold = 2 * periodMultiplier     // 非常に現実的
      realisticThreshold = 6 * periodMultiplier         // 現実的
      moderateThreshold = 15 * periodMultiplier         // やや高め
      challengingThreshold = 30 * periodMultiplier      // 挑戦的
    } else if (currentFollowers < 1000) {
      veryRealisticThreshold = 1 * periodMultiplier     // 非常に現実的
      realisticThreshold = 3 * periodMultiplier         // 現実的
      moderateThreshold = 8 * periodMultiplier          // やや高め
      challengingThreshold = 20 * periodMultiplier      // 挑戦的
    } else if (currentFollowers < 10000) {
      veryRealisticThreshold = 0.5 * periodMultiplier   // 非常に現実的
      realisticThreshold = 1.5 * periodMultiplier       // 現実的
      moderateThreshold = 4 * periodMultiplier          // やや高め
      challengingThreshold = 10 * periodMultiplier      // 挑戦的
    } else {
      veryRealisticThreshold = 0.2 * periodMultiplier   // 非常に現実的
      realisticThreshold = 0.8 * periodMultiplier       // 現実的
      moderateThreshold = 2 * periodMultiplier          // やや高め
      challengingThreshold = 5 * periodMultiplier       // 挑戦的
    }
    
    console.log(`総成長率: ${totalGrowthRate.toFixed(1)}% (${months}ヶ月), 月間成長率: ${monthlyGrowthRate.toFixed(1)}%, 閾値: 非常に現実的=${veryRealisticThreshold}%, 現実的=${realisticThreshold}%, やや高め=${moderateThreshold}%, 挑戦的=${challengingThreshold}%`)
    
    // アドバイスのバリエーション（20パターン）
    const adviceVariations = {
      very_realistic: [
        `🎯 月間${monthlyGrowthRate.toFixed(1)}%の成長は達成しやすい目標です！継続的な投稿で十分達成できる範囲です。`,
        `✨ 余裕を持って達成できる目標ですね。品質にこだわった投稿を心がけましょう。`,
        `🌟 無理のない現実的な目標設定です。着実に成長していけます。`,
        `💪 この調子なら確実に達成できます！投稿の一貫性を保ちましょう。`
      ],
      realistic: [
        `✅ 月間${monthlyGrowthRate.toFixed(1)}%の成長は現実的な目標です！継続的な投稿で十分達成可能です。`,
        `📈 適切な目標設定ですね。コンテンツの質を重視すれば達成可能です。`,
        `🎯 バランスの取れた目標です。定期的な投稿で着実に成長できます。`,
        `💡 現実的で健全な成長目標です。フォロワーとの関係構築を大切にしましょう。`,
        `🚀 達成可能な範囲です。エンゲージメントを意識した投稿を続けましょう。`
      ],
      moderate: [
        `💡 月間${monthlyGrowthRate.toFixed(1)}%の成長はやや高めですが、戦略的な投稿とエンゲージメント向上で達成可能です。`,
        `⚡ 少し背伸びした目標ですが、質の高いコンテンツで達成を目指しましょう。`,
        `🎯 挑戦的な目標ですね。トレンドを意識した投稿が効果的です。`,
        `📊 やや高めの目標ですが、分析と改善を繰り返せば達成可能です。`,
        `🔥 意欲的な目標設定！ハッシュタグ戦略を強化して挑戦しましょう。`,
        `💪 頑張れば達成できる範囲です。投稿タイミングも意識してみましょう。`
      ],
      challenging: [
        `🔥 月間${monthlyGrowthRate.toFixed(1)}%の成長は挑戦的な目標です。高品質なコンテンツ + 有料施策の組み合わせが必要です。`,
        `🚨 高い目標ですね。インフルエンサーとのコラボも検討してみましょう。`,
        `💰 達成には戦略的な施策が必要です。プロモーション投稿も視野に入れましょう。`,
        `🎪 野心的な目標！キャンペーンやコンテストの企画が効果的かもしれません。`,
        `⚡ かなりチャレンジングです。複数のSNSとの連携も考えてみましょう。`,
        `🔥 高い目標に挑戦！バズるコンテンツの研究と実践が重要になります。`
      ],
      too_high: [
        `⚠️ 月間${monthlyGrowthRate.toFixed(1)}%の成長は非現実的な目標です。広告やインフルエンサーコラボなど、大規模な有料施策が必須です。`,
        `🚨 目標が高すぎる可能性があります。期間を延ばすか、広告予算の確保を検討してください。`,
        `💭 理想的ですが現実的ではありません。段階的な目標設定を検討しましょう。`,
        `📉 目標を下げるか、期間を延長することをお勧めします。`,
        `🎯 野心的すぎる目標です。まずは半分の数値から始めてみませんか？`
      ]
    };

    if (growthRate > challengingThreshold) {
      feasibilityLevel = 'too_high'
      feasibilityBadge = '高すぎる'
      const variations = adviceVariations.too_high;
      mainAdvice = variations[Math.floor(Math.random() * variations.length)];
    } else if (growthRate > moderateThreshold) {
      feasibilityLevel = 'challenging'
      feasibilityBadge = '挑戦的'
      const variations = adviceVariations.challenging;
      mainAdvice = variations[Math.floor(Math.random() * variations.length)];
    } else if (growthRate > realisticThreshold) {
      feasibilityLevel = 'moderate'
      feasibilityBadge = 'やや高め'
      const variations = adviceVariations.moderate;
      mainAdvice = variations[Math.floor(Math.random() * variations.length)];
    } else if (growthRate > veryRealisticThreshold) {
      feasibilityLevel = 'realistic'
      feasibilityBadge = '現実的'
      const variations = adviceVariations.realistic;
      mainAdvice = variations[Math.floor(Math.random() * variations.length)];
    } else {
      feasibilityLevel = 'very_realistic'
      feasibilityBadge = '達成しやすい'
      const variations = adviceVariations.very_realistic;
      mainAdvice = variations[Math.floor(Math.random() * variations.length)];
    }
    
    // 業界別アドバイス関数
    function getIndustryAdvice(industry: keyof typeof INDUSTRY_MULTIPLIERS): string {
      const advice = {
        beauty: 'ビフォーアフターやメイク動画が効果的です。',
        food: '美味しそうな映像と音にこだわりましょう。',
        fashion: 'トレンドを取り入れたスタイリング動画を。',
        business: '実用的な情報とケーススタディを重視してください。',
        lifestyle: '日常の一コマを魅力的に切り取りましょう。',
        travel: '美しい風景と体験談をストーリー仕立てで。',
        fitness: '変化の過程と具体的なメソッドを見せましょう。',
        tech: '分かりやすい解説とデモンストレーションを。',
        entertainment: 'トレンドに敏感に、エンタメ性を重視して。',
        other: ''
      }
      return advice[industry] || ''
    }
    
    // 目的別アドバイス関数
    function getPurposeAdvice(purpose: keyof typeof PURPOSE_EFFECTS): string {
      const advice = {
        awareness: 'リーチを広げるため、トレンドハッシュタグを活用しましょう。',
        branding: 'ブランドの世界観を一貫して表現することが重要です。',
        sales: 'CTAを明確にし、プロフィールへの誘導を意識してください。',
        community: 'コメント返信とストーリーでの交流を大切にしましょう。',
        engagement: '質問や投票機能を使って、フォロワーとの対話を促進してください。',
        traffic: 'リンクスティッカーや「リンクは bio に」を効果的に使いましょう。'
      }
      return advice[purpose] || ''
    }
    
    // 投稿負荷評価
    let workloadLevel: 'appropriate' | 'too_low' | 'too_high'
    let workloadMessage: string
    
    if (monthlyPostCount > 60) {
      workloadLevel = 'too_high'
      workloadMessage = '💦 投稿量が多すぎる可能性があります'
    } else if (monthlyPostCount < 10) {
      workloadLevel = 'too_low' 
      workloadMessage = '📉 投稿頻度が低すぎるかもしれません'
    } else {
      workloadLevel = 'appropriate'
      workloadMessage = '✅ 投稿量は適正です！'
    }
    
    // === 改善提案生成（業界・目的・フォロワー数を考慮）===
    const improvementTips: string[] = []
    
    // 基本的な入力不足チェック
    if (!strategyValues?.length) {
      improvementTips.push('✅ 施策を選択すると、より具体的な戦略が立てられます')
    }
    if (!postCategories?.length) {
      improvementTips.push('✅ 投稿カテゴリを選ぶと、コンテンツ計画が明確になります')
    }
    
    // フォロワー数規模別の提案
    if (currentFollowers < 100) {
      improvementTips.push('🌱 初期段階では、プロフィールの最適化と一貫性のあるコンテンツ投稿を重視しましょう')
      improvementTips.push('👥 友人や知人への積極的なシェア依頼も効果的です')
    } else if (currentFollowers < 1000) {
      improvementTips.push('📈 成長期には、エンゲージメント率の維持が重要です')
      improvementTips.push('🎯 ニッチなハッシュタグで確実にリーチしましょう')
    } else if (currentFollowers >= 10000) {
      improvementTips.push('🔥 大規模アカウントでは、コンテンツの質とブランディングが成長の鍵です')
      improvementTips.push('🤝 他のインフルエンサーとのコラボレーションを検討しましょう')
    }
    
    // 業界別の具体的提案（現在はotherで固定のためコメントアウト）
    // TODO: ユーザーのAI設定から実際のindustryを取得後に有効化
    /*
    if (industry && industry === 'beauty') {
      improvementTips.push('💄 トレンドメイクやスキンケアルーティンの投稿が効果的です')
    } else if (industry && industry === 'food') {
      improvementTips.push('🍽️ レシピ動画や調理過程のタイムラプスが人気です')
    } else if (industry && industry === 'business') {
      improvementTips.push('📊 データや実績を可視化したインフォグラフィックを活用しましょう')
    }
    */
    
    // 成長率が高い場合の追加提案
    if (feasibilityLevel === 'too_high') {
      improvementTips.push('💰 Instagram広告やプロモーション投稿の予算確保を検討してください')
      improvementTips.push('🎪 キャンペーンやコンテストで一気に認知度を上げる施策も有効です')
    }
    
    // ハッシュタグとアカウント分析の提案
    if (!hashtagStrategy || hashtagStrategy.length < 10) {
      improvementTips.push('🏷️ 業界特化ハッシュタグとトレンドハッシュタグを組み合わせましょう')
    }
    if (!referenceAccounts || referenceAccounts.length < 5) {
      improvementTips.push('🔍 同業界の成功アカウントを分析し、投稿パターンを研究しましょう')
    }
    
    // === レスポンス構築 ===
    const response: SimulationResponse = {
      success: true,
      data: {
        targetGain: followerGain,
        months,
        monthlyTarget,
        weeklyTarget,
        postsPerWeek: {
          reel: reelsPerWeek,
          feed: feedPerWeek,
          story: storyPerWeek,
          total: totalPostsPerWeek
        },
        monthlyPostCount,
        targetDate: targetDateStr,
        feasibilityLevel,
        feasibilityBadge,
        workloadLevel,
        mainAdvice,
        workloadMessage,
        improvementTips
      }
    }
    
    console.log('シミュレーション結果:', response.data)
    return NextResponse.json(response)
    
  } catch (error: any) {
    console.error('=== Simulation API エラー ===', error)
    return NextResponse.json({
      success: false,
      error: 'シミュレーション処理に失敗しました',
      details: error.message
    }, { status: 500 })
  }
}
