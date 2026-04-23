/**
 * Payment System Diagnostic Script
 * Run this to verify your payment system configuration
 * 
 * Usage: node scripts/testPaymentSystem.js
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import axios from 'axios';

// Load environment variables
dotenv.config();

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  section: (msg) => console.log(`\n${colors.cyan}${'='.repeat(60)}\n${msg}\n${'='.repeat(60)}${colors.reset}\n`)
};

async function testPaymentSystem() {
  log.section('PAYMENT SYSTEM DIAGNOSTIC TEST');

  // Test 1: Environment Variables
  log.info('Test 1: Checking Environment Variables...');
  const requiredEnvVars = [
    'CHAPA_SECRET_KEY',
    'CHAPA_BASE_URL',
    'CHAPA_CALLBACK_URL',
    'MONGO_URI',
    'JWT_SECRET',
    'FRONTEND_URL',
    'BACKEND_URL'
  ];

  let envVarsOk = true;
  for (const envVar of requiredEnvVars) {
    if (process.env[envVar]) {
      log.success(`${envVar} is set`);
      if (envVar === 'CHAPA_SECRET_KEY') {
        const key = process.env[envVar];
        if (key.startsWith('CHASECK_TEST-')) {
          log.warning('Using TEST Chapa key (good for testing)');
        } else if (key.startsWith('CHASECK-')) {
          log.info('Using LIVE Chapa key (production)');
        } else {
          log.error('Chapa key format looks incorrect');
          envVarsOk = false;
        }
      }
    } else {
      log.error(`${envVar} is NOT set`);
      envVarsOk = false;
    }
  }

  if (!envVarsOk) {
    log.error('Some environment variables are missing. Check your .env file!');
    process.exit(1);
  }

  // Test 2: Database Connection
  log.info('\nTest 2: Testing Database Connection...');
  try {
    await mongoose.connect(process.env.MONGO_URI);
    log.success('Database connected successfully');
    
    // Check for required collections
    const collections = await mongoose.connection.db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);
    
    const requiredCollections = ['users', 'accidentreports', 'compensationpayments'];
    for (const collection of requiredCollections) {
      if (collectionNames.includes(collection)) {
        log.success(`Collection '${collection}' exists`);
      } else {
        log.warning(`Collection '${collection}' not found (will be created on first use)`);
      }
    }
  } catch (error) {
    log.error(`Database connection failed: ${error.message}`);
    process.exit(1);
  }

  // Test 3: Check for Admin Users
  log.info('\nTest 3: Checking for Admin Users...');
  try {
    const User = mongoose.model('User');
    const adminCount = await User.countDocuments({ role: 'admin' });
    
    if (adminCount > 0) {
      log.success(`Found ${adminCount} admin user(s)`);
      
      const admins = await User.find({ role: 'admin' }).select('email fullName status isActive');
      admins.forEach(admin => {
        const isActive = admin.status === 'active' || admin.isActive === true;
        if (isActive) {
          log.success(`  - ${admin.email} (${admin.fullName}) - ACTIVE`);
        } else {
          log.warning(`  - ${admin.email} (${admin.fullName}) - INACTIVE (status: ${admin.status})`);
        }
      });
    } else {
      log.error('No admin users found! Create an admin user first.');
      log.info('Run: node scripts/createAdmin.js');
    }
  } catch (error) {
    log.error(`Failed to check admin users: ${error.message}`);
  }

  // Test 4: Check for Approved Accidents
  log.info('\nTest 4: Checking for Approved Accidents...');
  try {
    const AccidentReport = mongoose.model('AccidentReport');
    const approvedCount = await AccidentReport.countDocuments({ status: 'approved' });
    
    if (approvedCount > 0) {
      log.success(`Found ${approvedCount} approved accident(s) ready for payment`);
      
      const accidents = await AccidentReport.find({ status: 'approved' })
        .select('reportNumber customerId financial.claimAmount paymentStatus')
        .limit(5)
        .populate('customerId', 'fullName email');
      
      accidents.forEach(accident => {
        const amount = accident.financial?.claimAmount || 'N/A';
        const customer = accident.customerId?.fullName || 'Unknown';
        const paid = accident.paymentStatus === 'completed' ? '(ALREADY PAID)' : '';
        log.info(`  - ${accident.reportNumber} - ${customer} - ETB ${amount} ${paid}`);
      });
    } else {
      log.warning('No approved accidents found. Approve an accident first to test payments.');
    }
  } catch (error) {
    log.error(`Failed to check accidents: ${error.message}`);
  }

  // Test 5: Test Chapa API Connection
  log.info('\nTest 5: Testing Chapa API Connection...');
  try {
    const chapaBaseUrl = process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1';
    const chapaSecretKey = process.env.CHAPA_SECRET_KEY;
    
    // Try to verify a dummy transaction (will fail but tests connection)
    try {
      await axios.get(
        `${chapaBaseUrl}/transaction/verify/dummy-tx-ref`,
        {
          headers: {
            'Authorization': `Bearer ${chapaSecretKey}`
          }
        }
      );
    } catch (error) {
      if (error.response) {
        // Got a response from Chapa (good - API is reachable)
        if (error.response.status === 404) {
          log.success('Chapa API is reachable (404 expected for dummy transaction)');
        } else if (error.response.status === 401) {
          log.error('Chapa API authentication failed - check your CHAPA_SECRET_KEY');
        } else {
          log.warning(`Chapa API responded with status ${error.response.status}`);
        }
      } else if (error.code === 'ENOTFOUND') {
        log.error('Cannot reach Chapa API - check your internet connection');
      } else {
        log.error(`Chapa API test failed: ${error.message}`);
      }
    }
  } catch (error) {
    log.error(`Chapa API test error: ${error.message}`);
  }

  // Test 6: Check Backend Server
  log.info('\nTest 6: Checking Backend Server...');
  try {
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:5000';
    const response = await axios.get(`${backendUrl}/api/health`, { timeout: 5000 });
    log.success(`Backend server is running at ${backendUrl}`);
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      log.error('Backend server is NOT running! Start it with: npm start');
    } else if (error.response?.status === 404) {
      log.warning('Backend is running but /api/health endpoint not found (this is OK)');
    } else {
      log.warning(`Backend check inconclusive: ${error.message}`);
    }
  }

  // Summary
  log.section('DIAGNOSTIC SUMMARY');
  log.info('If all tests passed, your payment system should work correctly.');
  log.info('\nTo test the payment flow:');
  log.info('1. Log in as admin');
  log.info('2. Go to Accident Management');
  log.info('3. Find an approved accident');
  log.info('4. Click "Pay" button');
  log.info('5. Fill in payment details');
  log.info('6. Click "Process Payment via Chapa"');
  log.info('\nIf you see errors, check:');
  log.info('- Browser console (F12)');
  log.info('- Backend console logs');
  log.info('- Network tab (F12 → Network)');

  // Cleanup
  await mongoose.connection.close();
  log.success('\nDiagnostic test completed!');
}

// Run the test
testPaymentSystem().catch(error => {
  log.error(`Fatal error: ${error.message}`);
  process.exit(1);
});
