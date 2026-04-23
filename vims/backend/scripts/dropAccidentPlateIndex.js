/**
 * Script to drop the unique index on primaryVehicle.plateNumber
 * This allows multiple accident reports for the same vehicle
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vims';

async function dropPlateNumberIndex() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const collection = db.collection('accidentreports');

    console.log('\n📋 Listing current indexes...');
    const indexes = await collection.indexes();
    console.log('Current indexes:', JSON.stringify(indexes, null, 2));

    // Find and drop the unique plate number index
    const plateIndexName = indexes.find(idx => 
      idx.key && idx.key['primaryVehicle.plateNumber'] && idx.unique
    )?.name;

    if (plateIndexName) {
      console.log(`\n🗑️  Dropping unique index: ${plateIndexName}`);
      await collection.dropIndex(plateIndexName);
      console.log('✅ Unique index dropped successfully');
    } else {
      console.log('\n⚠️  No unique plate number index found');
    }

    // Create non-unique index for performance
    console.log('\n📊 Creating non-unique index for plate number...');
    await collection.createIndex({ 'primaryVehicle.plateNumber': 1 });
    console.log('✅ Non-unique index created');

    console.log('\n📋 Final indexes:');
    const finalIndexes = await collection.indexes();
    console.log(JSON.stringify(finalIndexes, null, 2));

    console.log('\n✅ Index migration complete!');
    console.log('✅ Multiple accidents can now be reported for the same vehicle');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('\n🔌 MongoDB connection closed');
    process.exit(0);
  }
}

dropPlateNumberIndex();
