/**
 * Check Backend Server Status
 */

import axios from 'axios';

async function checkBackend() {
  console.log('🔍 Checking backend server status...\n');
  
  try {
    // Check if server is running
    const healthCheck = await axios.get('http://localhost:5000/api/health', {
      timeout: 5000
    });
    
    console.log('✅ Backend server is running');
    console.log('   Status:', healthCheck.status);
    console.log('   Data:', healthCheck.data);
    
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.log('❌ Backend server is NOT running');
      console.log('   Please start the backend server:');
      console.log('   cd vims/backend');
      console.log('   npm start');
    } else {
      console.log('⚠️  Backend server error:', error.message);
    }
    process.exit(1);
  }
  
  console.log('\n✅ Backend is healthy and ready!');
}

checkBackend();
