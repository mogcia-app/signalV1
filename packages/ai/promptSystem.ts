import { AIPromptContext, AIPromptInstruction } from './types';

// ============================================================================
// AIプロンプトシステム（最適化版）
// ============================================================================

export class AIPromptSystem {
  // ============================================================================
  // 定数
  // ============================================================================

  private static readonly MAX_TOKENS = {
    SCHEDULE_GENERATION: 2000,
    POST_GENERATION: 1500,
    STRATEGY_GENERATION: 1000
  } as const;

  // ============================================================================
  // システムプロンプト
  // ============================================================================

  private static readonly BASE_SYSTEM_PROMPT = `
あなたはInstagramマーケティングの専門家です。
高品質で一貫性のあるコンテンツを生成してください。

## 基本ルール
- 事業ジャンルに特化した内容
- ターゲット層に刺さるメッセージ
- ブランドの一貫性を保持
- 実用的で価値のある情報
- 必ずJSON形式で出力
`;

  // ============================================================================
  // 投稿テンプレート（トークン削減用）
  // ============================================================================

  // フィード投稿用テンプレート（最適化版）
  private static readonly FEED_TEMPLATES = {
    'コーヒー・カフェ': [
      '今日の一杯',
      'カフェタイム',
      'お気に入り豆'
    ],
    '美容・コスメ': [
      'スキンケア',
      'おすすめ',
      '美容ネタ'
    ],
    'ファッション': [
      '今日のコーデ',
      '季節ファッション',
      'お気に入り'
    ],
    '料理・レシピ': [
      '今日のごはん',
      '簡単レシピ',
      'お気に入り'
    ],
    '旅行・観光': [
      '今日の旅先',
      'おすすめ',
      '旅の思い出'
    ],
    'デフォルト': [
      '今日の出来事',
      'お気に入り',
      '小さな発見'
    ]
  };

  // リール投稿用テンプレート（最適化版）
  private static readonly REEL_TEMPLATES = {
    'コーヒー・カフェ': [
      'ラテアート',
      '豆の挽き方',
      'カフェ雰囲気'
    ],
    '美容・コスメ': [
      'メイク手順',
      'スキンケア',
      'アイテム使い方'
    ],
    'ファッション': [
      'コーデ術',
      '着こなし',
      'スタイリング'
    ],
    '料理・レシピ': [
      'レシピ作り方',
      '調理コツ',
      '盛り付け'
    ],
    '旅行・観光': [
      '現地様子',
      'おすすめ',
      '旅の準備'
    ],
    'デフォルト': [
      '今日のハイライト',
      'お気に入り',
      '小さな発見'
    ]
  };

  // ストーリー投稿用テンプレート（最適化版）
  private static readonly STORY_TEMPLATES = {
    'コーヒー・カフェ': [
      '今日の一杯',
      'カフェ雰囲気',
      'ドリンク'
    ],
    '美容・コスメ': [
      '今日のメイク',
      'スキンケア',
      'お気に入り'
    ],
    'ファッション': [
      '今日のコーデ',
      'お気に入り',
      'スタイリング'
    ],
    '料理・レシピ': [
      '今日のごはん',
      'レシピ',
      '調理中'
    ],
    '旅行・観光': [
      '今日の旅先',
      'おすすめ',
      '旅の思い出'
    ],
    'デフォルト': [
      '今日の出来事',
      'お気に入り',
      '発見'
    ]
  };

  // ============================================================================
  // ユーティリティメソッド
  // ============================================================================

  /**
   * 事業ジャンルに基づいてテンプレートを取得
   */
  private static getTemplatesForBusiness(businessType: string, postType: 'feed' | 'reel' | 'story') {
    const normalizedBusiness = businessType?.toLowerCase() || 'デフォルト';
    
    let templates: string[] = [];
    
    switch (postType) {
      case 'feed':
        templates = (this.FEED_TEMPLATES as any)[normalizedBusiness] || this.FEED_TEMPLATES['デフォルト'];
        break;
      case 'reel':
        templates = (this.REEL_TEMPLATES as any)[normalizedBusiness] || this.REEL_TEMPLATES['デフォルト'];
        break;
      case 'story':
        templates = (this.STORY_TEMPLATES as any)[normalizedBusiness] || this.STORY_TEMPLATES['デフォルト'];
        break;
    }
    
    return templates;
  }

  /**
   * プロンプトのトークン数を推定
   */
  static estimateTokenCount(prompt: string): number {
    return Math.ceil(prompt.length / 4);
  }

