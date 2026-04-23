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
const comprehensiveEthiopianPolicies = [

  {
    code: 'PC-COMPACT',
    title: 'Compact Car Insurance (≤1000cc)',
    category: 'Private Car',
    subCategory: 'Compact (≤1000cc)',
    description: 'Affordable insurance for small compact cars. Perfect for city driving and first-time car owners. Includes third-party liability, fire, and theft protection.',
    premium: 55000,
    premiumRatePercent: 2.5,
    compensation: {
      death: 2750000,
      injury: 1375000,
      propertyDamage: 825000
    },
    shortTermRules: {
      upTo1MonthPct: 20,
      upTo2MonthPct: 35,
      upTo3MonthPct: 50
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'PC-SMALL',
    title: 'Small Car Insurance (1001-1300cc)',
    category: 'Private Car',
    subCategory: 'Small (1001-1300cc)',
    description: 'Comprehensive coverage for small family cars. Ideal for daily commuting and urban use. Includes roadside assistance and emergency services.',
    premium: 82500,
    premiumRatePercent: 3.0,
    compensation: {
      death: 3300000,
      injury: 1650000,
      propertyDamage: 1100000
    },
    shortTermRules: {
      upTo1MonthPct: 22,
      upTo2MonthPct: 37,
      upTo3MonthPct: 52
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'PC-MEDIUM',
    title: 'Medium Car Insurance (1301-1600cc)',
    category: 'Private Car',
    subCategory: 'Medium (1301-1600cc)',
    description: 'Standard comprehensive insurance for medium-sized vehicles. Popular choice for family cars with enhanced protection and benefits.',
    premium: 137500,
    premiumRatePercent: 3.5,
    compensation: {
      death: 2750000,
      injury: 1375000,
      propertyDamage: 825000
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
    code: 'PC-LARGE',
    title: 'Large Car Insurance (1601-2000cc)',
    category: 'Private Car',
    subCategory: 'Large (1601-2000cc)',
    description: 'Premium insurance coverage for larger private cars. Enhanced protection with higher compensation limits and additional benefits.',
    premium: 192500,
    premiumRatePercent: 4.0,
    compensation: {
      death: 4125000,
      injury: 1925000,
      propertyDamage: 1100000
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
    code: 'PC-EXECUTIVE',
    title: 'Executive Car Insurance (2001-3000cc)',
    category: 'Private Car',
    subCategory: 'Executive (2001-3000cc)',
    description: 'Executive-level insurance for premium vehicles. Includes VIP services, premium replacement vehicles, and enhanced coverage limits.',
    premium: 275000,
    premiumRatePercent: 4.5,
    compensation: {
      death: 5500000,
      injury: 2750000,
      propertyDamage: 1650000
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
    subCategory: 'Luxury (>3000cc)',
    description: 'Ultra-premium luxury vehicle insurance with maximum coverage. Includes concierge services, worldwide coverage, and premium replacement vehicles.',
    premium: 440000,
    premiumRatePercent: 5.0,
    compensation: {
      death: 8250000,
      injury: 4125000,
      propertyDamage: 2750000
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
    code: 'SUV-COMPACT',
    title: 'Compact SUV Insurance',
    category: 'SUV/4WD',
    subCategory: 'Compact SUV',
    description: 'Specialized insurance for compact SUVs and crossovers. Perfect for urban and light off-road use with enhanced protection.',
    premium: 220000,
    premiumRatePercent: 4.0,
    compensation: {
      death: 4400000,
      injury: 2200000,
      propertyDamage: 1320000
    },
    shortTermRules: {
      upTo1MonthPct: 28,
      upTo2MonthPct: 43,
      upTo3MonthPct: 58
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'SUV-FULL',
    title: 'Full-Size SUV Insurance',
    category: 'SUV/4WD',
    subCategory: 'Full-Size SUV',
    description: 'Comprehensive coverage for full-size SUVs and 4WD vehicles. Includes off-road coverage and enhanced towing protection.',
    premium: 330000,
    premiumRatePercent: 4.8,
    compensation: {
      death: 6600000,
      injury: 3300000,
      propertyDamage: 1980000
    },
    shortTermRules: {
      upTo1MonthPct: 32,
      upTo2MonthPct: 47,
      upTo3MonthPct: 62
    },
    coverageType: 'comprehensive',
    status: 'active'
  },
  {
    code: 'CV-TAXI-STANDARD',
    title: 'Standard Taxi Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Taxi - Standard',
    description: 'Essential insurance for standard taxi operations. Covers commercial use, passenger liability, and business operations.',
    premium: 247500,
    premiumRatePercent: 6.0,
    compensation: {
      death: 4400000,
      injury: 2200000,
      propertyDamage: 1375000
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
    code: 'CV-TAXI-PREMIUM',
    title: 'Premium Taxi Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Taxi - Premium',
    description: 'Enhanced taxi insurance with premium services. Includes ride-sharing coverage, enhanced passenger protection, and business interruption.',
    premium: 330000,
    premiumRatePercent: 7.0,
    compensation: {
      death: 6600000,
      injury: 3300000,
      propertyDamage: 1980000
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
    code: 'CV-MINIBUS',
    title: 'Minibus Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Minibus (12-25 seats)',
    description: 'Specialized insurance for minibuses and small public transport vehicles. Enhanced passenger protection and route coverage.',
    premium: 440000,
    premiumRatePercent: 7.5,
    compensation: {
      death: 8800000,
      injury: 4400000,
      propertyDamage: 2640000
    },
    shortTermRules: {
      upTo1MonthPct: 38,
      upTo2MonthPct: 53,
      upTo3MonthPct: 68
    },
    coverageType: 'commercial',
    status: 'active'
  },
  {
    code: 'CV-BUS-CITY',
    title: 'City Bus Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'City Bus (26-50 seats)',
    description: 'Comprehensive insurance for city buses and urban public transport. Maximum passenger protection and operational coverage.',
    premium: 550000,
    premiumRatePercent: 8.0,
    compensation: {
      death: 11000000,
      injury: 5500000,
      propertyDamage: 3300000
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
    code: 'CV-BUS-INTERCITY',
    title: 'Intercity Bus Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Intercity Bus (>50 seats)',
    description: 'Premium insurance for large intercity buses. Includes long-distance travel coverage, enhanced passenger protection, and nationwide coverage.',
    premium: 770000,
    premiumRatePercent: 9.0,
    compensation: {
      death: 15400000,
      injury: 7700000,
      propertyDamage: 4620000
    },
    shortTermRules: {
      upTo1MonthPct: 45,
      upTo2MonthPct: 60,
      upTo3MonthPct: 75
    },
    coverageType: 'commercial',
    status: 'active'
  },
  {
    code: 'CV-TRUCK-LIGHT',
    title: 'Light Truck Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Light Truck (≤3.5 tons)',
    description: 'Insurance for light commercial trucks and delivery vehicles. Includes cargo protection and business use coverage.',
    premium: 275000,
    premiumRatePercent: 5.5,
    compensation: {
      death: 5500000,
      injury: 2750000,
      propertyDamage: 1650000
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
    code: 'CV-TRUCK-MEDIUM',
    title: 'Medium Truck Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Medium Truck (3.6-12 tons)',
    description: 'Comprehensive coverage for medium-sized trucks. Enhanced cargo protection and commercial liability coverage.',
    premium: 412500,
    premiumRatePercent: 7.0,
    compensation: {
      death: 6600000,
      injury: 3300000,
      propertyDamage: 2200000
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
    code: 'CV-TRUCK-HEAVY',
    title: 'Heavy Truck Insurance',
    category: 'Commercial Vehicle',
    subCategory: 'Heavy Truck (>12 tons)',
    description: 'Premium insurance for heavy trucks and trailers. Maximum cargo protection and enhanced commercial liability.',
    premium: 660000,
    premiumRatePercent: 8.5,
    compensation: {
      death: 13200000,
      injury: 6600000,
      propertyDamage: 4400000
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
    code: 'MC-SCOOTER',
    title: 'Scooter Insurance (≤125cc)',
    category: 'Motorcycle',
    subCategory: 'Scooter (≤125cc)',
    description: 'Affordable insurance for scooters and small motorcycles. Perfect for urban commuting and delivery services.',
    premium: 33000,
    premiumRatePercent: 3.0,
    compensation: {
      death: 1650000,
      injury: 825000,
      propertyDamage: 440000
    },
    shortTermRules: {
      upTo1MonthPct: 20,
      upTo2MonthPct: 35,
      upTo3MonthPct: 50
    },
    coverageType: 'standard',
    status: 'active'
  },
  {
    code: 'MC-STANDARD',
    title: 'Standard Motorcycle Insurance (126-250cc)',
    category: 'Motorcycle',
    subCategory: 'Standard (126-250cc)',
    description: 'Essential motorcycle insurance coverage. Includes third-party liability, theft protection, and accident coverage.',
    premium: 66000,
    premiumRatePercent: 4.0,
    compensation: {
      death: 1650000,
      injury: 825000,
      propertyDamage: 440000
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
    title: 'Premium Motorcycle Insurance (251-500cc)',
    category: 'Motorcycle',
    subCategory: 'Premium (251-500cc)',
    description: 'Enhanced motorcycle insurance with comprehensive coverage. Includes gear protection, roadside assistance, and enhanced medical coverage.',
    premium: 110000,
    premiumRatePercent: 5.0,
    compensation: {
      death: 2750000,
      injury: 1375000,
      propertyDamage: 660000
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
    code: 'MC-SPORT',
    title: 'Sport Motorcycle Insurance (>500cc)',
    category: 'Motorcycle',
    subCategory: 'Sport (>500cc)',
    description: 'Specialized insurance for high-performance motorcycles. Enhanced coverage for sport bikes with premium protection.',
    premium: 165000,
    premiumRatePercent: 6.0,
    compensation: {
      death: 3300000,
      injury: 1650000,
      propertyDamage: 990000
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
    code: 'TP-BASIC',
    title: 'Third Party Basic Coverage',
    category: 'Third Party',
    subCategory: 'Basic Liability',
    description: 'Minimum required third-party liability insurance. Covers damages to other vehicles and property in accidents you cause.',
    premium: 44000,
    premiumRatePercent: 2.0,
    compensation: {
      death: 1375000,
      injury: 660000,
      propertyDamage: 275000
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
    title: 'Third Party Enhanced Coverage',
    category: 'Third Party',
    subCategory: 'Enhanced Liability',
    description: 'Enhanced third-party coverage with higher limits. Includes legal assistance and emergency services.',
    premium: 82500,
    premiumRatePercent: 3.0,
    compensation: {
      death: 2200000,
      injury: 1100000,
      propertyDamage: 550000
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
    code: 'TP-FIRE-THEFT',
    title: 'Third Party + Fire & Theft',
    category: 'Third Party',
    subCategory: 'Fire & Theft Protection',
    description: 'Third-party coverage plus fire and theft protection. Good balance of protection and affordability.',
    premium: 137500,
    premiumRatePercent: 3.5,
    compensation: {
      death: 2750000,
      injury: 1375000,
      propertyDamage: 825000
    },
    shortTermRules: {
      upTo1MonthPct: 28,
      upTo2MonthPct: 43,
      upTo3MonthPct: 58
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
      death: 3300000,
      injury: 1650000,
      propertyDamage: 1100000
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
    code: 'SV-HYBRID',
    title: 'Hybrid Vehicle Insurance',
    category: 'Special Vehicle',
    subCategory: 'Hybrid Vehicle',
    description: 'Comprehensive coverage for hybrid vehicles. Includes specialized hybrid system coverage and eco-friendly discounts.',
    premium: 192500,
    premiumRatePercent: 3.5,
    compensation: {
      death: 3850000,
      injury: 1925000,
      propertyDamage: 1155000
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
    subCategory: 'Classic/Vintage (>25 years)',
    description: 'Specialized coverage for classic and vintage vehicles. Includes agreed value coverage and restoration protection.',
    premium: 220000,
    premiumRatePercent: 4.0,
    compensation: {
      death: 3850000,
      injury: 1925000,
      propertyDamage: 1375000
    },
    shortTermRules: {
      upTo1MonthPct: 30,
      upTo2MonthPct: 45,
      upTo3MonthPct: 60
    },
    coverageType: 'agreed-value',
    status: 'active'
  },
  {
    code: 'SV-DIPLOMATIC',
    title: 'Diplomatic Vehicle Insurance',
    category: 'Special Vehicle',
    subCategory: 'Diplomatic/Embassy',
    description: 'Specialized insurance for diplomatic and embassy vehicles. Includes international coverage and diplomatic protocols.',
    premium: 550000,
    premiumRatePercent: 4.5,
    compensation: {
      death: 11000000,
      injury: 5500000,
      propertyDamage: 3300000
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
    code: 'AG-TRACTOR',
    title: 'Agricultural Tractor Insurance',
    category: 'Agricultural Vehicle',
    subCategory: 'Tractor',
    description: 'Specialized insurance for agricultural tractors and farm equipment. Includes field operation coverage and equipment protection.',
    premium: 110000,
    premiumRatePercent: 4.0,
    compensation: {
      death: 2200000,
      injury: 1100000,
      propertyDamage: 660000
    },
    shortTermRules: {
      upTo1MonthPct: 25,
      upTo2MonthPct: 40,
      upTo3MonthPct: 55
    },
    coverageType: 'specialized',
    status: 'active'
  },
  {
    code: 'CN-EXCAVATOR',
    title: 'Construction Equipment Insurance',
    category: 'Construction Vehicle',
    subCategory: 'Heavy Equipment',
    description: 'Comprehensive insurance for construction equipment and heavy machinery. Includes site operation coverage and equipment protection.',
    premium: 330000,
    premiumRatePercent: 6.0,
    compensation: {
      death: 6600000,
      injury: 3300000,
      propertyDamage: 1980000
    },
    shortTermRules: {
      upTo1MonthPct: 35,
      upTo2MonthPct: 50,
      upTo3MonthPct: 65
    },
    coverageType: 'specialized',
    status: 'active'
  }
];

const seedExpandedPolicies = async () => {
  try {
    console.log('🌱 Starting expanded policy seeding...');
    const existingCount = await Policy.countDocuments();
    console.log(`📊 Current policies in database: ${existingCount}`);
    const deleteResult = await Policy.deleteMany({ 
      policyNumber: { $exists: false },
      customer: { $exists: false }
    });
    console.log(`🗑️ Cleared ${deleteResult.deletedCount} existing policy templates`);
    console.log('📝 Inserting comprehensive Ethiopian policy templates...');
    const insertedPolicies = await Policy.insertMany(comprehensiveEthiopianPolicies);
    console.log(`✅ Successfully seeded ${insertedPolicies.length} comprehensive insurance policies`);
    const newCount = await Policy.countDocuments();
    console.log(`📊 Total policies after seeding: ${newCount}`);
    console.log('\n📋 Comprehensive Policy Summary:');
    const categories = [...new Set(comprehensiveEthiopianPolicies.map(p => p.category))];
    categories.forEach(category => {
      const categoryPolicies = comprehensiveEthiopianPolicies.filter(p => p.category === category);
      console.log(`\n  ${category}: ${categoryPolicies.length} policies`);
      categoryPolicies.forEach(policy => {
        console.log(`    - ${policy.title} (${policy.code}) - ብር ${policy.premium.toLocaleString()}`);
      });
    });
    
    console.log('\n🎉 Comprehensive Ethiopian policy seeding completed successfully!');
    console.log(`💰 Total premium range: ብር ${Math.min(...comprehensiveEthiopianPolicies.map(p => p.premium)).toLocaleString()} - ብር ${Math.max(...comprehensiveEthiopianPolicies.map(p => p.premium)).toLocaleString()}`);
    
  } catch (error) {
    console.error('❌ Error seeding comprehensive policies:', error);
    console.error('Error details:', error.message);
    if (error.writeErrors) {
      console.error('Write errors:', error.writeErrors);
    }
  } finally {
    await mongoose.connection.close();
    console.log('📡 Database connection closed');
  }
};
connectDB().then(() => {
  seedExpandedPolicies();
});

export { comprehensiveEthiopianPolicies };