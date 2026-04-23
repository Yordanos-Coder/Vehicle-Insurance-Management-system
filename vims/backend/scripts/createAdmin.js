import mongoose from 'mongoose';
import User from '../models/user.js';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function createAdminUser() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    console.log('MongoDB URI:', process.env.MONGO_URI ? 'Found' : 'Not found');
    
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI not found in environment variables');
    }
    
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');
    const userCount = await User.countDocuments();
    const adminCount = await User.countDocuments({ role: 'admin' });
    
    console.log(`📊 Total users: ${userCount}`);
    console.log(`👑 Admin users: ${adminCount}`);
    
    if (adminCount > 0) {
      console.log('📋 Existing admin users:');
      const admins = await User.find({ role: 'admin' }).select('fullName email isActive createdAt');
      admins.forEach(admin => {
        console.log(`  - ${admin.fullName} (${admin.email}) - ${admin.isActive ? 'Active' : 'Inactive'}`);
      });
      
      console.log('\n✅ Admin users already exist. No action needed.');
      process.exit(0);
    }
    console.log('🔨 Creating admin user...');
    
    const adminData = {
      fullName: 'System Administrator',
      email: 'admin@vims.com',
      password: 'admin123',
      phone: '+251911000000',
      role: 'admin',
      isActive: true,
      isVerified: true,
      isEmailVerified: true,
      status: 'active'
    };
    const salt = await bcrypt.genSalt(12);
    adminData.password = await bcrypt.hash(adminData.password, salt);
    
    const adminUser = new User(adminData);
    await adminUser.save();
    
    console.log('✅ Admin user created successfully!');
    console.log('📧 Email: admin@vims.com');
    console.log('🔑 Password: admin123');
    console.log('⚠️  Please change the password after first login');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  }
}

createAdminUser();