import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Contract from '../models/Contract.js';
import User from '../models/user.js';

dotenv.config();

async function testPaymentData() {
  try {
    console.log('🔌 Connecting to database...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to database\n');

    // Find a customer user
    console.log('👤 Finding customer users...');
    const customers = await User.find({ role: 'customer' }).limit(5);
    console.log(`Found ${customers.length} customers\n`);

    if (customers.length === 0) {
      console.log('❌ No customers found');
      process.exit(0);
    }

    // Check contracts for each customer
    for (const customer of customers) {
      console.log(`\n📋 Checking contracts for: ${customer.fullName} (${customer.email})`);
      
      const contracts = await Contract.find({ customerId: customer._id })
        .select('contractNumber status premiumAmount premiumCalculation policyType')
        .limit(3);

      if (contracts.length === 0) {
        console.log('  ❌ No contracts found');
        continue;
      }

      console.log(`  Found ${contracts.length} contracts:`);
      
      contracts.forEach((contract, index) => {
        const amount = contract.premiumAmount || contract.premiumCalculation?.annualPremiumAmount || 0;
        
        console.log(`\n  Contract ${index + 1}:`);
        console.log(`    ID: ${contract._id}`);
        console.log(`    Number: ${contract.contractNumber}`);
        console.log(`    Status: ${contract.status}`);
        console.log(`    Policy Type: ${contract.policyType}`);
        console.log(`    Premium Amount: ${contract.premiumAmount || 'NOT SET'}`);
        console.log(`    Premium Calculation: ${contract.premiumCalculation ? 'EXISTS' : 'NOT SET'}`);
        if (contract.premiumCalculation) {
          console.log(`      Annual Premium: ${contract.premiumCalculation.annualPremiumAmount || 'NOT SET'}`);
        }
        console.log(`    Calculated Amount: ${amount} ETB`);
        console.log(`    Can Pay: ${amount > 0 && ['pending_payment', 'draft'].includes(contract.status) ? '✅ YES' : '❌ NO'}`);
        
        if (amount > 0 && ['pending_payment', 'draft'].includes(contract.status)) {
          console.log(`\n    💡 Test payment data:`);
          console.log(`    {`);
          console.log(`      contractId: "${contract._id}",`);
          console.log(`      amount: ${amount},`);
          console.log(`      description: "Premium payment for contract ${contract.contractNumber}"`);
          console.log(`    }`);
        }
      });
    }

    console.log('\n\n📊 Summary:');
    const allContracts = await Contract.find();
    const withAmount = allContracts.filter(c => {
      const amount = c.premiumAmount || c.premiumCalculation?.annualPremiumAmount || 0;
      return amount > 0;
    });
    const payable = allContracts.filter(c => {
      const amount = c.premiumAmount || c.premiumCalculation?.annualPremiumAmount || 0;
      return amount > 0 && ['pending_payment', 'draft'].includes(c.status);
    });

    console.log(`Total contracts: ${allContracts.length}`);
    console.log(`Contracts with amount: ${withAmount.length}`);
    console.log(`Payable contracts: ${payable.length}`);

    if (payable.length === 0) {
      console.log('\n⚠️  WARNING: No contracts are ready for payment!');
      console.log('   Contracts need:');
      console.log('   1. Status: "pending_payment" or "draft"');
      console.log('   2. Premium amount > 0');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from database');
  }
}

testPaymentData();
