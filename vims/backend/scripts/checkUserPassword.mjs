#!/usr/bin/env node
import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import mongoose from 'mongoose';
import User from '../models/user.js';

dotenv.config();

const [,, email] = process.argv;
if (!email) {
  console.error('Usage: node scripts/checkUserPassword.mjs <email>');
  process.exit(1);
}

(async () => {
  try {
    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password +loginAttempts');
    if (!user) {
      console.error('User not found:', email);
      await mongoose.disconnect();
      process.exit(2);
    }
    const info = {
      email: user.email,
      hasPassword: !!user.password,
      passwordLength: user.password ? user.password.length : 0,
      passwordStartsWith: user.password ? user.password.substring(0, 4) : null,
      isBcryptHash: user.password ? user.password.startsWith('$2') : false,
      loginAttempts: user.loginAttempts || 0,
      status: user.status,
      createdAt: user.createdAt
    };
    console.log('User password info:', info);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error checking user password:', err.message || err);
    try { await mongoose.disconnect(); } catch (e) {}
    process.exit(3);
  }
})();
