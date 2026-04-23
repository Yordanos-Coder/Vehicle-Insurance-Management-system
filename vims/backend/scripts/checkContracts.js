#!/usr/bin/env node

/**
 * Check Contracts Script
 * 
 * This script checks if there are any contracts in the database
 * and shows their basic information to help debug the "No contracts found" issue.
 */

import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

// Import models
import Contract from '../models/Contract.js';
import User from '../models/user.js';

async function checkContracts() {
  try {
    console.log('🔍 Checking contracts in database...\n');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Get total contract count
    const totalContracts = await Contract.countDocuments();
    console.log(`📊 Total contracts in database: ${totalContracts}`);
    
    if (totalContracts === 0) {
      console.log('❌ No contracts found in database!');
      console.log('💡 This explains why the staff dashboard shows "No contracts found"');
      console.log('\n🔧 To fix this, you need to:');
      console.log('1. Create some test contracts through the customer interface');
      console.log('2. Or run a seeding script to populate sample data');
      return;
    }
    
    // Get contracts with customer info
    const contracts = await Contract.find()
      .populate('customerId', 'fullName email phone role')
      .limit(10)
      .lean();
    
    console.log(`\n📋 Sample contracts (showing first 10):`);
    console.log('=' .repeat(80));
    
    contracts.forEach((contract, index) => {
      console.log(`\n${index + 1}. Contract ID: ${contract._id}`);
      console.log(`   Contract Number: ${contract.contractNumber || 'N/A'}`);
      console.log(`   Status: ${contract.status || 'N/A'}`);
      console.log(`   Customer: ${contract.customerId ? 
        `${contract.customerId.fullName} (${contract.customerId.email})` : 
        'NO CUSTOMER LINKED'}`);
      console.log(`   Vehicle: ${contract.vehicleDetails?.make || 'N/A'} ${contract.vehicleDetails?.model || 'N/A'}`);
      console.log(`   Created: ${contract.createdAt ? new Date(contract.createdAt).toLocaleDateString() : 'N/A'}`);
      console.log(`   Premium: ${contract.premiumAmount || 0} ETB`);
    });
    
    // Check for contracts without customers
    const contractsWithoutCustomers = await Contract.countDocuments({ customerId: null });
    if (contractsWithoutCustomers > 0) {
      console.log(`\n⚠️  Warning: ${contractsWithoutCustomers} contracts have no customer linked!`);
      console.log('   These contracts will be filtered out by the staff API');
    }
    
    // Check customer count
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    console.log(`\n👥 Total customers in database: ${totalCustomers}`);
    
    // Check staff count
    const totalStaff = await User.countDocuments({ role: 'staff' });
    console.log(`👨‍💼 Total staff in database: ${totalStaff}`);
    
    console.log('\n✅ Database check completed!');
    
  } catch (error) {
    console.error('❌ Error checking contracts:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

checkContracts().catch(console.error);