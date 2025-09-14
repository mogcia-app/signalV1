// 共通ユーティリティのテストスクリプト
// 注意: このファイルは開発・テスト用です

import { 
  ValidationError, 
  AuthenticationError, 
  AuthorizationError,
  NotFoundError,
  ConflictError,
  RateLimitError,
  InternalServerError,
  createErrorResponse,
  logError,
  createErrorHandler,
  getErrorMessage
} from './errors'

// エラーハンドリングのテスト
async function testErrorHandling() {
  console.log('🧪 エラーハンドリング機能のテストを開始...')

  try {
    // 1. 各エラータイプのテスト
    console.log('1. 各エラータイプのテスト...')
    
    const validationError = new ValidationError('バリデーションエラー', { field: 'email' })
    const authError = new AuthenticationError('認証エラー')
    const authzError = new AuthorizationError('権限エラー')
    const notFoundError = new NotFoundError('ユーザー')
    const conflictError = new ConflictError('ユーザー名が重複しています')
    const rateLimitError = new RateLimitError('レート制限エラー')
    const internalError = new InternalServerError('内部エラー')

    console.log('✅ 各エラータイプの作成: 成功')

    // 2. エラーレスポンスの作成テスト
    console.log('2. エラーレスポンスの作成テスト...')
    
    const validationResponse = createErrorResponse(validationError)
    const authResponse = createErrorResponse(authError)
    
    console.log('Validation Error Response:', validationResponse)
    console.log('Auth Error Response:', authResponse)
    console.log('✅ エラーレスポンスの作成: 成功')

    // 3. エラーログの記録テスト
    console.log('3. エラーログの記録テスト...')
    
    const loggedError = logError(validationError, 'test-context')
    console.log('Logged Error:', loggedError)
    console.log('✅ エラーログの記録: 成功')

    // 4. エラーハンドラーのテスト
    console.log('4. エラーハンドラーのテスト...')
    
    const errorHandler = createErrorHandler()
    const handledError = errorHandler(new Error('一般的なエラー'))
    console.log('Handled Error:', handledError)
    console.log('✅ エラーハンドラーの動作: 成功')

    // 5. 多言語エラーメッセージのテスト
    console.log('5. 多言語エラーメッセージのテスト...')
    
    const jaMessage = getErrorMessage('VALIDATION_ERROR', 'ja')
    const enMessage = getErrorMessage('VALIDATION_ERROR', 'en')
    
    console.log('Japanese:', jaMessage)
    console.log('English:', enMessage)
    console.log('✅ 多言語エラーメッセージ: 成功')

    console.log('🎉 全てのエラーハンドリングテストが成功しました！')

  } catch (error) {
    console.error('❌ エラーハンドリングテストでエラーが発生しました:', error)
  }
}

// 共通ハンドラーのテスト
async function testCommonHandlers() {
  console.log('🧪 共通ハンドラー機能のテストを開始...')

  try {
    // 1. エラーレスポンスの形式テスト
    console.log('1. エラーレスポンスの形式テスト...')
    
    const testError = new ValidationError('テストエラー', { test: true })
    const response = createErrorResponse(testError)
    
    // レスポンスの構造をチェック
    if (response.error && response.error.code && response.error.message && response.statusCode) {
      console.log('✅ エラーレスポンスの形式: 成功')
    } else {
      throw new Error('エラーレスポンスの形式が不正です')
    }

    // 2. エラーログの形式テスト
    console.log('2. エラーログの形式テスト...')
    
    const loggedError = logError(testError, 'test-handler')
    
    if (loggedError.timestamp && loggedError.name && loggedError.message) {
      console.log('✅ エラーログの形式: 成功')
    } else {
      throw new Error('エラーログの形式が不正です')
    }

    console.log('🎉 全ての共通ハンドラーテストが成功しました！')

  } catch (error) {
    console.error('❌ 共通ハンドラーテストでエラーが発生しました:', error)
  }
}

// パフォーマンステスト
async function testPerformance() {
  console.log('🧪 パフォーマンステストを開始...')

  try {
    const iterations = 1000
    const startTime = Date.now()

    // エラーハンドラーの作成を繰り返し実行
    for (let i = 0; i < iterations; i++) {
      const errorHandler = createErrorHandler()
      const testError = new Error(`Test error ${i}`)
      errorHandler(testError)
    }

    const endTime = Date.now()
    const duration = endTime - startTime
    const avgTime = duration / iterations

    console.log(`✅ パフォーマンステスト完了: ${iterations}回の処理を${duration}msで完了 (平均: ${avgTime.toFixed(2)}ms)`)

  } catch (error) {
    console.error('❌ パフォーマンステストでエラーが発生しました:', error)
  }
}

// メインのテスト実行
async function runAllTests() {
  console.log('🚀 全テストの実行を開始...')
  
  await testErrorHandling()
  await testCommonHandlers()
  await testPerformance()
  
  console.log('🎉 全テストが完了しました！')
}

// テスト実行（環境変数で制御）
if (process.env.NODE_ENV === 'development' || process.env.RUN_COMMON_TEST === 'true') {
  runAllTests()
}

export { 
  testErrorHandling, 
  testCommonHandlers, 
  testPerformance, 
  runAllTests 
}