  /**
   * プロンプトの最適化
   */
  static optimizePrompt(
    prompt: string, 
    maxTokens: number = AIPromptSystem.MAX_TOKENS.SCHEDULE_GENERATION
  ): string {
    const estimatedTokens = this.estimateTokenCount(prompt);
    
    if (estimatedTokens <= maxTokens) {
      return prompt;
    }

    console.warn(`プロンプトが長すぎます: ${estimatedTokens} > ${maxTokens} トークン`);
    
    return prompt
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\s{2,}/g, ' ')
      .substring(0, maxTokens * 4);
  }

  // ============================================================================
  // スケジュール生成
  // ============================================================================

  /**
   * 最適化されたスケジュール生成（80%トークン削減版）
   */
  static async generateScheduleOptimized(
    context: AIPromptContext,
    apiKey: string
  ): Promise<any> {
    console.log('🚀 最適化版スケジュール生成開始');
    
    try {
      // テンプレートベースの軽量プロンプト
      const lightPrompt = this.buildLightweightPrompt(context);
      console.log('🚀 軽量プロンプト構築完了 - 長さ:', lightPrompt.length);
      console.log('🚀 軽量プロンプト内容:', lightPrompt);
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-4',
          messages: [
            {
              role: 'system',
              content: 'スケジュール生成。テンプレート選択。KPIは「-」。JSONのみ。'
            },
            {
              role: 'user',
              content: lightPrompt
            }
          ],
          temperature: 0.3,
          max_tokens: 1000
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI API呼び出しエラー: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices[0]?.message?.content;
      
      if (!aiResponse) {
        throw new Error('AIレスポンスが空です');
      }

      console.log('🤖 AI生成本体:', aiResponse);

      // JSONパース
      try {
        return JSON.parse(aiResponse);
      } catch (parseError) {
        console.error('❌ JSONパースエラー:', parseError);
        return this.generateFallbackSchedule();
      }
    } catch (error) {
      console.error('スケジュール生成エラー:', error);
      return this.generateFallbackSchedule();
    }
  }

  /**
   * 軽量プロンプトを構築（テンプレート活用）
   */
  private static buildLightweightPrompt(context: AIPromptContext): string {
    const businessType = context.user.businessType || 'デフォルト';
    
    // 超軽量版（80%削減を目指す）
    return `事業:${businessType}
投稿:${context.postingSettings.monthlyGoal}
配分:F${context.postingSettings.formatDistribution.feed}% R${context.postingSettings.formatDistribution.reel}% S${context.postingSettings.formatDistribution.story}%

31日分生成。以下から選択:
F:${this.getTemplatesForBusiness(businessType, 'feed').slice(0, 3).join(',')}
R:${this.getTemplatesForBusiness(businessType, 'reel').slice(0, 3).join(',')}
S:${this.getTemplatesForBusiness(businessType, 'story').slice(0, 3).join(',')}

重要:KPIは必ず「-」で表示
出力:{"feed":[{"day":1,"content":"選択","hashtags":["#タグ"],"expectedKPI":"-","timing":"09:00","purpose":"目的"}]}`;
  }

  /**
   * フォールバック用の基本的なスケジュールを生成
   */
  static generateFallbackSchedule(): any {
    console.log('🔄 フォールバックスケジュールを生成中...');
    
    const fallbackSchedule = {
      feed: Array.from({ length: 31 }, (_, i) => ({
        day: i + 1,
        content: `フィード投稿 ${i + 1}`,
        hashtags: ['#フォールバック', '#AI生成'],
        expectedKPI: '-',
        timing: '09:00',
        purpose: '基本配信'
      })),
      reel: Array.from({ length: 31 }, (_, i) => ({
        day: i + 1,
        content: `リール投稿 ${i + 1}`,
        hashtags: ['#フォールバック', '#AI生成'],
        expectedKPI: '-',
        timing: '12:00',
        purpose: '基本配信'
      })),
      story: Array.from({ length: 31 }, (_, i) => ({
        day: i + 1,
        content: `ストーリー投稿 ${i + 1}`,
        hashtags: ['#フォールバック', '#AI生成'],
        expectedKPI: '-',
        timing: '18:00',
        purpose: '基本配信'
      }))
    };
    
    console.log('🔄 フォールバックスケジュール生成完了');
    return fallbackSchedule;
  }

  // ============================================================================
  // レガシーメソッド（互換性のため）
  // ============================================================================

  /**
   * 従来のスケジュール生成（互換性のため）
   */
  static async generateSchedule(
    context: AIPromptContext,
    apiKey: string
  ): Promise<any> {
    return this.generateScheduleOptimized(context, apiKey);
  }
}

// ============================================================================
// エクスポート
// ============================================================================

export default AIPromptSystem;
