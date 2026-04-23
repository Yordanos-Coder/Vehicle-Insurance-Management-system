#!/usr/bin/env node
import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/user.js';

dotenv.config();

const [,, email, newPassword] = process.argv;
if (!email || !newPassword) {
  console.error('Usage: node setUserPassword.mjs <email> <newPassword>');
  process.exit(1);
}

(async () => {
  try {
    await connectDB();
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    const hashed = await bcrypt.hash(newPassword, saltRounds);

    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase().trim() },
      { password: hashed, status: 'active', isVerified: true, updatedAt: new Date() },
      { new: true }
    ).select('-password');

    if (!user) {
      console.error('User not found:', email);
      process.exit(2);
    }

    console.log('Password updated for user:', user.email);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error setting password:', err.message || err);
    try { await mongoose.disconnect(); } catch (e) {}
    process.exit(3);
  }
})();
