import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

console.log('🔍 Testing Chapa Service Configuration\n');
console.log('=' .repeat(60));

// Check environment variables
console.log('\n📋 Environment Variables:');
console.log('CHAPA_SECRET_KEY:', process.env.CHAPA_SECRET_KEY ? `${process.env.CHAPA_SECRET_KEY.substring(0, 15)}...` : '❌ NOT SET');
console.log('CHAPA_PUBLIC_KEY:', process.env.CHAPA_PUBLIC_KEY ? `${process.env.CHAPA_PUBLIC_KEY.substring(0, 15)}...` : '❌ NOT SET');
console.log('CHAPA_BASE_URL:', process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1');
console.log('FRONTEND_URL:', process.env.FRONTEND_URL || 'http://localhost:3000');
console.log('BACKEND_URL:', process.env.BACKEND_URL || 'http://localhost:5000');

// Try to import and initialize the service
console.log('\n🔧 Attempting to initialize Chapa Service...');
try {
  const { default: EnhancedChapaPaymentService } = await import('../services/EnhancedChapaPaymentService.js');
  
  console.log('✅ Service module imported successfully');
  
  const service = new EnhancedChapaPaymentService();
  
  console.log('✅ Service instance created');
  console.log('📊 Service state:', {
    isConfigured: service.isServiceConfigured(),
    hasSecretKey: !!service.secretKey,
    hasPublicKey: !!service.publicKey,
    baseURL: service.baseURL,
    frontendURL: service.frontendURL
  });
  
  if (service.isServiceConfigured()) {
    console.log('\n✅ SUCCESS: Chapa service is properly configured!');
    console.log('💡 The service should work in your application.');
  } else {
    console.log('\n❌ FAILURE: Chapa service is NOT configured');
    console.log('💡 Reason: CHAPA_SECRET_KEY is missing or empty');
    console.log('💡 Solution: Add CHAPA_SECRET_KEY to your .env file');
  }
  
} catch (error) {
  console.error('\n❌ ERROR: Failed to initialize service');
  console.error('Error message:', error.message);
  console.error('Error stack:', error.stack);
  
  console.log('\n💡 Possible causes:');
  console.log('1. Missing dependencies (run: npm install)');
  console.log('2. Syntax error in EnhancedChapaPaymentService.js');
  console.log('3. Missing imports in the service file');
}

console.log('\n' + '='.repeat(60));
console.log('\n📝 Next Steps:');
console.log('1. If service is configured: Restart your backend server');
console.log('2. If not configured: Add CHAPA_SECRET_KEY to .env file');
console.log('3. After changes: Always restart the backend server');
console.log('\n');
