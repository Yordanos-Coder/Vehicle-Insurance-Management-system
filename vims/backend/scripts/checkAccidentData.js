import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env') });

const AccidentReportSchema = new mongoose.Schema({}, { strict: false });
const AccidentReport = mongoose.model('AccidentReport', AccidentReportSchema);

async function checkAccidentData() {
  try {
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/vims');
    console.log('✅ Connected to MongoDB\n');

    const count = await AccidentReport.countDocuments();
    console.log(`📊 Total accidents found: ${count}\n`);
    
    if (count === 0) {
      console.log('⚠️ No accidents found in database');
      await mongoose.connection.close();
      return;
    }

    const accidents = await AccidentReport.find().limit(2).lean();
    
    accidents.forEach((accident, index) => {
      console.log(`${'='.repeat(80)}`);
      console.log(`ACCIDENT ${index + 1}: ${accident.reportNumber || 'No Report Number'}`);
      console.log(`${'='.repeat(80)}`);
      console.log(`Status: ${accident.status}`);
      console.log(`\n📍 LOCATION FIELDS:`);
      console.log(`  location object:`, JSON.stringify(accident.location, null, 2));
      console.log(`  locationText:`, accident.locationText);
      console.log(`  accidentDetails.placeOfAccident:`, accident.accidentDetails?.placeOfAccident);
      
      console.log(`\n👤 CUSTOMER FIELDS:`);
      console.log(`  policyHolder:`, JSON.stringify(accident.policyHolder, null, 2));
      console.log(`  reportedBy:`, accident.reportedBy);
      console.log(`  customerId:`, accident.customerId);
      
      console.log(`\n🚗 VEHICLE FIELDS:`);
      console.log(`  insuredVehicle:`, JSON.stringify(accident.insuredVehicle, null, 2));
      console.log(`  primaryVehicle:`, JSON.stringify(accident.primaryVehicle, null, 2));
      
      console.log(`\n📅 INCIDENT FIELDS:`);
      console.log(`  incidentDate:`, accident.incidentDate);
      console.log(`  incidentTime:`, accident.incidentTime);
      console.log(`\n`);
    });

    await mongoose.connection.close();
    console.log('✅ Connection closed');
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkAccidentData();
