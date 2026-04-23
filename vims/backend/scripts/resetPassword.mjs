#!/usr/bin/env node
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

// Resolve project root and load .env
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import User from '../models/user.js';

const MONGO = process.env.MONGO_URI || process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/vims';
const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;

async function main() {
  const [, , email, newPassword] = process.argv;
  if (!email || !newPassword) {
    console.error('Usage: node resetPassword.mjs <email> <newPassword>');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...', MONGO);
  await mongoose.connect(MONGO, { useNewUrlParser: true, useUnifiedTopology: true });

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      console.error('User not found:', email);
      process.exit(2);
    }

    const hashed = await bcrypt.hash(newPassword, saltRounds);
    user.password = hashed;
    user.updatedAt = new Date();
    await user.save();

    console.log(`✅ Password updated for ${email}. You can now login with the new password.`);
  } catch (err) {
    console.error('Error updating password:', err.message || err);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

main();
