/**
 * Debug Script: Check Accident-Contract Linking
 * This script helps diagnose why contracts aren't showing up for accidents
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import AccidentReport from '../models/AccidentReport.js';
import Contract from '../models/Contract.js';
import User from '../models/user.js';

dotenv.config();

const debugAccidentContracts = async () => {
  try {
    console.log('🔍 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Get all accidents
    const accidents = await AccidentReport.find()
      .populate('customerId', 'fullName email _id')
      .populate('policyId', 'contractNumber status _id')
      .limit(10)
      .sort({ createdAt: -1 });

    console.log(`📋 Found ${accidents.length} recent accidents\n`);

    for (const accident of accidents) {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log(`🚗 Accident: ${accident.reportNumber || accident._id}`);
      console.log(`   Status: ${accident.status}`);
      
      // Check customer
      if (accident.customerId) {
        console.log(`   👤 Customer: ${accident.customerId.fullName} (${accident.customerId._id})`);
        
        // Find all contracts for this customer
        const customerContracts = await Contract.find({ 
          customerId: accident.customerId._id 
        });
        
        console.log(`   📄 Customer has ${customerContracts.length} contract(s):`);
        
        if (customerContracts.length > 0) {
          customerContracts.forEach((contract, index) => {
            console.log(`      ${index + 1}. ${contract.contractNumber || contract._id}`);
            console.log(`         Status: ${contract.status}`);
            console.log(`         Vehicle: ${contract.vehicle?.plateNumber || contract.vehicleDetails?.plateNumber || 'N/A'}`);
            console.log(`         Created: ${contract.createdAt?.toLocaleDateString()}`);
          });
          
          // Check if accident has policyId linked
          if (accident.policyId) {
            console.log(`   ✅ Accident IS linked to contract: ${accident.policyId.contractNumber || accident.policyId._id}`);
            console.log(`      Contract Status: ${accident.policyId.status}`);
          } else {
            console.log(`   ⚠️  Accident NOT linked to any contract`);
            console.log(`   💡 Suggestion: Link accident to contract ID: ${customerContracts[0]._id}`);
          }
        } else {
          console.log(`   ❌ No contracts found for this customer`);
          console.log(`   💡 Customer needs to create a contract first`);
        }
      } else {
        console.log(`   ❌ No customer linked to this accident`);
      }
      
      console.log('');
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📊 SUMMARY');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    const totalAccidents = await AccidentReport.countDocuments();
    const accidentsWithContracts = await AccidentReport.countDocuments({ policyId: { $exists: true, $ne: null } });
    const accidentsWithoutContracts = totalAccidents - accidentsWithContracts;
    
    console.log(`Total Accidents: ${totalAccidents}`);
    console.log(`With Contracts: ${accidentsWithContracts}`);
    console.log(`Without Contracts: ${accidentsWithoutContracts}`);
    
    const totalContracts = await Contract.countDocuments();
    const activeContracts = await Contract.countDocuments({ status: 'active' });
    const approvedContracts = await Contract.countDocuments({ status: 'approved' });
    
    console.log(`\nTotal Contracts: ${totalContracts}`);
    console.log(`Active Contracts: ${activeContracts}`);
    console.log(`Approved Contracts: ${approvedContracts}`);
    
    // Check for orphaned accidents (accidents without customers)
    const orphanedAccidents = await AccidentReport.countDocuments({ 
      customerId: { $exists: false } 
    });
    
    if (orphanedAccidents > 0) {
      console.log(`\n⚠️  Warning: ${orphanedAccidents} accidents have no customer linked`);
    }
    
    console.log('\n✅ Debug complete!');
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
  }
};

debugAccidentContracts();
