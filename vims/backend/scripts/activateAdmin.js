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
    console.log('✅ Connected to MongoDB');
    const admins = await User.find({ role: 'admin' });
    
    if (admins.length === 0) {
      console.log('❌ No admin users found');
      process.exit(1);
    }
    
    console.log(`📋 Found ${admins.length} admin user(s):`);
    
    for (const admin of admins) {
      console.log(`\n👤 Admin: ${admin.fullName} (${admin.email})`);
      console.log(`   Status: ${admin.isActive ? 'Active' : 'Inactive'}`);
      console.log(`   Verified: ${admin.isVerified ? 'Yes' : 'No'}`);
      
      if (!admin.isActive || !admin.isVerified) {
        console.log('🔧 Activating admin user...');
        
        await User.findByIdAndUpdate(admin._id, {
          isActive: true,
          isVerified: true,
          isEmailVerified: true,
          status: 'active',
          updatedAt: new Date()
        });
        
        console.log('✅ Admin user activated successfully!');
      } else {
        console.log('✅ Admin user is already active');
      }
    }
    console.log('\n🔑 Login Instructions:');
    console.log('Email: yordanosenawgaw@gmail.com');
    console.log('Password: [Use the existing password]');
    console.log('\n📝 To test the API:');
    console.log('1. Login at: POST http://localhost:5000/api/auth/login');
    console.log('2. Use the returned token for user management');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error activating admin:', error.message);
    process.exit(1);
  }
}

activateAdmin();