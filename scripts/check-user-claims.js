const admin = require('firebase-admin');
require('dotenv').config({ path: '.env.local' });

// Initialize Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

async function checkUserClaims(email) {
  try {
    console.log(`🔍 Checking claims for user: ${email}`);
    
    // Get user by email
    const userRecord = await admin.auth().getUserByEmail(email);
    console.log('👤 User found:', {
      uid: userRecord.uid,
      email: userRecord.email,
      emailVerified: userRecord.emailVerified,
      customClaims: userRecord.customClaims
    });
    
    // Check if user has admin role
    const isAdmin = userRecord.customClaims?.role === 'admin' || 
                   userRecord.customClaims?.admin === true ||
                   userRecord.customClaims?.isAdmin === true;
    
    console.log('🔐 Admin status:', isAdmin);
    
    if (!isAdmin) {
      console.log('❌ User does not have admin privileges');
      console.log('💡 To set admin role, run: node scripts/set-admin-role.js');
    } else {
      console.log('✅ User has admin privileges');
    }
    
  } catch (error) {
    console.error('❌ Error checking user claims:', error.message);
  }
}

// Get email from command line argument
const email = process.argv[2];
if (!email) {
  console.log('Usage: node scripts/check-user-claims.js <email>');
  process.exit(1);
}

checkUserClaims(email).then(() => process.exit(0));
