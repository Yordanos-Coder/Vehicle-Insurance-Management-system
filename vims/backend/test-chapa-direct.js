/**
 * Direct Chapa API Test Script
 * Tests Chapa payment gateway integration without database dependencies
 */

import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY;
const CHAPA_BASE_URL = process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1';

async function testChapaDirectly() {
  console.log('🧪 Testing Chapa Payment Gateway Integration\n');
  console.log('=' .repeat(60));
  
  // Check configuration
  console.log('\n📋 Configuration Check:');
  console.log('  Chapa Base URL:', CHAPA_BASE_URL);
  console.log('  Secret Key configured:', !!CHAPA_SECRET_KEY);
  console.log('  Secret Key (first 20 chars):', CHAPA_SECRET_KEY?.substring(0, 20) + '...');
  
  if (!CHAPA_SECRET_KEY) {
    console.error('\n❌ ERROR: CHAPA_SECRET_KEY not configured in .env file');
    process.exit(1);
  }

  // Generate test transaction reference
  const txRef = `TEST-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  // Prepare test payment payload
  const testPayload = {
    amount: 100,
    currency: 'ETB',
    email: 'testuser@gmail.com',
    first_name: 'Test',
    last_name: 'User',
    phone_number: '0911234567',
    tx_ref: txRef,
    callback_url: `${process.env.BACKEND_URL}/api/compensation-payments/chapa/callback`,
    return_url: `${process.env.FRONTEND_URL}/payment-success`,
    customization: {
      title: 'Test Payment',
      description: 'Testing Chapa integration'
    }
  };

  console.log('\n📤 Sending Test Payment Request:');
  console.log(JSON.stringify(testPayload, null, 2));
  console.log('\n🌐 API Endpoint:', `${CHAPA_BASE_URL}/transaction/initialize`);

  try {
    const response = await axios.post(
      `${CHAPA_BASE_URL}/transaction/initialize`,
      testPayload,
      {
        headers: {
          'Authorization': `Bearer ${CHAPA_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    console.log('\n✅ SUCCESS! Chapa Response:');
    console.log(JSON.stringify(response.data, null, 2));
    
    if (response.data.status === 'success' && response.data.data?.checkout_url) {
      console.log('\n🔗 Checkout URL:', response.data.data.checkout_url);
      console.log('\n✅ Chapa integration is working correctly!');
      console.log('   You can open this URL in a browser to test the payment flow.');
    } else {
      console.log('\n⚠️  Warning: Response successful but no checkout URL found');
    }

  } catch (error) {
    console.error('\n❌ ERROR: Chapa API request failed');
    console.error('Status:', error.response?.status);
    console.error('Status Text:', error.response?.statusText);
    console.error('Error Data:', JSON.stringify(error.response?.data, null, 2));
    console.error('Error Message:', error.message);
    
    if (error.response?.status === 401) {
      console.error('\n🔐 Authentication Error: Check your CHAPA_SECRET_KEY');
    } else if (error.response?.status === 400) {
      console.error('\n📝 Bad Request: Check the payload format');
    }
    
    process.exit(1);
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Test completed successfully!\n');
}

// Run the test
testChapaDirectly().catch(error => {
  console.error('\n❌ Unexpected error:', error);
  process.exit(1);
});
