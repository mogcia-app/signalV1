const admin = require('firebase-admin');
const serviceAccount = require('../path/to/serviceAccountKey.json'); // 実際のパスに変更

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

async function updateCustomClaims() {
  try {
    console.log('既存ユーザーのCustom Claimsを更新中...');
    
    // 管理者ユーザーを取得
    const adminUsers = await admin.firestore().collection('users')
      .where('role', '==', 'admin')
      .get();
    
    console.log(`管理者ユーザー: ${adminUsers.size}人`);
    
    for (const doc of adminUsers.docs) {
      const userData = doc.data();
      const uid = doc.id;
      
      try {
        await admin.auth().setCustomUserClaims(uid, {
          isAdmin: true,
          role: 'admin',
          ...userData
        });
        console.log(`✅ 管理者: ${userData.email} (${uid})`);
      } catch (error) {
        console.error(`❌ 管理者更新失敗: ${userData.email}`, error.message);
      }
    }
    
    // 一般ユーザーを取得
    const regularUsers = await admin.firestore().collection('users')
      .where('role', '==', 'user')
      .get();
    
    console.log(`一般ユーザー: ${regularUsers.size}人`);
    
    for (const doc of regularUsers.docs) {
      const userData = doc.data();
      const uid = doc.id;
      
      try {
        await admin.auth().setCustomUserClaims(uid, {
          isAdmin: false,
          isUser: true,
          role: 'user',
          plan: userData.plan,
          usage: userData.usage,
          sns: userData.sns,
          ...userData
        });
        console.log(`✅ 一般ユーザー: ${userData.email} (${uid})`);
      } catch (error) {
        console.error(`❌ 一般ユーザー更新失敗: ${userData.email}`, error.message);
      }
    }
    
    console.log('Custom Claims更新完了！');
    process.exit(0);
  } catch (error) {
    console.error('エラー:', error);
    process.exit(1);
  }
}

updateCustomClaims();
