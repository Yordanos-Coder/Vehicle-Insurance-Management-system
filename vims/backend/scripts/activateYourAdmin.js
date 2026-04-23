import mongoose from 'mongoose';
import User from '../models/user.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function activateAdmin() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Activate the admin user
    const result = await User.updateOne(
      { email: 'yordanosenawgaw@gmail.com' },
      { 
        $set: { 
          isActive: true,
          isVerified: true,
          isEmailVerified: true,
          status: 'active'
        } 
      }
    );

    if (result.modifiedCount > 0) {
      console.log('✅ Admin user activated successfully!');
      console.log('\n📧 Email: yordanosenawgaw@gmail.com');
      console.log('🔑 Use your existing password to log in');
      console.log('\n🎯 Now you can:');
      console.log('   1. Log in with your email');
      console.log('   2. Go to Accident Management');
      console.log('   3. Click Pay button');
      console.log('   4. Process payment through Chapa');
    } else {
      console.log('⚠️  User already active or not found');
    }

    // Show updated user info
    const user = await User.findOne({ email: 'yordanosenawgaw@gmail.com' })
      .select('fullName email role isActive');
    
    console.log('\n📊 Updated User Info:');
    console.log('═'.repeat(50));
    console.log(`Name: ${user.fullName}`);
    console.log(`Email: ${user.email}`);
    console.log(`Role: ${user.role}`);
    console.log(`Active: ${user.isActive ? '✅ Yes' : '❌ No'}`);
    console.log('═'.repeat(50));

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

activateAdmin();
