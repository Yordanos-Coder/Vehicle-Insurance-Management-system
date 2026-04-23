import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();
const policySchema = new mongoose.Schema({
  code: String,
  title: String,
  category: String,
  subCategory: String,
  description: String,
  premium: Number,
  premiumRatePercent: Number,
  compensation: {
    death: Number,
    injury: Number,
    propertyDamage: Number
  },
  shortTermRules: {
    upTo1MonthPct: Number,
    upTo2MonthPct: Number,
    upTo3MonthPct: Number
  },
  coverageType: String,
  status: String,
  createdAt: { type: Date, default: Date.now }
});

const Policy = mongoose.model('Policy', policySchema);

const samplePolicies = [
  {
    code: 'PC-1600',
    title: 'Private Car Insurance (≤1600cc)',
    category: 'Private Car',
    subCategory: '≤1600cc',
    description: 'Comprehensive insurance coverage for private cars with engine capacity up to 1600cc',
    premium: 2500,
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
    description: 'Premium insurance coverage for mid-range private cars',
    premium: 3500,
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
    code: 'CV-TAXI',
    title: 'Taxi & Ride-Share Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Taxi/Ride-Share',
    description: 'Specialized insurance for taxi and ride-sharing vehicles',
    premium: 4500,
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
    code: 'MC-STANDARD',
    title: 'Motorcycle Insurance (Standard)',
    category: 'Motorcycle',
    subCategory: 'Standard',
    description: 'Essential motorcycle insurance coverage',
    premium: 1200,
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
    code: 'TP-BASIC',
    title: 'Third Party Only (Basic)',
    category: 'Third Party',
    subCategory: 'Basic Coverage',
    description: 'Minimum required third-party liability insurance',
    premium: 800,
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
  }
];

async function seedDatabase() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/vims';
    await mongoose.connect(mongoURI);
    console.log('✅ Connected to MongoDB');

    console.log('🧹 Clearing existing policies...');
    await Policy.deleteMany({});
    
    console.log('📝 Inserting sample policies...');
    const result = await Policy.insertMany(samplePolicies);
    
    console.log(`✅ Successfully inserted ${result.length} policies`);
    const count = await Policy.countDocuments();
    console.log(`📊 Total policies in database: ${count}`);
    const policies = await Policy.find({}, 'code title category premium');
    console.log('\n📋 Inserted Policies:');
    policies.forEach(policy => {
      console.log(`  - ${policy.code}: ${policy.title} ($${policy.premium})`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('📡 Database connection closed');
  }
}

seedDatabase();