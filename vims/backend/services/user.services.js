import bcrypt from 'bcryptjs';
import User from '../models/user.js';

/**
 * Enhanced password hashing with consistent salt rounds
 */
export const hashPassword = async (password) => {
  try {
    if (!password) {
      throw new Error('Password is required');
    }

    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    console.log(`🔐 [hashPassword] Hashing password with ${saltRounds} salt rounds`);
    
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    console.log(`🔐 [hashPassword] Password hashed successfully. Hash length: ${hashedPassword.length}`);
    return hashedPassword;
  } catch (error) {
    console.error('❌ [hashPassword] Error:', error.message);
    throw new Error(`Password hashing failed: ${error.message}`);
  }
};

/**
 * Enhanced password comparison with detailed logging
 */
export const comparePasswords = async (candidatePassword, hashedPassword) => {
  try {
    if (!candidatePassword || !hashedPassword) {
      console.error('❌ [comparePasswords] Missing password or hash');
      return false;
    }

    console.log(`🔐 [comparePasswords] Comparing passwords...`);
    console.log(`🔐 [comparePasswords] Candidate password length: ${candidatePassword.length}`);
    console.log(`🔐 [comparePasswords] Hashed password length: ${hashedPassword.length}`);
    console.log(`🔐 [comparePasswords] Hash format:`, {
      startsWithDollar: hashedPassword.startsWith('$'),
      isBcrypt: hashedPassword.startsWith('$2'),
      is60Chars: hashedPassword.length === 60
    });
    if (!hashedPassword.startsWith('$2')) {
      console.error('❌ [comparePasswords] Invalid bcrypt hash format');
      return false;
    }

    const isMatch = await bcrypt.compare(candidatePassword, hashedPassword);
    
    console.log(`🔐 [comparePasswords] Password match result: ${isMatch}`);
    return isMatch;
  } catch (error) {
    console.error('❌ [comparePasswords] Error:', error.message);
    return false;
  }
};

/**
 * Enhanced user lookup with password inclusion option
 */
export const getUserByEmail = async (email, options = {}) => {
  try {
    if (!email) {
      throw new Error('Email is required');
    }

    const query = User.findOne({ 
      email: email.toLowerCase().trim() 
    });
    if (options.withPassword) {
      query.select('+password');
    }

    const user = await query.exec();
    
    if (user && options.withPassword) {
      console.log(`🔍 [getUserByEmail] User found with password: ${user.email}`);
      console.log(`🔍 [getUserByEmail] User password hash exists: ${!!user.password}`);
      if (user.password) {
        console.log(`🔍 [getUserByEmail] Password hash length: ${user.password.length}`);
      }
    } else if (user) {
      console.log(`🔍 [getUserByEmail] User found without password: ${user.email}`);
    } else {
      console.log(`🔍 [getUserByEmail] User not found: ${email}`);
    }

    return user;
  } catch (error) {
    console.error('❌ [getUserByEmail] Error:', error.message);
    throw error;
  }
};

/**
 * Get user by ID with optional password inclusion
 */
export const getUserById = async (id, options = {}) => {
  try {
    const query = User.findById(id);

    if (options.withPassword) {
      query.select('+password');
    }

    const user = await query.exec();
    return user;
  } catch (error) {
    console.error('❌ [getUserById] Error:', error.message);
    throw error;
  }
};

/**
 * Update user password with enhanced validation
 */
export const updateUserPassword = async (userId, newPassword) => {
  try {
    const hashedPassword = await hashPassword(newPassword);
    
    const user = await User.findByIdAndUpdate(
      userId,
      { 
        password: hashedPassword,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    ).select('+password');

    if (!user) {
      throw new Error('User not found');
    }

    console.log(`✅ [updateUserPassword] Password updated successfully for user: ${user.email}`);
    return user;
  } catch (error) {
    console.error('❌ [updateUserPassword] Error:', error.message);
    throw error;
  }
};

/**
 * Debug function to check password status for a user
 */
export const debugUserPassword = async (email) => {
  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select('+password +loginAttempts');
    
    if (!user) {
      return { error: 'User not found' };
    }

    return {
      email: user.email,
      hasPassword: !!user.password,
      passwordLength: user.password ? user.password.length : 0,
      passwordStartsWith: user.password ? user.password.substring(0, 10) + '...' : 'none',
      isBcryptHash: user.password ? user.password.startsWith('$2') : false,
      loginAttempts: user.loginAttempts,
      lockUntil: user.lockUntil,
      status: user.status,
      createdAt: user.createdAt
    };
  } catch (error) {
    console.error('❌ [debugUserPassword] Error:', error.message);
    return { error: error.message };
  }
};