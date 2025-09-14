require('dotenv').config()
const { initializeApp, cert } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')

// Firebase Admin SDKを初期化
const app = initializeApp({
  projectId: process.env.FIREBASE_PROJECT_ID,
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
})

const adminAuth = getAuth(app)

async function setAdminRole(email) {
  try {
    console.log(`Setting admin role for: ${email}`)
    
    // ユーザーを取得
    const userRecord = await adminAuth.getUserByEmail(email)
    console.log(`Found user: ${userRecord.uid}`)
    
    // 管理者権限を付与
    await adminAuth.setCustomUserClaims(userRecord.uid, {
      role: 'admin',
      admin: true,
      addedAt: Date.now()
    })
    
    console.log(`✅ Admin role set successfully for ${email}`)
    console.log(`UID: ${userRecord.uid}`)
    
  } catch (error) {
    console.error('Error setting admin role:', error)
  }
}

// コマンドライン引数からメールアドレスを取得
const email = process.argv[2]
if (!email) {
  console.error('Usage: node set-admin-role.js <email>')
  process.exit(1)
}

setAdminRole(email).then(() => {
  console.log('Done!')
  process.exit(0)
})
