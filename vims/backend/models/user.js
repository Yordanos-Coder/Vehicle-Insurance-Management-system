import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const userSchema = new mongoose.Schema({
  userId: {
    type: String,
    unique: true,
    required: true,
    default: function() {
      const timestamp = Date.now().toString().slice(-6);
      const random = Math.random().toString(36).substring(2, 5).toUpperCase();
      return `USER-${timestamp}-${random}`;
    }
  },
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    maxlength: [100, 'Full name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    validate: {
      validator: function(value) {
        return /^[a-z0-9]+([._-]?[a-z0-9]+)*@[a-z0-9]+([.-]?[a-z0-9]+)*(\.[a-z]{2,})+$/.test(value);
      },
      message: 'Please enter a valid email using only lowercase letters'
    }
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [6, 'Password must be at least 6 characters'],
    select: false
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required'],
    trim: true
  },
  plateNumber: {
    type: String,
    uppercase: true,
    trim: true
  },
  vehicleType: {
    type: String,
    trim: true
  },
  vehicleModel: {
    type: String,
    trim: true
  },
  manufactureYear: {
    type: Number,
    min: [1900, 'Manufacture year must be after 1900'],
    max: [new Date().getFullYear() + 1, 'Manufacture year cannot be in the future']
  },
  insuranceType: {
    type: String,
    enum: {
      values: ['Third Party', 'Comprehensive', 'Third Party Fire & Theft'],
      message: 'Insurance type must be one of: Third Party, Comprehensive, Third Party Fire & Theft'
    }
  },
  role: {
    type: String,
    enum: ['admin', 'staff', 'customer'],
    default: 'customer'
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'suspended', 'rejected'],
    default: 'pending'
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  isEmailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: {
    type: String,
    select: false
  },
  emailVerificationExpires: {
    type: Date,
    select: false
  },
  emailVerifiedAt: {
    type: Date
  },
  passwordResetToken: {
    type: String,
    select: false
  },
  passwordResetExpires: {
    type: Date,
    select: false
  },
  
  approvedBy: {
    type: mongoose.Schema.Types.Mixed,
    ref: 'User',
    default: null
  },
  approvedAt: {
    type: Date
  },
  approvalMethod: {
    type: String,
    enum: ['auto-system', 'admin-manual', 'self-registration'],
    default: 'self-registration'
  },
  registrationSource: {
    type: String,
    enum: ['web', 'mobile', 'admin', 'api'],
    default: 'web'
  },
  registrationIp: {
    type: String,
    trim: true
  },
  registrationUserAgent: {
    type: String,
    trim: true
  },
  
  suspensionReason: {
    type: String,
    trim: true
  },
  suspensionDate: {
    type: Date
  },
  suspensionBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastLogin: {
    type: Date
  },
  lastActive: {
    type: Date
  },
  rememberMe: {
    type: Boolean,
    default: false
  },
  loginAttempts: {
    type: Number,
    default: 0,
    select: false
  },
  lockUntil: {
    type: Date,
    select: false
  },
  profileImage: {
    type: String,
    default: null
  },
  communicationPreferences: {
    emailNotifications: { type: Boolean, default: true },
    smsNotifications: { type: Boolean, default: false },
    policyUpdates: { type: Boolean, default: true },
    promotional: { type: Boolean, default: false }
  },
  twoFactorEnabled: {
    type: Boolean,
    default: false
  },
  twoFactorSecret: {
    type: String,
    select: false
  },
  backupCodes: [{
    code: String,
    used: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  }],
  lastPasswordChange: {
    type: Date,
    default: Date.now
  },
  passwordHistory: [{
    password: String,
    changedAt: { type: Date, default: Date.now }
  }],
  
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      delete ret.password;
      delete ret.loginAttempts;
      delete ret.lockUntil;
      delete ret.metadata;
      delete ret.twoFactorSecret;
      delete ret.backupCodes;
      delete ret.passwordHistory;
      delete ret.emailVerificationToken;
      delete ret.passwordResetToken;
      return ret;
    }
  },
  toObject: { virtuals: true }
});
userSchema.index({ email: 1 });
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ userId: 1 });
userSchema.index({ 'metadata.autoApproved': 1 });
userSchema.index({ isEmailVerified: 1 });
userSchema.index({ emailVerificationExpires: 1 });
userSchema.index({ passwordResetExpires: 1 });
userSchema.index({ lastLogin: -1 });
userSchema.index({ status: 1, isEmailVerified: 1 });
userSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});
userSchema.virtual('requiresApproval').get(function() {
  return this.status === 'pending' && this.role === 'customer';
});

userSchema.virtual('canLogin').get(function() {
  return this.status === 'active' && this.isEmailVerified;
});

userSchema.virtual('isLocked').get(function() {
  return this.lockUntil && this.lockUntil > Date.now();
});
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  if (this.password && typeof this.password === 'string' && this.password.startsWith('$2')) {
    return next();
  }

  try {
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS) || 12;
    this.password = await bcrypt.hash(this.password, saltRounds);
    if (this.isModified('password') && !this.isNew) {
      this.passwordHistory.unshift({ password: this.password });
      if (this.passwordHistory.length > 5) {
        this.passwordHistory = this.passwordHistory.slice(0, 5);
      }
      this.lastPasswordChange = new Date();
    }
    
    next();
  } catch (error) {
    next(error);
  }
});
userSchema.pre('save', function(next) {
  if (this.isModified('email') && !this.isNew) {

    this.isEmailVerified = false;
    this.emailVerifiedAt = undefined;
  }
  next();
});
userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};
/**
 * Check if password was previously used
 */
