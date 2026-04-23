import axios from 'axios';
import { API_BASE } from './auth';
import { toast } from 'react-hot-toast';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

// Track if we're already showing a 401 error to avoid spam
let isShowingAuthError = false;

api.interceptors.request.use((config) => {
  try {
    // Try multiple token sources
    let token = localStorage.getItem('token') || 
                localStorage.getItem('authToken');
    
    if (!token) {
      const userInfoRaw = localStorage.getItem('userInfo');
      if (userInfoRaw) {
        try {
          const userInfo = JSON.parse(userInfoRaw);
          token = userInfo.token || userInfo.access_token || userInfo.accessToken;
          
          // If token found in userInfo but not in localStorage, save it
          if (token && !localStorage.getItem('token')) {
            console.log('🔄 [API] Syncing token from userInfo to localStorage');
            localStorage.setItem('token', token);
          }
        } catch (parseError) {
          console.error('❌ [API] Failed to parse userInfo:', parseError);
        }
      }
    }
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('🔑 [API] Token attached:', config.method.toUpperCase(), config.url);
    } else {
      console.warn('⚠️ [API] No token found for:', config.method.toUpperCase(), config.url);
      console.log('📋 Available localStorage keys:', Object.keys(localStorage));
    }
  } catch (e) {
    console.error('❌ [API] Error in request interceptor:', e);
  }
  return config;
}, (err) => Promise.reject(err));

// Response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('❌ [API] 401 Unauthorized - Token invalid or expired');
      console.log('Error details:', error.response?.data);
      
      const errorMsg = error.response?.data?.error_msg || 
                      error.response?.data?.message || 
                      'Authentication failed';
      console.error('Auth error message:', errorMsg);
      
      // Show user-friendly error message (only once)
      if (!isShowingAuthError) {
        isShowingAuthError = true;
        
        toast.error('Session expired. Please log in again.', {
          duration: 4000,
          id: 'auth-error' // Prevent duplicate toasts
        });
        
        // Clear auth data and redirect to login after a delay
        setTimeout(() => {
          console.log('🔄 [API] Clearing auth data and redirecting to login...');
          localStorage.removeItem('token');
          localStorage.removeItem('authToken');
          localStorage.removeItem('userInfo');
          
          // Redirect to login
          window.location.href = '/login';
          
          // Reset flag after redirect
          setTimeout(() => {
            isShowingAuthError = false;
          }, 1000);
        }, 2000);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
