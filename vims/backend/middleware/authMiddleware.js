import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.js";
import asyncHandler from "express-async-handler";
import { verifyAccessToken, extractTokenFromHeader } from "../services/Token.services.js";
const extractTokenFromCookie = (cookies) =>
  cookies?.authToken || cookies?.accessToken || cookies?.token || null;

const extractTokenFromQuery = (query) =>
  query?.token || query?.access_token || null;

const extractToken = (req) => {
  const tokenSources = [
    extractTokenFromHeader(req.headers?.authorization),
    extractTokenFromCookie(req.cookies),
    extractTokenFromQuery(req.query),
  ];
  return tokenSources.find(Boolean) || null;
};

const buildErrorResponse = (
  message,
  statusCode = 401,
  details = null,
  path = ""
) => ({
  success: false,
  error_msg: message,
  code: statusCode,
  details,
  timestamp: new Date().toISOString(),
  path,
});

const sendErrorResponse = (
  res,
  message,
  statusCode = 401,
  details = null,
  path = ""
) =>
  res
    .status(statusCode)
    .json(buildErrorResponse(message, statusCode, details, path));
export const protect = asyncHandler(async (req, res, next) => {
  try {
    console.log('🔐 [protect] Auth middleware triggered for:', req.method, req.originalUrl);
    const token = extractToken(req);

    if (!token) {
      console.warn(`🔒 [protect] No token found for ${req.method} ${req.originalUrl}`);
      return sendErrorResponse(
        res,
        "Not authorized, no token",
        401,
        "Please login to access this resource",
        req.originalUrl
      );
    }

    console.log('🔐 [protect] Token found, verifying...');
    let decoded;
    try {
      decoded = verifyAccessToken(token);
      console.log('🔐 [protect] Token verified successfully:', { 
        id: decoded.id, 
        role: decoded.role,
        email: decoded.email 
      });
    } catch (tokenError) {
      console.error('❌ [protect] Token verification failed:', tokenError.message);
      
      let errorMessage = 'Not authorized, token failed';
      let errorDetails = tokenError.message;
      
      if (tokenError.name === 'TokenExpiredError') {
        errorMessage = 'Token expired';
        errorDetails = 'Please login again';
      } else if (tokenError.name === 'JsonWebTokenError') {
        errorMessage = 'Invalid token';
        errorDetails = 'Please check your token and try again';
      }
      
      return sendErrorResponse(
        res,
        errorMessage,
        401,
        errorDetails,
        req.originalUrl
      );
    }
    if (mongoose.connection.readyState !== 1) {
      console.error('❌ [protect] Database connection unavailable');
      return sendErrorResponse(
        res,
        "Database unavailable",
        503,
        "Please try again later",
        req.originalUrl
      );
    }
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      console.error('❌ [protect] User not found for ID:', decoded.id);
      return sendErrorResponse(
        res,
        "User not found",
        404,
        "The user associated with this token no longer exists",
        req.originalUrl
      );
    }
    let isUserActive = false;
    if (user.status) {

      const blockedStatuses = ['suspended', 'deactivated', 'rejected', 'blocked'];
      isUserActive = !blockedStatuses.includes(String(user.status).toLowerCase());
      console.log(`🔐 [protect] User status: ${user.status} -> Active: ${isUserActive}`);
    } 

    else if (typeof user.isActive !== 'undefined') {
      isUserActive = user.isActive === true;
      console.log(`🔐 [protect] User isActive: ${user.isActive} -> Active: ${isUserActive}`);
    }

    else {
      isUserActive = true;
      console.log('🔐 [protect] No status/isActive field found, assuming active');
    }
    if (!isUserActive && user.role === 'admin') {
      console.log('🔄 [protect] Auto-activating admin user:', user.email);
      
      try {

        const updateData = {
          status: 'active',
          isVerified: true,
          approvedAt: new Date(),
          approvedBy: user._id,
          updatedAt: new Date()
        };
        if (!user.userId) {

          const timestamp = Date.now().toString().slice(-6);
          const random = Math.random().toString(36).substring(2, 5).toUpperCase();
          updateData.userId = `USER-${timestamp}-${random}`;
        }

        const updatedUser = await User.findByIdAndUpdate(
          user._id,
          updateData,
          { 
            new: true,
            runValidators: false
          }
        ).select('-password');

        if (updatedUser) {
          isUserActive = true;
          req.user = updatedUser;
          console.log('✅ [protect] Admin user auto-activated successfully');
        } else {
          console.error('❌ [protect] Failed to update admin user');
        }
      } catch (updateError) {
        console.error('❌ [protect] Error auto-activating admin:', updateError.message);

        isUserActive = true;
        console.log('⚠️ [protect] Admin activation failed, but allowing access for this request');
      }
    }

    if (!isUserActive) {
      console.error('❌ [protect] User account not active:', user.email, {
        status: user.status,
        isActive: user.isActive,
        role: user.role
      });
      return sendErrorResponse(
        res,
        "Account deactivated",
        403,
        "Please contact administrator to activate your account",
        req.originalUrl
      );
    }
    if (!req.user) {
      req.user = user;
    }
    
    console.log('✅ [protect] Authentication successful for user:', req.user.email);
    
    next();
  } catch (error) {
    console.error('❌ [protect] Unexpected error:', error.message);
    return sendErrorResponse(
      res,
      "Authentication failed",
      500,
      process.env.NODE_ENV === 'development' ? error.message : "Internal server error",
      req.originalUrl
    );
  }
});
export const simpleProtect = asyncHandler(async (req, res, next) => {
  try {
    console.log('🔐 [simpleProtect] Simple auth check for:', req.method, req.originalUrl);
    
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      console.warn('❌ [simpleProtect] No Bearer token in header');
      return res.status(401).json({
        success: false,
        error_msg: "No token provided or invalid format",
        details: "Authorization header must be in format: Bearer <token>"
      });
    }

    const token = authHeader.split(" ")[1];
    
    if (!process.env.JWT_SECRET) {
      console.error('❌ [simpleProtect] JWT_SECRET not configured');
      return res.status(500).json({
        success: false,
        error_msg: "Server configuration error",
        details: "JWT secret is not configured"
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('🔐 [simpleProtect] Token verified for user:', decoded.id);
    } catch (tokenError) {
      console.error('❌ [simpleProtect] Token verification failed:', tokenError.message);
      
      if (tokenError.name === "JsonWebTokenError") {
        return res.status(401).json({
          success: false,
          error_msg: "Invalid token",
          details: "The provided token is malformed or invalid"
        });
      }
      if (tokenError.name === "TokenExpiredError") {
        return res.status(401).json({
          success: false,
          error_msg: "Token expired",
          details: "Please login again to get a new token"
        });
      }

      return res.status(401).json({
        success: false,
        error_msg: "Token verification failed",
        details: tokenError.message
      });
    }

    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      console.error('❌ [simpleProtect] User not found for ID:', decoded.id);
      return res.status(401).json({
        success: false,
        error_msg: "User not found",
        details: "The user associated with this token no longer exists"
      });
    }
    let isUserActive = false;
    
    if (user.status) {
      const blockedStatuses = ['suspended', 'deactivated', 'rejected', 'blocked'];
      isUserActive = !blockedStatuses.includes(String(user.status).toLowerCase());
    } else if (typeof user.isActive !== 'undefined') {
      isUserActive = user.isActive === true;
    } else {
      isUserActive = true;
    }
    if (!isUserActive && user.role === 'admin') {
      console.log('🔄 [simpleProtect] Auto-activating admin user:', user.email);
      
      try {
        const updateData = {
          status: 'active',
          isVerified: true,
          approvedAt: new Date(),
          approvedBy: user._id
        };
        if (!user.userId) {
          const timestamp = Date.now().toString().slice(-6);
          const random = Math.random().toString(36).substring(2, 5).toUpperCase();
          updateData.userId = `USER-${timestamp}-${random}`;
        }

        const updatedUser = await User.findByIdAndUpdate(
          user._id,
          updateData,
          { 
            new: true,
            runValidators: false
          }
        );

        if (updatedUser) {
          req.user = updatedUser;
          isUserActive = true;
          console.log('✅ [simpleProtect] Admin user auto-activated successfully');
        }
      } catch (updateError) {
        console.error('❌ [simpleProtect] Error auto-activating admin:', updateError.message);

        isUserActive = true;
      }
    }

    if (!isUserActive) {
      console.error('❌ [simpleProtect] User account not active:', user.email, {
        status: user.status,
        isActive: user.isActive
      });
      return res.status(403).json({
        success: false,
        error_msg: "Account is not active",
        details: "Please contact administrator to activate your account"
      });
    }

    if (!req.user) {
      req.user = user;
    }
    
    console.log('✅ [simpleProtect] Authentication successful for:', req.user.email);
    next();
    
  } catch (error) {
    console.error("❌ [simpleProtect] Unexpected error:", error.message);
    return res.status(500).json({
      success: false,
      error_msg: "Authentication failed",
      details: process.env.NODE_ENV === 'development' ? error.message : "Internal server error"
    });
  }
});
export const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    console.error('❌ [admin] Access denied - User role:', req.user?.role);
    sendErrorResponse(
      res,
      "Not authorized as admin",
      403,
      "Administrator privileges required",
      req.originalUrl
    );
  }
};
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    console.log('🔐 [authorize] Checking authorization for roles:', allowedRoles);
    
    if (!req.user) {
      console.error('❌ [authorize] No user found in request');
      return sendErrorResponse(
        res,
        "Authentication required",
        401,
        "Protect middleware must run before authorization check",
        req.originalUrl
      );
    }

    console.log('🔐 [authorize] User role:', req.user.role, 'Allowed roles:', allowedRoles);
    const roleHierarchy = { 
      customer: 1, 
      staff: 2, 
      admin: 3, 
      superadmin: 4 
    };
    const isExplicitlyAllowed = allowedRoles.includes(req.user.role);
    const isHierarchicallyAllowed = allowedRoles.some(
      (role) => (roleHierarchy[req.user.role] || 0) >= (roleHierarchy[role] || 0)
    );

    if (!isExplicitlyAllowed && !isHierarchicallyAllowed) {
      console.error('❌ [authorize] Access denied for role:', req.user.role);
      return sendErrorResponse(
        res,
        `Access denied. Your role (${req.user.role}) is insufficient.`,
        403,
        { 
          requiredRoles: allowedRoles.join(", "),
          userRole: req.user.role
        },
        req.originalUrl
      );
    }

    console.log('✅ [authorize] Authorization successful for role:', req.user.role);
    next();
  };
};
export const adminOnly = (req, res, next) => {
  console.log('🔐 [adminOnly] Checking admin privileges');
  return authorize("admin", "superadmin")(req, res, next);
};