userSchema.methods.isPasswordInHistory = async function(candidatePassword) {
  for (const entry of this.passwordHistory) {
    const isMatch = await bcrypt.compare(candidatePassword, entry.password);
    if (isMatch) return true;
  }
  return false;
};

/**
 * Generate email verification token
 */
userSchema.methods.createEmailVerificationToken = function() {
  const verificationToken = crypto.randomBytes(32).toString('hex');
  
  this.emailVerificationToken = crypto
    .createHash('sha256')
    .update(verificationToken)
    .digest('hex');
    
  this.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;
  
  return verificationToken;
};

/**
 * Generate password reset token
 */
userSchema.methods.createPasswordResetToken = function() {
  const resetToken = crypto.randomBytes(32).toString('hex');
  
  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');
    
  this.passwordResetExpires = Date.now() + 1 * 60 * 60 * 1000;
  
  return resetToken;
};

/**
 * Verify email with token
 */
userSchema.methods.verifyEmail = function(token) {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  if (this.emailVerificationToken !== hashedToken) {
    throw new Error('Invalid verification token');
  }

  if (this.emailVerificationExpires < Date.now()) {
    throw new Error('Verification token has expired');
  }

  this.isEmailVerified = true;
  this.emailVerifiedAt = new Date();
  this.emailVerificationToken = undefined;
  this.emailVerificationExpires = undefined;
  
  return true;
};

/**
 * Reset password with token
 */
userSchema.methods.resetPassword = function(token, newPassword) {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  if (this.passwordResetToken !== hashedToken) {
    throw new Error('Invalid reset token');
  }

  if (this.passwordResetExpires < Date.now()) {
    throw new Error('Reset token has expired');
  }

  this.password = newPassword;
  this.passwordResetToken = undefined;
  this.passwordResetExpires = undefined;
  this.loginAttempts = 0;
  this.lockUntil = undefined;
  
  return true;
};

/**
 * Increment login attempts and lock account if needed
 */
userSchema.methods.incrementLoginAttempts = function() {

  if (this.lockUntil && this.lockUntil < Date.now()) {
    this.loginAttempts = 1;
    this.lockUntil = undefined;
    return this.save();
  }
  this.loginAttempts += 1;
  const MAX_LOGIN_ATTEMPTS = 5;
  const LOCK_TIME = 30 * 60 * 1000;
  
  if (this.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
    this.lockUntil = Date.now() + LOCK_TIME;
  }
  
  return this.save();
};

/**
 * Reset login attempts on successful login
 */
userSchema.methods.resetLoginAttempts = function() {
  this.loginAttempts = 0;
  this.lockUntil = undefined;
  this.lastLogin = new Date();
  this.lastActive = new Date();
  return this.save();
};

/**
 * Update last active timestamp
 */
userSchema.methods.updateLastActive = function() {
  this.lastActive = new Date();
  return this.save();
};
/**
 * Find user by email verification token
 */
userSchema.statics.findByVerificationToken = function(token) {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  return this.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: Date.now() }
  });
};

/**
 * Find user by password reset token
 */
userSchema.statics.findByResetToken = function(token) {
  const hashedToken = crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');

  return this.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() }
  });
};

/**
 * Get users pending approval
 */
userSchema.statics.getPendingUsers = function() {
  return this.find({ 
    status: 'pending',
    role: 'customer'
  }).sort({ createdAt: -1 });
};

/**
 * Get users with unverified email
 */
userSchema.statics.getUnverifiedUsers = function() {
  return this.find({ 
    isEmailVerified: false,
    emailVerificationExpires: { $gt: Date.now() }
  }).sort({ createdAt: -1 });
};

/**
 * Clean up expired tokens (cron job)
 */
userSchema.statics.cleanupExpiredTokens = function() {
  return this.updateMany(
    {
      $or: [
        { emailVerificationExpires: { $lt: Date.now() } },
        { passwordResetExpires: { $lt: Date.now() } }
      ]
    },
    {
      $unset: {
        emailVerificationToken: 1,
        emailVerificationExpires: 1,
        passwordResetToken: 1,
        passwordResetExpires: 1
      }
    }
  );
};
userSchema.statics.getAutoApprovalData = function(role, userCount) {
  const isFirstUser = userCount === 0;
  const isAdmin = role === 'admin';
  
  if (isFirstUser && isAdmin) {
    return {
      status: 'active',
      isVerified: true,
      isEmailVerified: true,
      approvedAt: new Date(),
      approvedBy: null,
      approvalMethod: 'auto-system',
      emailVerifiedAt: new Date(),
      metadata: { 
        autoApproved: true, 
        firstUser: true,
        autoVerified: true 
      }
    };
  }
  return {
    status: 'pending',
    isVerified: false,
    isEmailVerified: false,
    approvedAt: null,
    approvedBy: null,
    approvalMethod: 'pending-approval',
    metadata: { 
      requiresApproval: true,
      requiresVerification: true 
    }
  };
};
userSchema.query.active = function() {
  return this.where({ status: 'active' });
};

userSchema.query.verified = function() {
  return this.where({ isEmailVerified: true });
};

userSchema.query.pendingApproval = function() {
  return this.where({ status: 'pending' });
};

userSchema.query.byRole = function(role) {
  return this.where({ role });
};
userSchema.statics.getRegistrationStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          status: '$status'
        },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.year': -1, '_id.month': -1 }
    }
  ]);
};

userSchema.statics.getVerificationStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$isEmailVerified',
        count: { $sum: 1 }
      }
    }
  ]);
};

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;