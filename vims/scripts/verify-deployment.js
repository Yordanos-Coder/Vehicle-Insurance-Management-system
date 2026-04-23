#!/usr/bin/env node

/**
 * VIMS Deployment Verification Script
 * Verifies that all components are working correctly
 */

const axios = require('axios');
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.API_URL || 'http://localhost:5000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

console.log('🚀 VIMS Deployment Verification Starting...\n');
const results = {
  backend: [],
  frontend: [],
  database: [],
  files: []
};
async function testBackendAPIs() {
  console.log('🔧 Testing Backend APIs...');
  
  const endpoints = [
    { name: 'Health Check', url: '/api/health', method: 'GET' },
    { name: 'Auth Routes', url: '/api/auth/check', method: 'GET' },
    { name: 'Customer Routes', url: '/api/customers/policies', method: 'GET' },
    { name: 'Staff Routes', url: '/api/staff/contracts', method: 'GET' },
    { name: 'Admin Routes', url: '/api/admin/users', method: 'GET' }
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await axios({
        method: endpoint.method,
        url: `${BASE_URL}${endpoint.url}`,
        timeout: 5000,
        validateStatus: () => true
      });
      
      const status = response.status < 500 ? '✅' : '❌';
      results.backend.push({
        name: endpoint.name,
        status: status,
        code: response.status
      });
      console.log(`  ${status} ${endpoint.name}: ${response.status}`);
    } catch (error) {
      results.backend.push({
        name: endpoint.name,
        status: '❌',
        error: error.message
      });
      console.log(`  ❌ ${endpoint.name}: ${error.message}`);
    }
  }
}
function testFrontendFiles() {
  console.log('\n📁 Testing Frontend Files...');
  
  const criticalFiles = [
    'vims/frontend/src/pages/customer/CreateContract.jsx',
    'vims/frontend/src/pages/staff/DoContrat.jsx',
    'vims/frontend/src/pages/admin/AdminDashboard.jsx',
    'vims/frontend/src/components/payments/ChapaPaymentForm.jsx',
    'vims/frontend/src/utils/currency.js',
    'vims/frontend/package.json'
  ];

  for (const file of criticalFiles) {
    try {
      if (fs.existsSync(file)) {
        const stats = fs.statSync(file);
        results.files.push({
          name: path.basename(file),
          status: '✅',
          size: `${(stats.size / 1024).toFixed(1)}KB`
        });
        console.log(`  ✅ ${path.basename(file)}: ${(stats.size / 1024).toFixed(1)}KB`);
      } else {
        results.files.push({
          name: path.basename(file),
          status: '❌',
          error: 'File not found'
        });
        console.log(`  ❌ ${path.basename(file)}: File not found`);
      }
    } catch (error) {
      results.files.push({
        name: path.basename(file),
        status: '❌',
        error: error.message
      });
      console.log(`  ❌ ${path.basename(file)}: ${error.message}`);
    }
  }
}
function testBackendFiles() {
  console.log('\n🔧 Testing Backend Files...');
  
  const criticalFiles = [
    'vims/backend/server.js',
    'vims/backend/controllers/staffController.js',
    'vims/backend/models/Contract.js',
    'vims/backend/routes/customerRoutes.js',
    'vims/backend/services/PremiumCalculationService.js',
    'vims/backend/package.json'
  ];

  for (const file of criticalFiles) {
    try {
      if (fs.existsSync(file)) {
        const stats = fs.statSync(file);
        results.files.push({
          name: path.basename(file),
          status: '✅',
          size: `${(stats.size / 1024).toFixed(1)}KB`
        });
        console.log(`  ✅ ${path.basename(file)}: ${(stats.size / 1024).toFixed(1)}KB`);
      } else {
        results.files.push({
          name: path.basename(file),
          status: '❌',
          error: 'File not found'
        });
        console.log(`  ❌ ${path.basename(file)}: File not found`);
      }
    } catch (error) {
      results.files.push({
        name: path.basename(file),
        status: '❌',
        error: error.message
      });
      console.log(`  ❌ ${path.basename(file)}: ${error.message}`);
    }
  }
}
function testConfiguration() {
  console.log('\n⚙️ Testing Configuration...');
  
  const configFiles = [
    'vims/backend/.env',
    'vims/frontend/.env',
    'docker-compose.yml',
    'vims/nginx/nginx.conf'
  ];

  for (const file of configFiles) {
    try {
      if (fs.existsSync(file)) {
        console.log(`  ✅ ${path.basename(file)}: Found`);
      } else {
        console.log(`  ⚠️ ${path.basename(file)}: Not found (may be optional)`);
      }
    } catch (error) {
      console.log(`  ❌ ${path.basename(file)}: ${error.message}`);
    }
  }
}
function generateReport() {
  console.log('\n📊 VERIFICATION REPORT');
  console.log('========================\n');
  const backendPassed = results.backend.filter(r => r.status === '✅').length;
  const backendTotal = results.backend.length;
  console.log(`🔧 Backend APIs: ${backendPassed}/${backendTotal} passed`);
  const filesPassed = results.files.filter(r => r.status === '✅').length;
  const filesTotal = results.files.length;
  console.log(`📁 Critical Files: ${filesPassed}/${filesTotal} found`);
  const overallScore = ((backendPassed + filesPassed) / (backendTotal + filesTotal)) * 100;
  console.log(`\n🎯 Overall System Health: ${overallScore.toFixed(1)}%`);

  if (overallScore >= 80) {
    console.log('✅ System is READY for production deployment!');
  } else if (overallScore >= 60) {
    console.log('⚠️ System needs attention before deployment');
  } else {
    console.log('❌ System requires significant fixes');
  }

  console.log('\n🚀 VIMS - Vehicle Insurance Management System');
  console.log('📅 Verification completed:', new Date().toISOString());
  console.log('🌍 Ethiopian Vehicle Insurance Solution');
}
async function main() {
  try {
    await testBackendAPIs();
    testFrontendFiles();
    testBackendFiles();
    testConfiguration();
    generateReport();
  } catch (error) {
    console.error('❌ Verification failed:', error.message);
    process.exit(1);
  }
}
main();