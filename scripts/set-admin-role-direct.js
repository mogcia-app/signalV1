const admin = require('firebase-admin');
require('dotenv').config({ path: '.env.local' });

// Firebase Admin SDKを初期化
admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  }),
});

async function setAdminRole() {
  try {
    console.log('=== 管理者権限設定スクリプト ===');
    
    // 現在のユーザー一覧を取得
    const listUsersResult = await admin.auth().listUsers();
    console.log('登録済みユーザー数:', listUsersResult.users.length);
    
    // ユーザー一覧を表示
    listUsersResult.users.forEach((user, index) => {
      console.log(`${index + 1}. UID: ${user.uid}, Email: ${user.email}`);
    });
    
    // 最初のユーザーに管理者権限を設定（テスト用）
    if (listUsersResult.users.length > 0) {
      const firstUser = listUsersResult.users[0];
      console.log(`\nユーザー "${firstUser.email}" に管理者権限を設定中...`);
      
      await admin.auth().setCustomUserClaims(firstUser.uid, { 
        admin: true,
        role: 'admin',
        isAdmin: true
      });
      
      console.log('✅ 管理者権限設定完了！');
      console.log('設定したクレーム:', { admin: true, role: 'admin', isAdmin: true });
      
      // 設定確認
      const userRecord = await admin.auth().getUser(firstUser.uid);
      console.log('確認 - カスタムクレーム:', userRecord.customClaims);
    } else {
      console.log('❌ ユーザーが見つかりません');
    }
    
  } catch (error) {
    console.error('❌ エラー:', error);
  } finally {
    process.exit(0);
  }
}

setAdminRole();
