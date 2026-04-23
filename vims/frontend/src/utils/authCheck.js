/**
 * Authentication Check Utility
 * Provides functions to verify and manage authentication state
 */

/**
 * Check if user is authenticated
 * @returns {boolean} True if user has valid token
 */
export const isAuthenticated = () => {
  const token = localStorage.getItem('token');
  const userInfo = localStorage.getItem('userInfo');
  
  if (!token || !userInfo) {
    console.log('❌ [Auth] Not authenticated - missing token or userInfo');
    return false;
  }
  
  try {
    // Check if token is expired (JWT format)
    if (token.startsWith('eyJ')) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const exp = payload.exp;
      const now = Math.floor(Date.now() / 1000);
      
      if (exp < now) {
        console.log('❌ [Auth] Token expired');
        return false;
      }
    }
    
    return true;
  } catch (error) {
    console.error('❌ [Auth] Error checking token:', error);
    return false;
  }
};

/**
 * Get current user info
 * @returns {Object|null} User info or null if not authenticated
 */
export const getCurrentUser = () => {
  try {
    const userInfo = localStorage.getItem('userInfo');
    if (!userInfo) return null;
    
    return JSON.parse(userInfo);
  } catch (error) {
    console.error('❌ [Auth] Error parsing userInfo:', error);
    return null;
  }
};

/**
 * Get authentication token
 * @returns {string|null} Token or null if not found
 */
export const getAuthToken = () => {
  let token = localStorage.getItem('token');
  
  if (!token) {
    // Try to get from userInfo
    try {
      const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
      token = userInfo.token || userInfo.access_token;
      
      // Sync to localStorage if found
      if (token) {
        localStorage.setItem('token', token);
      }
    } catch (error) {
      console.error('❌ [Auth] Error getting token from userInfo:', error);
    }
  }
  
  return token;
};

/**
 * Check if user has specific role
 * @param {string} role - Role to check (admin, staff, customer)
 * @returns {boolean} True if user has the role
 */
export const hasRole = (role) => {
  const user = getCurrentUser();
  return user?.role === role;
};

/**
 * Check if user is admin
 * @returns {boolean} True if user is admin
 */
export const isAdmin = () => hasRole('admin');

/**
 * Check if user is staff
 * @returns {boolean} True if user is staff
 */
export const isStaff = () => hasRole('staff');

/**
 * Check if user is customer
 * @returns {boolean} True if user is customer
 */
export const isCustomer = () => hasRole('customer');

/**
 * Clear authentication data
 */
export const clearAuth = () => {
  console.log('🔄 [Auth] Clearing authentication data');
  localStorage.removeItem('token');
  localStorage.removeItem('authToken');
  localStorage.removeItem('userInfo');
  localStorage.removeItem('user');
};

/**
 * Redirect to login page
 */
export const redirectToLogin = () => {
  console.log('🔄 [Auth] Redirecting to login page');
  clearAuth();
  window.location.href = '/login';
};

/**
 * Check authentication and redirect if not authenticated
 * @param {string} requiredRole - Optional role requirement
 * @returns {boolean} True if authenticated (and has required role if specified)
 */
export const requireAuth = (requiredRole = null) => {
  if (!isAuthenticated()) {
    console.log('❌ [Auth] Authentication required - redirecting to login');
    redirectToLogin();
    return false;
  }
  
  if (requiredRole && !hasRole(requiredRole)) {
    console.log(`❌ [Auth] Role ${requiredRole} required - user has ${getCurrentUser()?.role}`);
    return false;
  }
  
  return true;
};

/**
 * Get time until token expires
 * @returns {number} Seconds until expiration, or -1 if expired/invalid
 */
export const getTokenTimeRemaining = () => {
  try {
    const token = getAuthToken();
    if (!token || !token.startsWith('eyJ')) return -1;
    
    const payload = JSON.parse(atob(token.split('.')[1]));
    const exp = payload.exp;
    const now = Math.floor(Date.now() / 1000);
    
    return exp - now;
  } catch (error) {
    console.error('❌ [Auth] Error getting token time remaining:', error);
    return -1;
  }
};

/**
 * Check if token will expire soon (within 5 minutes)
 * @returns {boolean} True if token expires soon
 */
export const isTokenExpiringSoon = () => {
  const timeRemaining = getTokenTimeRemaining();
  return timeRemaining > 0 && timeRemaining < 300; // 5 minutes
};

export default {
  isAuthenticated,
  getCurrentUser,
  getAuthToken,
  hasRole,
  isAdmin,
  isStaff,
  isCustomer,
  clearAuth,
  redirectToLogin,
  requireAuth,
  getTokenTimeRemaining,
  isTokenExpiringSoon
};
