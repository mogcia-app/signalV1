// 監査ログ機能のテストスクリプト
// 注意: このファイルは開発・テスト用です

import { auditLogger, logResourceCreated, logResourceCreated as logCreated } from './firestore/audit'

// モックユーザーデータ
const mockUser = {
  uid: 'test-user-123',
  email: 'test@example.com',
  admin: true,
  roles: ['admin'],
  teamId: 'test-team',
  permissions: ['admin:all']
}

// テスト用の監査ログ記録
async function testAuditLogging() {
  console.log('🧪 監査ログ機能のテストを開始...')

  try {
    // 1. 基本的な監査ログ記録
    console.log('1. 基本的な監査ログ記録をテスト...')
    await auditLogger.log({
      action: 'test_action',
      details: { test: 'data' },
      timestamp: new Date(),
      performedBy: mockUser.uid,
      severity: 'low'
    })
    console.log('✅ 基本的な監査ログ記録: 成功')

    // 2. リソース作成の監査ログ記録
    console.log('2. リソース作成の監査ログ記録をテスト...')
    await logResourceCreated(
      mockUser,
      'test_resource',
      'test-resource-123',
      { name: 'Test Resource', type: 'test' }
    )
    console.log('✅ リソース作成の監査ログ記録: 成功')

    // 3. 管理者操作の監査ログ記録
    console.log('3. 管理者操作の監査ログ記録をテスト...')
    await auditLogger.logAdminAction(
      mockUser,
      'test_admin_action',
      { operation: 'test', target: 'test-target' },
      undefined,
      'medium'
    )
    console.log('✅ 管理者操作の監査ログ記録: 成功')

    // 4. 監査ログの検索テスト
    console.log('4. 監査ログの検索をテスト...')
    const logs = await auditLogger.query({
      action: 'test_action',
      limit: 5
    })
    console.log(`✅ 監査ログ検索: ${logs.length}件のログを取得`)

    console.log('🎉 全てのテストが成功しました！')

  } catch (error) {
    console.error('❌ テストでエラーが発生しました:', error)
  }
}

// テスト実行（環境変数で制御）
if (process.env.NODE_ENV === 'development' || process.env.RUN_AUDIT_TEST === 'true') {
  testAuditLogging()
}

export { testAuditLogging }

