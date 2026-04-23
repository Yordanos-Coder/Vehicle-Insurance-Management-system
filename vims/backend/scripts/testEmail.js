#!/usr/bin/env node

/**
 * Email Configuration Test Script
 * 
 * This script tests the email service configuration to verify
 * that forgot password emails can be sent successfully.
 * 
 * Usage: node scripts/testEmail.js [email@example.com]
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

async function testEmailService() {
  console.log('🧪 Testing Email Service Configuration...\n');
  
  // Check environment variables
  console.log('📋 Environment Variables:');
  console.log(`EMAIL_HOST: ${process.env.EMAIL_HOST || 'NOT SET'}`);
  console.log(`EMAIL_PORT: ${process.env.EMAIL_PORT || 'NOT SET'}`);
  console.log(`EMAIL_USER: ${process.env.EMAIL_USER || 'NOT SET'}`);
  console.log(`EMAIL_PASS: ${process.env.EMAIL_PASS ? '***CONFIGURED***' : 'NOT SET'}`);
  console.log(`EMAIL_FROM: ${process.env.EMAIL_FROM || 'NOT SET'}\n`);
  
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('❌ Email configuration incomplete!');
    console.log('💡 Please update your .env file with valid Gmail credentials.');
    console.log('📖 See EMAIL_SETUP_GUIDE.md for instructions.\n');
    return;
  }
  
  try {
    // Import EmailService
    const { default: EmailService } = await import('../services/EmailService.js');
    
    console.log('🔄 Testing email service initialization...');
    
    // Wait a moment for initialization
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Test email configuration
    const testResult = await EmailService.testEmailConfiguration();
    
    if (testResult.success) {
      console.log('✅ Email service test PASSED!');
      console.log('📧 Test email sent successfully.');
      console.log(`📨 Message ID: ${testResult.testResult?.messageId || 'N/A'}\n`);
      
      console.log('🎉 Your forgot password emails should now work correctly!');
      console.log('🔗 Users will receive actual emails instead of console logs.');
    } else {
      console.log('❌ Email service test FAILED!');
      console.log(`💥 Error: ${testResult.error}`);
      console.log('\n🔧 Troubleshooting:');
      console.log('1. Verify your Gmail App Password is correct');
      console.log('2. Ensure 2-Factor Authentication is enabled');
      console.log('3. Check that the App Password has no spaces');
      console.log('4. Try generating a new App Password');
    }
    
  } catch (error) {
    console.log('❌ Email service test FAILED!');
    console.log(`💥 Error: ${error.message}`);
    console.log('\n🔧 Please check your email configuration in .env file.');
  }
}

// Get test email from command line argument
const testEmail = process.argv[2] || process.env.EMAIL_USER;

if (testEmail && testEmail !== process.env.EMAIL_USER) {
  console.log(`📧 Test email will be sent to: ${testEmail}\n`);
}

testEmailService().catch(console.error);