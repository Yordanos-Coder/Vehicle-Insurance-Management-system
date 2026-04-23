#!/usr/bin/env node

/**
 * Test Staff API Script
 * 
 * This script tests the /staff/contracts API endpoint directly
 * to see what data is being returned.
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Import models and controller
import Contract from '../models/Contract.js';
import User from '../models/user.js';

async function testStaffAPI() {
  try {
    console.log('🧪 Testing Staff Contracts API...\n');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Simulate the exact query from viewAllContracts
    console.log('📋 Simulating /staff/contracts API call...');
    
    const query = {};
    let contractQuery = Contract.find(query)
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title category premium')
      .sort({ createdAt: -1 });
    
    const contracts = await contractQuery.lean();
    console.log(`📊 Raw contracts found: ${contracts.length}`);
    
    // Apply the same filtering as the API
    const validContracts = contracts.filter(contract => contract.customerId);
    console.log(`✅ Valid contracts (with customers): ${validContracts.length}`);
    
    if (validContracts.length === 0) {
      console.log('\n❌ No valid contracts found!');
      console.log('🔍 Checking why contracts are being filtered out...\n');
      
      // Check each contract individually
      for (let i = 0; i < Math.min(contracts.length, 5); i++) {
        const contract = contracts[i];
        console.log(`Contract ${i + 1}:`);
        console.log(`  ID: ${contract._id}`);
        console.log(`  customerId: ${contract.customerId ? 'EXISTS' : 'NULL/UNDEFINED'}`);
        console.log(`  customerId value: ${JSON.stringify(contract.customerId)}`);
        console.log(`  Status: ${contract.status}`);
        console.log('');
      }
    } else {
      console.log('\n✅ Valid contracts found! Sample data:');
      console.log('=' .repeat(60));
      
      for (let i = 0; i < Math.min(validContracts.length, 3); i++) {
        const contract = validContracts[i];
        console.log(`\n${i + 1}. Contract: ${contract.contractNumber || contract._id}`);
        console.log(`   Customer: ${contract.customerId?.fullName || 'N/A'}`);
        console.log(`   Email: ${contract.customerId?.email || 'N/A'}`);
        console.log(`   Status: ${contract.status}`);
        console.log(`   Vehicle: ${contract.vehicleDetails?.make || 'N/A'} ${contract.vehicleDetails?.model || 'N/A'}`);
        console.log(`   Created: ${new Date(contract.createdAt).toLocaleDateString()}`);
      }
    }
    
    // Test the API response format
    const apiResponse = {
      success: true,
      data: { contracts: validContracts },
      message: 'Contracts retrieved'
    };
    
    console.log(`\n📤 API would return:`);
    console.log(`   success: ${apiResponse.success}`);
    console.log(`   data.contracts.length: ${apiResponse.data.contracts.length}`);
    console.log(`   message: "${apiResponse.message}"`);
    
    // Check if there are any staff users
    const staffUsers = await User.find({ role: 'staff' }).select('fullName email').lean();
    console.log(`\n👨‍💼 Staff users in database: ${staffUsers.length}`);
    staffUsers.forEach((staff, index) => {
      console.log(`   ${index + 1}. ${staff.fullName} (${staff.email})`);
    });
    
  } catch (error) {
    console.error('❌ Error testing staff API:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

testStaffAPI().catch(console.error);