import mongoose from 'mongoose';
import Policy from '../models/policy.js';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/vims';
    console.log('Connecting to MongoDB:', mongoURI);
    await mongoose.connect(mongoURI);
    console.log('✅ MongoDB Connected for seeding');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

const insurancePolicies = [

  {
    code: 'PC-1600',
    title: 'Private Car Insurance (≤1600cc)',
    category: 'Private Car',
    subCategory: '≤1600cc',
    description: 'Comprehensive insurance coverage for private cars with engine capacity up to 1600cc. Includes third-party liability, collision, theft, and fire protection.',
    premium: 137500,
    premiumRatePercent: 3.5,
    compensation: {
      death: 50000,
      injury: 25000,
      propertyDamage: 15000
    },
    shortTermRules: {
      upTo1MonthPct: 25,
      upTo2MonthPct: 40,
      upTo3MonthPct: 55
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'PC-2000',
    title: 'Private Car Insurance (1601-2000cc)',
    category: 'Private Car',
    subCategory: '1601-2000cc',
    description: 'Premium insurance coverage for mid-range private cars. Enhanced protection with higher compensation limits and additional benefits.',
    premium: 192500,
    premiumRatePercent: 4.0,
    compensation: {
      death: 75000,
      injury: 35000,
      propertyDamage: 20000
    },
    shortTermRules: {
      upTo1MonthPct: 25,
      upTo2MonthPct: 40,
      upTo3MonthPct: 55
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'PC-3000',
    title: 'Private Car Insurance (2001-3000cc)',
    category: 'Private Car',
    subCategory: '2001-3000cc',
    description: 'Luxury car insurance with premium coverage. Includes roadside assistance, rental car coverage, and enhanced theft protection.',
    premium: 275000,
    premiumRatePercent: 4.5,
    compensation: {
      death: 100000,
      injury: 50000,
      propertyDamage: 30000
    },
    shortTermRules: {
      upTo1MonthPct: 30,
      upTo2MonthPct: 45,
      upTo3MonthPct: 60
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'PC-LUXURY',
    title: 'Luxury Car Insurance (>3000cc)',
    category: 'Private Car',
    subCategory: '>3000cc',
    description: 'Premium luxury vehicle insurance with maximum coverage limits. Includes concierge services, worldwide coverage, and premium replacement vehicles.',
    premium: 440000,
    premiumRatePercent: 5.0,
    compensation: {
      death: 150000,
      injury: 75000,
      propertyDamage: 50000
    },
    shortTermRules: {
      upTo1MonthPct: 35,
      upTo2MonthPct: 50,
      upTo3MonthPct: 65
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'CV-TAXI',
    title: 'Taxi & Ride-Share Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Taxi/Ride-Share',
    description: 'Specialized insurance for taxi and ride-sharing vehicles. Covers commercial use, passenger liability, and business interruption.',
    premium: 247500,
    premiumRatePercent: 6.0,
    compensation: {
      death: 80000,
      injury: 40000,
      propertyDamage: 25000
    },
    shortTermRules: {
      upTo1MonthPct: 30,
      upTo2MonthPct: 45,
      upTo3MonthPct: 60
    },
    coverageType: 'commercial',
    status: 'active'
  },
  {
    code: 'CV-TRUCK',
    title: 'Truck & Heavy Vehicle Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Truck/Heavy Vehicle',
    description: 'Comprehensive coverage for trucks and heavy commercial vehicles. Includes cargo protection and enhanced liability coverage.',
    premium: 412500,
    premiumRatePercent: 7.0,
    compensation: {
      death: 120000,
      injury: 60000,
      propertyDamage: 40000
    },
    shortTermRules: {
      upTo1MonthPct: 35,
      upTo2MonthPct: 50,
      upTo3MonthPct: 65
    },
    coverageType: 'commercial',
    status: 'active'
  },
  {
    code: 'CV-BUS',
    title: 'Bus & Public Transport Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Bus/Public Transport',
    description: 'Specialized insurance for buses and public transportation vehicles. Enhanced passenger protection and route-specific coverage.',
    premium: 550000,
    premiumRatePercent: 8.0,
    compensation: {
      death: 200000,
      injury: 100000,
      propertyDamage: 60000
    },
    shortTermRules: {
      upTo1MonthPct: 40,
      upTo2MonthPct: 55,
      upTo3MonthPct: 70
    },
    coverageType: 'commercial',
    status: 'active'
  },
  {
    code: 'MC-STANDARD',
    title: 'Motorcycle Insurance (Standard)',
    category: 'Motorcycle',
    subCategory: 'Standard',
    description: 'Essential motorcycle insurance coverage. Includes third-party liability, theft protection, and accident coverage.',
    premium: 66000,
    premiumRatePercent: 4.0,
    compensation: {
      death: 30000,
      injury: 15000,
      propertyDamage: 8000
    },
    shortTermRules: {
      upTo1MonthPct: 25,
      upTo2MonthPct: 40,
      upTo3MonthPct: 55
    },
    coverageType: 'standard',
    status: 'active'
  },
  {
    code: 'MC-PREMIUM',
    title: 'Motorcycle Insurance (Premium)',
    category: 'Motorcycle',
    subCategory: 'Premium',
    description: 'Enhanced motorcycle insurance with comprehensive coverage. Includes gear protection, roadside assistance, and enhanced medical coverage.',
    premium: 110000,
    premiumRatePercent: 5.0,
    compensation: {
      death: 50000,
      injury: 25000,
      propertyDamage: 12000
    },
    shortTermRules: {
      upTo1MonthPct: 30,
      upTo2MonthPct: 45,
      upTo3MonthPct: 60
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'TP-BASIC',
    title: 'Third Party Only (Basic)',
    category: 'Third Party',
    subCategory: 'Basic Coverage',
    description: 'Minimum required third-party liability insurance. Covers damages to other vehicles and property in accidents you cause.',
    premium: 44000,
    premiumRatePercent: 2.0,
    compensation: {
      death: 25000,
      injury: 12000,
      propertyDamage: 5000
    },
    shortTermRules: {
      upTo1MonthPct: 20,
      upTo2MonthPct: 35,
      upTo3MonthPct: 50
    },
    coverageType: 'third-party',
    status: 'active'
  },
  {
    code: 'TP-ENHANCED',
    title: 'Third Party Plus (Enhanced)',
    category: 'Third Party',
    subCategory: 'Enhanced Coverage',
    description: 'Enhanced third-party coverage with fire and theft protection. Includes legal assistance and emergency services.',
    premium: 82500,
    premiumRatePercent: 3.0,
    compensation: {
      death: 40000,
      injury: 20000,
      propertyDamage: 10000
    },
    shortTermRules: {
      upTo1MonthPct: 25,
      upTo2MonthPct: 40,
      upTo3MonthPct: 55
    },
    coverageType: 'third-party-plus',
    status: 'active'
  },
  {
    code: 'SV-ELECTRIC',
    title: 'Electric Vehicle Insurance',
    category: 'Special Vehicle',
    subCategory: 'Electric Vehicle',
    description: 'Specialized insurance for electric vehicles. Includes battery coverage, charging station protection, and eco-friendly benefits.',
    premium: 165000,
    premiumRatePercent: 3.0,
    compensation: {
      death: 60000,
      injury: 30000,
      propertyDamage: 20000
    },
    shortTermRules: {
      upTo1MonthPct: 25,
      upTo2MonthPct: 40,
      upTo3MonthPct: 55
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'SV-CLASSIC',
    title: 'Classic & Vintage Car Insurance',
    category: 'Special Vehicle',
    subCategory: 'Classic/Vintage',
    description: 'Specialized coverage for classic and vintage vehicles. Includes agreed value coverage and restoration protection.',
    premium: 220000,
    premiumRatePercent: 4.0,
    compensation: {
      death: 70000,
      injury: 35000,
      propertyDamage: 25000
    },
    shortTermRules: {
      upTo1MonthPct: 30,
      upTo2MonthPct: 45,
      upTo3MonthPct: 60
    },
    coverageType: 'agreed-value',
    status: 'active'
  }
];

const seedPolicies = async () => {
  try {
    console.log('🌱 Starting policy seeding...');
    const existingCount = await Policy.countDocuments();
    console.log(`📊 Current policies in database: ${existingCount}`);
    const deleteResult = await Policy.deleteMany({ 
      policyNumber: { $exists: false },
      customer: { $exists: false }
    });
    console.log(`🗑️ Cleared ${deleteResult.deletedCount} existing policy templates`);
    console.log('📝 Inserting new policy templates...');
    const insertedPolicies = await Policy.insertMany(insurancePolicies);
    console.log(`✅ Successfully seeded ${insertedPolicies.length} insurance policies`);
    const newCount = await Policy.countDocuments();
    console.log(`📊 Total policies after seeding: ${newCount}`);
    console.log('\n📋 Policy Summary:');
    const categories = [...new Set(insurancePolicies.map(p => p.category))];
    categories.forEach(category => {
      const categoryPolicies = insurancePolicies.filter(p => p.category === category);
      console.log(`  ${category}: ${categoryPolicies.length} policies`);
      categoryPolicies.forEach(policy => {
        console.log(`    - ${policy.title} (${policy.code}) - $${policy.premium}`);
      });
    });
    
    console.log('\n🎉 Policy seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding policies:', error);
    console.error('Error details:', error.message);
    if (error.writeErrors) {
      console.error('Write errors:', error.writeErrors);
    }
  } finally {
    await mongoose.connection.close();
    console.log('📡 Database connection closed');
  }
};
const runSeeding = async () => {
  await connectDB();
  await seedPolicies();
};
if (import.meta.url === `file://${process.argv[1]}`) {
  runSeeding();
}

export { seedPolicies, insurancePolicies };