import mongoose from 'mongoose';
import User from '../models/user.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function fixUserManagement() {
  try {
    console.log('🔧 Fixing User Management System...\n');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');
    const adminCount = await User.countDocuments({ role: 'admin' });
    console.log(`📊 Found ${adminCount} admin users`);
    
    if (adminCount === 0) {
      console.log('🔨 Creating default admin user...');
      
      const hashedPassword = await bcrypt.hash('admin123', 12);
      
      const adminUser = new User({
        fullName: 'System Administrator',
        email: 'admin@vims.com',
        password: hashedPassword,
        phone: '+251911000000',
        role: 'admin',
        isActive: true,
        isVerified: true,
        isEmailVerified: true,
        status: 'active',

        plateNumber: 'ADMIN001',
        vehicleType: 'Administrative',
        vehicleModel: 'System',
        manufactureYear: new Date().getFullYear(),
        insuranceType: 'Comprehensive'
      });
      
      await adminUser.save();
      console.log('✅ Default admin user created');
      console.log('📧 Email: admin@vims.com');
      console.log('🔑 Password: admin123');
    }
    const result = await User.updateMany(
      { role: 'admin' },
      {
        isActive: true,
        isVerified: true,
        isEmailVerified: true,
        status: 'active',
        updatedAt: new Date()
      }
    );
    
    console.log(`✅ Activated ${result.modifiedCount} admin users`);
    const firstAdmin = await User.findOne({ role: 'admin' }).select('-password');
    if (firstAdmin) {
      const token = jwt.sign(
        { 
          id: firstAdmin._id,
          email: firstAdmin.email,
          role: firstAdmin.role 
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );
      
      console.log('\n🔑 Test Authentication Token:');
      console.log('Copy this token to test the User Management API:');
      console.log(`Bearer ${token}`);
      console.log('\n📝 How to test:');
      console.log('1. Open browser developer tools');
      console.log('2. Go to Application/Storage > Local Storage');
      console.log('3. Add key "token" with the above token value');
      console.log('4. Refresh the User Management page');
    }
    
    console.log('\n🎉 User Management system is now ready!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Error fixing user management:', error.message);
    process.exit(1);
  }
}

fixUserManagement();