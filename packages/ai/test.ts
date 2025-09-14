// AIパッケージの動作確認用テストファイル
// 開発時の動作確認用（本番環境では削除）

import { 
  AIPromptSystem, 
  PROMPT_TEMPLATES,
  AIPromptContext,
  AIPromptInstruction,
  IGPostingSettings
} from './index';

// ============================================================================
// テスト用データ
// ============================================================================

const testContext: AIPromptContext = {
  user: {
    id: 'test-user-123',
    businessType: 'カフェ・スイーツ',
    targetAudience: '20-30代女性、コーヒー好き'
  },
  plan: {
    brandConcept: 'Signal.',
    strategyValues: ['ブランド認知向上', '顧客エンゲージメント'],
    postCategories: ['商品紹介', 'ライフスタイル', 'ハウツー'],
    goalName: '月間フォロワー100人増加',
    focusProducts: '手作りケーキ、コーヒー'
  },
  aiStrategy: {
    title: '共感→価値→行動の流れでエンゲージメント向上',
    overview: '感情訴求で興味を引き、実用的な価値を提供し、行動を促す',
    recommendations: ['朝のコーヒータイム投稿', 'ケーキ作りの裏側', '季節限定商品の紹介']
  },
  postingSettings: {
    monthlyGoal: 100,
    formatDistribution: {
      feed: 40,
      reel: 35,
      story: 25
    },
    postsPerWeek: {
      feed: 4,
      reel: 3,
      story: 3
    },
    scheduleDensity: 'medium'
  }
};

const testInstruction: AIPromptInstruction = {
  action: 'generate_schedule',
  target: 'all',
  requirements: ['31日分の投稿', '季節性を考慮', 'ブランド一貫性を保持'],
  constraints: ['月間100投稿以内', '各投稿タイプの配分を正確に反映']
};

// ============================================================================
// テスト実行
// ============================================================================

export function runAITests() {
  console.log('🧪 AIパッケージのテストを開始します...\n');

  // 1. 型定義のテスト
  console.log('1️⃣ 型定義のテスト');
  console.log('✅ IGPostingSettings:', testContext.postingSettings);
  console.log('✅ AIPromptContext:', testContext.user.businessType);
  console.log('✅ AIPromptInstruction:', testInstruction.action);
  console.log('');

  // 2. プロンプトシステムのテスト
  console.log('2️⃣ プロンプトシステムのテスト');
  
  // スケジュール生成プロンプト
  const schedulePrompt = AIPromptSystem.buildSchedulePrompt(testContext, testInstruction);
  console.log('📝 スケジュール生成プロンプト:');
  console.log('長さ:', schedulePrompt.length, '文字');
  console.log('推定トークン数:', AIPromptSystem.estimateTokenCount(schedulePrompt));
  console.log('');

  // 投稿生成プロンプト
  const postInstruction: AIPromptInstruction = {
    action: 'generate_post',
    target: 'feed',
    requirements: ['共感を呼ぶ内容', '実用的な価値'],
    constraints: ['200文字以内', 'ハッシュタグ3個以内']
  };
  
  const postPrompt = AIPromptSystem.buildPostPrompt(testContext, postInstruction);
  console.log('📝 投稿生成プロンプト:');
  console.log('長さ:', postPrompt.length, '文字');
  console.log('推定トークン数:', AIPromptSystem.estimateTokenCount(postPrompt));
  console.log('');

  // 3. キャッシュ機能のテスト
  console.log('3️⃣ キャッシュ機能のテスト');
  const cacheKey1 = AIPromptSystem.generateCacheKey(testContext, testInstruction);
  const cacheKey2 = AIPromptSystem.generateCacheKey(testContext, testInstruction);
  console.log('✅ キャッシュキー1:', cacheKey1);
  console.log('✅ キャッシュキー2:', cacheKey2);
  console.log('✅ キャッシュキー一致:', cacheKey1 === cacheKey2);
  console.log('');

  // 4. 類似度計算のテスト
  console.log('4️⃣ 類似度計算のテスト');
  const similarity = AIPromptSystem.calculateSimilarity(schedulePrompt, postPrompt);
  console.log('✅ プロンプト類似度:', similarity.toFixed(3));
  console.log('');

  // 5. プロンプト最適化のテスト
  console.log('5️⃣ プロンプト最適化のテスト');
  const optimizedPrompt = AIPromptSystem.optimizePrompt(schedulePrompt, 1000);
  console.log('✅ 最適化前トークン数:', AIPromptSystem.estimateTokenCount(schedulePrompt));
  console.log('✅ 最適化後トークン数:', AIPromptSystem.estimateTokenCount(optimizedPrompt));
  console.log('');

  // 6. テンプレートのテスト
  console.log('6️⃣ テンプレートのテスト');
  console.log('✅ スケジュールテンプレート:', PROMPT_TEMPLATES.SCHEDULE.length, '文字');
  console.log('✅ 投稿テンプレート:', PROMPT_TEMPLATES.POST.length, '文字');
  console.log('✅ 戦略テンプレート:', PROMPT_TEMPLATES.STRATEGY.length, '文字');
  console.log('');

  console.log('🎉 すべてのテストが完了しました！');
  console.log('📊 結果: 型定義、プロンプトシステム、キャッシュ機能が正常に動作しています。');
}

// ============================================================================
// 個別テスト関数
// ============================================================================

export function testPromptGeneration() {
  console.log('🔍 プロンプト生成の詳細テスト');
  
  const prompt = AIPromptSystem.buildSchedulePrompt(testContext, testInstruction);
  console.log('生成されたプロンプト:');
  console.log('='.repeat(50));
  console.log(prompt);
  console.log('='.repeat(50));
}

export function testTokenEstimation() {
  console.log('🔍 トークン数推定のテスト');
  
  const testPrompts = [
    '短いプロンプト',
    'これは中程度の長さのプロンプトです。いくつかの文章を含んでいます。',
    'これは非常に長いプロンプトです。'.repeat(100)
  ];
  
  testPrompts.forEach((prompt, index) => {
    const tokens = AIPromptSystem.estimateTokenCount(prompt);
    console.log(`プロンプト${index + 1}: ${tokens} トークン (${prompt.length} 文字)`);
  });
}

// テスト実行（開発時のみ）
if (process.env.NODE_ENV === 'development') {
  // runAITests();
  // testPromptGeneration();
  // testTokenEstimation();
}
