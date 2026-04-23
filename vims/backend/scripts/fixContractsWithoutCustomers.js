import mongoose from 'mongoose';
import Contract from '../models/Contract.js';
import User from '../models/user.js';
import dotenv from 'dotenv';

dotenv.config();

const fixContractsWithoutCustomers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');
    const contractsWithoutCustomers = await Contract.find({
      customerId: null
    });

    console.log(`Found ${contractsWithoutCustomers.length} contracts without customers`);

    if (contractsWithoutCustomers.length === 0) {
      console.log('No contracts need fixing');
      return;
    }
    let defaultCustomer = await User.findOne({ 
      role: 'customer',
      email: 'default.customer@vims.com'
    });

    if (!defaultCustomer) {
      console.log('Creating default customer...');
      defaultCustomer = new User({
        fullName: 'Default Customer',
        email: 'default.customer@vims.com',
        password: 'defaultpassword123',
        phone: '+251911000000',
        role: 'customer',
        isActive: true,
        isEmailVerified: true
      });
      await defaultCustomer.save();
      console.log('Default customer created');
    }
    const updateResult = await Contract.updateMany(
      { customerId: null },
      { customerId: defaultCustomer._id }
    );

    console.log(`Updated ${updateResult.modifiedCount} contracts with default customer`);
    const remainingBrokenContracts = await Contract.countDocuments({
      customerId: null
    });

    console.log(`Remaining contracts without customers: ${remainingBrokenContracts}`);
    const readyForPayment = await Contract.find({
      status: { $in: ['premium_calculated', 'payment_pending'] },
      customerId: { $ne: null }
    }).populate('customerId', 'fullName email');

    console.log('\n=== CONTRACTS READY FOR PAYMENT REMINDERS ===');
    readyForPayment.forEach(contract => {
      console.log(`${contract.contractNumber}: ${contract.status} - ${contract.customerId?.fullName}`);
    });

  } catch (error) {
    console.error('Error fixing contracts:', error);
  } finally {
    await mongoose.disconnect();
    console.log('\nDisconnected from MongoDB');
  }
};

fixContractsWithoutCustomers();