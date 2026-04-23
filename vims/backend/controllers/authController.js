import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import axios from "axios";
import User from "../models/user.js";
import Notice from "../models/Notice.js";
import EmailService from "../services/EmailService.js";
import {
  hashPassword,
  comparePasswords,
  getUserByEmail,
  getUserById,
} from "../services/user.services.js";
import { updateUserPassword } from "../services/user.services.js";
import { signAccessToken } from "../services/Token.services.js";
import {
  registerValidation,
  loginValidation,
  ensureEmailValidation,
  passwordResetValidation,
  passwordChangeValidation,
} from "../Utils/validation.js";
const validationMap = {
  register: registerValidation,
  login: loginValidation,
  ensureEmail: ensureEmailValidation,
  passwordReset: passwordResetValidation,
  passwordChange: passwordChangeValidation,
};

const handleValidation = (body, type) => {
  const validator = validationMap[type];
  if (!validator) throw new Error(`Validation type "${type}" not found`);
  const { valid, errors } = validator(body);
  if (!valid) throw new Error(Object.values(errors).join(", "));
};
const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12;
const enhancedHashPassword = async (password) => {
  return await bcrypt.hash(password, saltRounds);
};
const enhancedComparePasswords = async (candidatePassword, hashedPassword) => {
  if (!hashedPassword) return false;
  try {

    return await bcrypt.compare(candidatePassword, hashedPassword);
  } catch (err) {
    console.error("compare error:", err.message || err);
    return false;
  }
};
const buildVerificationLinks = (token) => {
  const frontend = process.env.FRONTEND_URL || "http://localhost:3000";
  const backend = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;
  return {
    frontendLink: `${frontend}/verify-email?token=${token}`,
    backendLink: `${backend}/api/auth/verify-email?token=${token}`,
  };
};
export const registerUser = async (req, res) => {
  const tx = `REG-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    handleValidation(req.body, "register");

    const {
      fullName,
      email,
      password,
      confirmPassword,
      phone,
      plateNumber,
      vehicleType,
      vehicleModel,
      manufactureYear,
      insuranceType,
    } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, error_msg: "Passwords do not match" });
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return res.status(400).json({ success: false, error_msg: "Email already registered" });
    }

    const userCount = await User.countDocuments();
    const isFirstUser = userCount === 0;
    const role = isFirstUser ? "admin" : "customer";
    const hashed = await enhancedHashPassword(password);
    const verificationJwt = jwt.sign(
      { type: "email_verification" },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );
    const hashedTokenForDb = crypto.createHash("sha256").update(verificationJwt).digest("hex");
    const verificationExpires = Date.now() + 24 * 60 * 60 * 1000;
    const autoData = isFirstUser
      ? {
          status: "active",
          isEmailVerified: true,
          approvedAt: new Date(),
          approvedBy: null,
        }
      : {
          status: "active",
          isEmailVerified: false,
          approvedAt: null,
        };

    const userData = {
      fullName: fullName.trim(),
      email: email.trim(),
      password: hashed,
      phone: phone ? phone.trim() : "",
      plateNumber: plateNumber ? plateNumber.trim().toUpperCase() : "",
      vehicleType: vehicleType || "",
      vehicleModel: vehicleModel || "",
      manufactureYear: manufactureYear ? Number(manufactureYear) : null,
      insuranceType: insuranceType || null,
      role,

      emailVerificationToken: hashedTokenForDb,
      emailVerificationExpires: verificationExpires,
      ...autoData,
      registrationSource: "web",
      registrationIp: req.ip,
      registrationUserAgent: req.headers["user-agent"] || "",
    };

    const newUser = await User.create(userData);
    try {
      const from = process.env.EMAIL_FROM || process.env.ADMIN_EMAIL || `${process.env.EMAIL_NAME || "Abay VIMS Group Five"} <${process.env.ADMIN_EMAIL || process.env.EMAIL_FROM || process.env.EMAIL_USER || ""}>`;
      await EmailService.sendWelcomeEmail(newUser, from).catch((e) => {
        console.warn("Welcome email failed:", e.message || e);
      });
    } catch (e) {}
    let sentInfo;
    if (!isFirstUser) {
      try {
        const { frontendLink, backendLink } = buildVerificationLinks(verificationJwt);
        sentInfo = await EmailService.sendVerificationEmail(newUser, verificationJwt, process.env.EMAIL_FROM);

      } catch (e) {
        console.warn("Verification email send failed:", e.message || e);
      }
    }
    if (!isFirstUser) {
      try {
        await Notice.create({
          title: `New registration: ${newUser.fullName}`,
          content: `New user ${newUser.fullName} registered. Email verification pending.`,
          priority: "normal",
          isActive: true,
          targetRoles: ["admin"],
          metadata: { userId: newUser._id },
        });
      } catch (e) {
        console.warn("Failed creating admin notice:", e.message || e);
      }
    }

    const tokenForResponse = isFirstUser ? signAccessToken({ id: newUser._id, role: newUser.role, email: newUser.email }) : null;

    const response = {
      success: true,
      data: {
        user: {
          _id: newUser._id,
          fullName: newUser.fullName,
          email: newUser.email,
          role: newUser.role,
          status: newUser.status,
          isEmailVerified: newUser.isEmailVerified,
          createdAt: newUser.createdAt,
        },
        access_token: tokenForResponse,
      },
      message: isFirstUser
        ? "Administrator account created. You are automatically active and verified."
        : "Registration successful. A verification email was sent — please verify your address to unlock all features.",
    };
    if (process.env.NODE_ENV !== "production") {
      const verificationJwtDev = verificationJwt;
      const links = buildVerificationLinks(verificationJwtDev);
      response.debug = {
        verificationJwt: verificationJwtDev,
        verificationFrontendLink: links.frontendLink,
        verificationBackendLink: links.backendLink,
      };
    }

    return res.status(201).json(response);
  } catch (err) {
    console.error("Registration error:", err.message || err);
    if (err.code === 11000) {
      return res.status(400).json({ success: false, error_msg: "Email already exists" });
    }
    return res.status(500).json({
      success: false,
      error_msg: "Registration failed",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
};
export const verifyEmail = async (req, res) => {
  try {
    const token = (req.body && req.body.token) || (req.query && req.query.token);
    if (!token) return res.status(400).json({ success: false, error_msg: "Token required" });
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (e) {
      return res.status(400).json({ success: false, error_msg: "Invalid or expired token" });
    }
    const hashed = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.findOne({
      emailVerificationToken: hashed,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, error_msg: "Invalid or expired verification token" });
    }
    user.isEmailVerified = true;
    user.emailVerifiedAt = new Date();
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    try {
      user.status = user.status === 'active' ? 'active' : 'active';
      user.approvedAt = user.approvedAt || new Date();
      user.approvedBy = user.approvedBy || null;
      user.approvalMethod = user.approvalMethod || 'self-registration';
    } catch (e) {}
    user.updatedAt = new Date();
    await user.save();
    try {
      await Notice.create({
        title: `User verified: ${user.fullName}`,
        content: `${user.fullName} (${user.email}) verified their email.`,
        priority: "normal",
        isActive: true,
        targetRoles: ["admin"]
      });
    } catch (e) {}
    if (req.query && req.query.token) {
      const redirectTo = `${process.env.FRONTEND_URL || "http://localhost:3000"}/login?verified=1&email=${encodeURIComponent(user.email)}`;
      return res.redirect(redirectTo);
    }

    return res.status(200).json({ success: true, message: "Email verified and account activated" });
  } catch (err) {
    console.error("verifyEmail error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Verification failed" });
  }
};
export const resendVerificationEmail = async (req, res) => {
  try {
    handleValidation(req.body, "ensureEmail");
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(200).json({ success: true, message: "If the email exists, a verification link was sent." });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({ success: false, error_msg: "Email already verified" });
    }
    const verificationJwt = jwt.sign({ type: "email_verification" }, process.env.JWT_SECRET, { expiresIn: "24h" });
    const hashedJwt = crypto.createHash("sha256").update(verificationJwt).digest("hex");
    user.emailVerificationToken = hashedJwt;
    user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;
    await user.save();
    try {
      await EmailService.sendVerificationEmail(user, verificationJwt, process.env.EMAIL_FROM);
    } catch (e) {
      console.warn("send verification failed:", e.message || e);
    }

    const resp = { success: true, message: "Verification email sent" };
    if (process.env.NODE_ENV !== "production") {
      const links = buildVerificationLinks(verificationJwt);
      resp.debug = { frontendLink: links.frontendLink, backendLink: links.backendLink };
    }
    return res.status(200).json(resp);
  } catch (err) {
    console.error("resendVerificationEmail:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to resend verification email" });
  }
};
export const loginUser = async (req, res) => {
  const loginId = `LOGIN-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    handleValidation(req.body, "login");
    const { email, password, rememberMe } = req.body;

    const user = await getUserByEmail(email.toLowerCase().trim(), { withPassword: true });
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        error_msg: "Email address not found. Please check your email or register for a new account.", 
        loginId,
        emailNotFound: true 
      });
    }
    
    const isValid = await enhancedComparePasswords(password, user.password);
    if (!isValid) {
      try {
        await User.findByIdAndUpdate(user._id, { $inc: { loginAttempts: 1 }, updatedAt: new Date() });
      } catch (e) {}
      return res.status(401).json({ 
        success: false, 
        error_msg: "Incorrect password. Please try again.", 
        loginId,
        incorrectPassword: true 
      });
    }
    
    const blockedStatuses = ["suspended", "deactivated", "rejected", "blocked"];
    if (blockedStatuses.includes(String(user.status).toLowerCase())) {
      return res.status(403).json({ success: false, error_msg: "Account not active", details: "Please contact support or an administrator.", loginId });
    }
    try {
      await User.findByIdAndUpdate(user._id, { 
        loginAttempts: 0, 
        lockUntil: null, 
        lastLogin: new Date(), 
        updatedAt: new Date(),
        rememberMe: rememberMe || false // Store remember me preference
      });
    } catch (e) {}
    
    // Set token expiration based on remember me option
    const tokenExpiration = rememberMe ? '90d' : '30d'; // 90 days if remembered, 30 days otherwise
    const token = signAccessToken({ 
      id: user._id, 
      role: user.role, 
      email: user.email,
      rememberMe: rememberMe || false
    }, tokenExpiration);

    const userResp = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
      rememberMe: rememberMe || false
    };
    if (!user.isEmailVerified && user.role !== "admin") {
      let verificationJwt;
      try {

        verificationJwt = jwt.sign({ type: "email_verification" }, process.env.JWT_SECRET, { expiresIn: "24h" });
        const hashedJwt = crypto.createHash("sha256").update(verificationJwt).digest("hex");
        user.emailVerificationToken = hashedJwt;
        user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;
        await user.save();
        EmailService.sendVerificationEmail(user, verificationJwt, process.env.EMAIL_FROM).catch((e) => {
          console.warn("Resend verification failed:", e.message || e);
        });
      } catch (e) {
        console.warn("Failed to prepare/send verification on login:", e.message || e);
      }

      const resp = {
        success: true,
        data: { user: userResp, access_token: token },
        message:
          "Welcome back. Your account is active but your email address is not yet verified. We have sent a verification email with a link to complete verification and unlock all features.",
        warning: "Please verify your email to unlock all features.",
        loginId,
      };

      if (process.env.NODE_ENV !== "production" && verificationJwt) {
        const links = buildVerificationLinks(verificationJwt);
        resp.debug = { frontendLink: links.frontendLink, backendLink: links.backendLink, token: verificationJwt };
      }

      return res.status(200).json(resp);
    }
    
    const loginMessage = rememberMe 
      ? "Login successful - You will stay logged in for 90 days" 
      : "Login successful";
      
    return res.status(200).json({ 
      success: true, 
      data: { user: userResp, access_token: token }, 
      message: loginMessage, 
      loginId,
      tokenExpiration: rememberMe ? '90 days' : '30 days'
    });
  } catch (err) {
    console.error("loginUser error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Login failed" });
  }
};
export const googleLogin = async (req, res) => {
  try {
    const { id_token } = req.body;
    if (!id_token) return res.status(400).json({ success: false, error_msg: "id_token required" });

    // Verify token with Google's tokeninfo endpoint
    const resp = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(id_token)}`);
    const info = resp.data || {};

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (clientId && info.aud && info.aud !== clientId) {
      return res.status(400).json({ success: false, error_msg: "Invalid Google token audience" });
    }

    const email = (info.email || "").toLowerCase();
    if (!email) return res.status(400).json({ success: false, error_msg: "Google token missing email" });

    let user = await User.findOne({ email });
    if (!user) {
      // Create a minimal user record for social login
      const newUser = await User.create({
        fullName: info.name || email.split("@")[0],
        email,
        role: "customer",
        status: "active",
        isEmailVerified: info.email_verified === "true" || info.email_verified === true,
        registrationSource: "google",
        registrationIp: req.ip,
        registrationUserAgent: req.headers["user-agent"] || "",
      });
      user = newUser;
    } else {
      // ensure verified flag if Google reports it
      if (!user.isEmailVerified && (info.email_verified === "true" || info.email_verified === true)) {
        user.isEmailVerified = true;
        await user.save();
      }
    }

    const token = signAccessToken({ id: user._id, role: user.role, email: user.email }, "90d");

    const userResp = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
    };

    return res.status(200).json({ success: true, data: { user: userResp, access_token: token }, message: "Google login successful" });
  } catch (err) {
    console.error("googleLogin error:", err?.response?.data || err.message || err);
    return res.status(500).json({ success: false, error_msg: "Google login failed" });
  }
};
export const getCurrentUser = async (req, res) => {
  try {
    const user = await getUserById(req.user._id);
    if (!user) return res.status(404).json({ success: false, error_msg: "User not found" });

    const resp = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      plateNumber: user.plateNumber,
      vehicleType: user.vehicleType,
      vehicleModel: user.vehicleModel,
      manufactureYear: user.manufactureYear,
      insuranceType: user.insuranceType,
      role: user.role,
      status: user.status,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
    return res.status(200).json({ success: true, data: { user: resp } });
  } catch (err) {
    console.error("getCurrentUser error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to get user profile" });
  }
};
export const updateUserProfile = async (req, res) => {
  try {
    const update = {};
    const fields = ["fullName", "phone", "plateNumber", "vehicleType", "vehicleModel", "manufactureYear", "insuranceType"];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) update[f] = req.body[f];
    });
    update.updatedAt = new Date();

    const updated = await User.findByIdAndUpdate(req.user._id, update, { new: true, runValidators: true }).select("-password");
    if (!updated) return res.status(404).json({ success: false, error_msg: "User not found" });
    return res.status(200).json({ success: true, data: { user: updated }, message: "Profile updated" });
  } catch (err) {
    console.error("updateUserProfile error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to update profile" });
  }
};
export const sendPasswordResetToken = async (req, res) => {
  try {
    handleValidation(req.body, "ensureEmail");
    const { email } = req.body;
    const user = await getUserByEmail(email.toLowerCase().trim());
    if (!user) return res.status(200).json({ success: true, message: "If the email exists, a reset link has been sent" });
    const resetJwt = jwt.sign({ type: "password_reset" }, process.env.JWT_SECRET, { expiresIn: "1h" });
    const hashed = crypto.createHash("sha256").update(resetJwt).digest("hex");
    user.passwordResetToken = hashed;
    user.passwordResetExpires = Date.now() + 1 * 60 * 60 * 1000;
    await user.save();

    let emailSendResult = null;
    try {
      emailSendResult = await EmailService.sendPasswordResetEmail(user, resetJwt);
    } catch (e) {
      console.warn("sendPasswordResetEmail failed:", e.message || e);
    }

    const resp = { success: true, message: "If the email exists, password reset instructions were sent" };
    if (process.env.NODE_ENV !== "production" && String(process.env.SHOW_DEBUG_LINKS).toLowerCase() === "true") {
      resp.debug = {
        frontendLink: (emailSendResult && (emailSendResult.frontendLink || emailSendResult.verificationLink)) || `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetJwt}?email=${encodeURIComponent(user.email)}`,
        backendLink: (emailSendResult && (emailSendResult.backendLink)) || `${process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/reset-password?token=${resetJwt}`,
        emailResult: emailSendResult || undefined
      };
    }
    return res.status(200).json(resp);
  } catch (err) {
    console.error("sendPasswordResetToken error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to send reset token" });
  }
};
export const passwordReset = async (req, res) => {
  try {
    console.log('🔄 [passwordReset] Starting password reset process');
    console.log('📥 Request body:', { ...req.body, password: '[HIDDEN]' });
    
    handleValidation(req.body, "passwordReset");
    const { token, email, password } = req.body;

    if (!token || !email || !password) {
      console.error('❌ [passwordReset] Missing required fields');
      return res.status(400).json({ success: false, error_msg: "token, email and password are required" });
    }

    console.log('🔑 [passwordReset] Verifying JWT token...');

    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
      console.log('✅ [passwordReset] JWT token verified:', payload);
    } catch (e) {
      console.error('❌ [passwordReset] JWT verification failed:', e.message);
      return res.status(400).json({ success: false, error_msg: "Invalid or expired token" });
    }

    console.log('🔍 [passwordReset] Looking for user with hashed token...');

    const hashed = crypto.createHash("sha256").update(token).digest("hex");
    console.log('🔐 [passwordReset] Hashed token:', hashed);
    
    const user = await User.findOne({ 
      email: email.toLowerCase().trim(), 
      passwordResetToken: hashed, 
      passwordResetExpires: { $gt: Date.now() } 
    }).select("+password");
    
    if (!user) {
      console.error('❌ [passwordReset] User not found or token expired');
      console.log('🔍 [passwordReset] Searching for user without token constraints...');
      const userCheck = await User.findOne({ email: email.toLowerCase().trim() });
      if (userCheck) {
        console.log('👤 [passwordReset] User exists but token mismatch');
        console.log('🔐 [passwordReset] User token:', userCheck.passwordResetToken);
        console.log('⏰ [passwordReset] Token expires:', userCheck.passwordResetExpires);
        console.log('🕐 [passwordReset] Current time:', Date.now());
      } else {
        console.log('❌ [passwordReset] User not found at all');
      }
      return res.status(400).json({ success: false, error_msg: "Invalid or expired token" });
    }

    console.log('✅ [passwordReset] User found, updating password...');

    user.password = await enhancedHashPassword(password);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.lastPasswordChange = new Date();
    await user.save();

    console.log('✅ [passwordReset] Password reset successful');
    return res.status(200).json({ success: true, message: "Password reset successful" });
  } catch (err) {
    console.error("❌ [passwordReset] Unexpected error:", err.message || err);
    console.error("❌ [passwordReset] Stack trace:", err.stack);
    return res.status(500).json({ success: false, error_msg: "Failed to reset password" });
  }
};
export const changePassword = async (req, res) => {
  try {
    handleValidation(req.body, "passwordChange");
    const { oldPassword, newPassword } = req.body;

    const user = await getUserById(req.user._id, { withPassword: true });
    if (!user) return res.status(404).json({ success: false, error_msg: "User not found" });

    const ok = await enhancedComparePasswords(oldPassword, user.password);
    if (!ok) return res.status(400).json({ success: false, error_msg: "Current password incorrect" });

    user.password = await enhancedHashPassword(newPassword);
    user.lastPasswordChange = new Date();
    await user.save();

    return res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (err) {
    console.error("changePassword error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to change password" });
  }
};
export const logoutUser = async (req, res) => {
  try {
    return res.status(200).json({ success: true, message: "Logged out" });
  } catch (err) {
    return res.status(500).json({ success: false, error_msg: "Logout failed" });
  }
};
export const devSetPassword = async (req, res) => {
  try {
    if (process.env.NODE_ENV === "production") return res.status(403).json({ success: false, error_msg: "Not allowed" });
    const devKey = req.headers["x-dev-key"] || req.body.devKey;
    if (!process.env.DEV_RESET_KEY || devKey !== process.env.DEV_RESET_KEY) return res.status(401).json({ success: false, error_msg: "Unauthorized" });
    const { email, newPassword } = req.body;
    if (!email || !newPassword) return res.status(400).json({ success: false, error_msg: "email and newPassword required" });
    await updateUserPassword((await getUserByEmail(email))._id, newPassword);
    return res.status(200).json({ success: true, message: "Password updated (dev)" });
  } catch (err) {
    console.error("devSetPassword error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to update password" });
  }
};
export const getAllUsers = async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ success: false, error_msg: "Admin only" });
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    return res.status(200).json({ success: true, data: { users }, total: users.length });
  } catch (err) {
    console.error("getAllUsers error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to get users" });
  }
};
export const updateUserRole = async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ success: false, error_msg: "Admin only" });
    const { userId } = req.params;
    const { role } = req.body;
    const validRoles = ["admin", "staff", "customer"];
    if (!validRoles.includes(role)) return res.status(400).json({ success: false, error_msg: "Invalid role" });
    if (userId === req.user._id.toString()) return res.status(400).json({ success: false, error_msg: "Cannot change own role" });
    const user = await User.findByIdAndUpdate(userId, { role, updatedAt: new Date() }, { new: true }).select("-password");
    if (!user) return res.status(404).json({ success: false, error_msg: "User not found" });
    return res.status(200).json({ success: true, data: { user }, message: `Role updated to ${role}` });
  } catch (err) {
    console.error("updateUserRole error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to update role" });
  }
};
export const adminResetUserPassword = async (req, res) => {
  try {
    if (req.user.role !== "admin") return res.status(403).json({ success: false, error_msg: "Admin only" });
    const { email, newPassword } = req.body;
    if (!email || !newPassword) return res.status(400).json({ success: false, error_msg: "email and newPassword required" });
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
    if (!user) return res.status(404).json({ success: false, error_msg: "User not found" });
    user.password = await enhancedHashPassword(newPassword);
    await user.save();
    return res.status(200).json({ success: true, message: "Password reset successfully" });
  } catch (err) {
    console.error("adminResetUserPassword error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to reset password" });
  }
};
export const healthCheck = async (req, res) => {
  return res.status(200).json({ success: true, service: "auth", status: "ok", timestamp: new Date() });
};
export const debugGetVerification = async (req, res) => {
  try {
    if (process.env.NODE_ENV === "production") return res.status(403).json({ success: false, error_msg: "Not available in production" });
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ success: false, error_msg: "Email required" });
    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) return res.status(404).json({ success: false, error_msg: "User not found" });

    const verificationJwt = jwt.sign({ type: "email_verification" }, process.env.JWT_SECRET, { expiresIn: "24h" });
    const frontendLink = `${process.env.FRONTEND_URL || "http://localhost:3000"}/verify-email?token=${verificationJwt}`;
    const backendLink = `${process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`}/api/auth/verify-email?token=${verificationJwt}`;
    return res.status(200).json({ success: true, data: { frontendLink, backendLink, token: verificationJwt } });
  } catch (err) {
    console.error("debugGetVerification error:", err.message || err);
    return res.status(500).json({ success: false, error_msg: "Failed to generate link" });
  }
};

export default {
  registerUser,
  verifyEmail,
  resendVerificationEmail,
  loginUser,
  getCurrentUser,
  updateUserProfile,
  sendPasswordResetToken,
  passwordReset,
  changePassword,
  logoutUser,
  healthCheck,
  devSetPassword,
  getAllUsers,
  updateUserRole,
  adminResetUserPassword,
  debugGetVerification,
};
