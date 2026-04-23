import mongoose from 'mongoose';
import User from '../models/user.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '../.env') });

async function checkLoginStatus() {
  try {
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB\n');

    // Check all users
    const allUsers = await User.find().select('fullName email role isActive');
    console.log('📊 All Users in Database:');
    console.log('═'.repeat(60));
    
    allUsers.forEach((user, index) => {
      console.log(`${index + 1}. ${user.fullName}`);
      console.log(`   Email: ${user.email}`);
      console.log(`   Role: ${user.role}`);
      console.log(`   Active: ${user.isActive ? '✅ Yes' : '❌ No'}`);
      console.log('─'.repeat(60));
    });

    // Check admin users specifically
    const adminUsers = await User.find({ role: 'admin' }).select('fullName email isActive');
    console.log('\n👑 Admin Users:');
    console.log('═'.repeat(60));
    
    if (adminUsers.length === 0) {
      console.log('❌ NO ADMIN USERS FOUND!');
      console.log('\n💡 To create an admin user, run:');
      console.log('   node scripts/createAdmin.js');
    } else {
      adminUsers.forEach((admin, index) => {
        console.log(`${index + 1}. ${admin.fullName} (${admin.email})`);
        console.log(`   Status: ${admin.isActive ? '✅ Active' : '❌ Inactive'}`);
      });
      
      console.log('\n✅ Admin users exist. Use these credentials to log in:');
      console.log('   Email: admin@vims.com');
      console.log('   Password: admin123');
    }

    console.log('\n' + '═'.repeat(60));
    console.log('📝 INSTRUCTIONS TO FIX 401 ERROR:');
    console.log('═'.repeat(60));
    console.log('1. Go to your login page: http://localhost:3000/login');
    console.log('2. Log in with admin credentials (shown above)');
    console.log('3. Try the payment again');
    console.log('═'.repeat(60));

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

checkLoginStatus();