export const staffOrAdmin = (req, res, next) => {
  console.log('🔐 [staffOrAdmin] Checking staff or admin privileges');
  return authorize("staff", "admin", "superadmin")(req, res, next);
};

export const customerOnly = (req, res, next) => {
  console.log('🔐 [customerOnly] Checking customer privileges');
  return authorize("customer")(req, res, next);
};
export const optionalAuth = asyncHandler(async (req, res, next) => {
  try {
    console.log('🔐 [optionalAuth] Checking for optional authentication');
    
    const token = extractToken(req);
    if (!token) {
      console.log('🔐 [optionalAuth] No token found, proceeding anonymously');
      return next();
    }

    console.log('🔐 [optionalAuth] Token found, attempting validation...');
    
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      
      if (user) {
        req.user = user;
        console.log('✅ [optionalAuth] User authenticated:', user.email);
      }
    } catch (error) {
      console.log('⚠️ [optionalAuth] Token validation failed, proceeding anonymously:', error.message);
    }
    
    next();
  } catch (error) {
    console.error('❌ [optionalAuth] Unexpected error:', error.message);
    next();
  }
});
export const rateLimitAuth = (maxAttempts = 5, windowMs = 15 * 60 * 1000) => {
  const attempts = new Map();
  
  return (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();
    const windowStart = now - windowMs;
    for (const [key, data] of attempts.entries()) {
      if (data.timestamp < windowStart) {
        attempts.delete(key);
      }
    }
    
    const userAttempts = attempts.get(ip) || { count: 0, timestamp: now };
    
    if (userAttempts.count >= maxAttempts) {
      console.warn(`🚫 [rateLimitAuth] Rate limit exceeded for IP: ${ip}`);
      return sendErrorResponse(
        res,
        "Too many authentication attempts",
        429,
        `Please try again after ${Math.ceil((userAttempts.timestamp + windowMs - now) / 1000 / 60)} minutes`,
        req.originalUrl
      );
    }
    
    userAttempts.count++;
    userAttempts.timestamp = now;
    attempts.set(ip, userAttempts);
    
    next();
  };
};

export default {
  protect,
  admin,
  authorize,
  adminOnly,
  staffOrAdmin,
  customerOnly,
  optionalAuth,
  simpleProtect,
  rateLimitAuth
};