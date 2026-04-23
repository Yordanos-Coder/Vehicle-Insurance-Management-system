/**
 * Google OAuth Service for VIMS
 * Handles Google Sign-In integration with proper error handling and user experience
 */

class GoogleAuthService {
  constructor() {
    this.isInitialized = false;
    this.clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;
    this.apiBase = process.env.REACT_APP_API_URL || '/api';
  }

  /**
   * Initialize Google Identity Services
   */
  async initialize() {
    if (this.isInitialized) return true;

    if (!this.clientId) {
      throw new Error('Google Client ID not configured. Please set REACT_APP_GOOGLE_CLIENT_ID in your environment variables.');
    }

    try {
      await this.loadGoogleScript();
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize Google Auth:', error);
      throw new Error('Failed to load Google authentication. Please check your internet connection and try again.');
    }
  }

  /**
   * Load Google Identity Services script
   */
  loadGoogleScript() {
    return new Promise((resolve, reject) => {
      // Check if already loaded
      if (window.google && window.google.accounts) {
        return resolve();
      }

      // Check if script is already in DOM
      const existingScript = document.getElementById('google-identity-script');
      if (existingScript) {
        existingScript.onload = resolve;
        existingScript.onerror = reject;
        return;
      }

      // Create and load script
      const script = document.createElement('script');
      script.id = 'google-identity-script';
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        // Wait a bit for the script to fully initialize
        setTimeout(resolve, 100);
      };
      
      script.onerror = () => {
        reject(new Error('Failed to load Google Identity Services script'));
      };

      document.head.appendChild(script);
    });
  }

  /**
   * Sign in with Google using One Tap or popup
   */
  async signIn(options = {}) {
    const {
      onSuccess,
      onError,
      useOneTap = true,
      autoSelect = false
    } = options;

    try {
      await this.initialize();

      if (!window.google || !window.google.accounts) {
        throw new Error('Google Identity Services not available');
      }

      return new Promise((resolve, reject) => {
        // Initialize Google Identity
        window.google.accounts.id.initialize({
          client_id: this.clientId,
          callback: async (response) => {
            try {
              const result = await this.handleGoogleResponse(response);
              if (onSuccess) onSuccess(result);
              resolve(result);
            } catch (error) {
              if (onError) onError(error);
              reject(error);
            }
          },
          auto_select: autoSelect,
          cancel_on_tap_outside: true,
          use_fedcm_for_prompt: true
        });

        if (useOneTap) {
          // Try One Tap first
          window.google.accounts.id.prompt((notification) => {
            if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
              // Fallback to popup if One Tap is not available
              this.showPopup().then(resolve).catch(reject);
            }
          });
        } else {
          // Direct popup
          this.showPopup().then(resolve).catch(reject);
        }
      });
    } catch (error) {
      if (onError) onError(error);
      throw error;
    }
  }

  /**
   * Show Google Sign-In popup
   */
  showPopup() {
    return new Promise((resolve, reject) => {
      if (!window.google || !window.google.accounts) {
        reject(new Error('Google Identity Services not available'));
        return;
      }

      window.google.accounts.id.renderButton(
        document.createElement('div'), // Temporary element
        {
          theme: 'outline',
          size: 'large',
          type: 'standard',
          shape: 'rectangular',
          text: 'signin_with',
          logo_alignment: 'left'
        }
      );

      // Trigger the popup directly
      window.google.accounts.id.prompt();
    });
  }

  /**
   * Handle Google authentication response
   */
  async handleGoogleResponse(response) {
    if (!response || !response.credential) {
      throw new Error('No credential received from Google');
    }

    try {
      const apiResponse = await fetch(`${this.apiBase}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id_token: response.credential
        })
      });

      const data = await apiResponse.json();

      if (!apiResponse.ok) {
        throw new Error(data.error_msg || data.message || 'Google authentication failed');
      }

      if (!data.success || !data.data) {
        throw new Error('Invalid response from authentication server');
      }

      // Store authentication data
      const { user, access_token } = data.data;
      
      if (access_token) {
        localStorage.setItem('token', access_token);
      }
      
      if (user) {
        localStorage.setItem('user', JSON.stringify(user));
      }

      return {
        user,
        token: access_token,
        message: data.message || 'Google sign-in successful'
      };

    } catch (error) {
      console.error('Google authentication error:', error);
      
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Unable to connect to authentication server. Please check your internet connection.');
      }
      
      throw error;
    }
  }

  /**
   * Sign out from Google
   */
  async signOut() {
    try {
      if (window.google && window.google.accounts) {
        window.google.accounts.id.disableAutoSelect();
      }
      
      // Clear local storage
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      return true;
    } catch (error) {
      console.error('Google sign-out error:', error);
      return false;
    }
  }

  /**
   * Check if Google Auth is available
   */
  isAvailable() {
    return !!(this.clientId && window.google && window.google.accounts);
  }

  /**
   * Get user dashboard path based on role
   */
  getDashboardPath(user) {
    const role = user?.role?.toLowerCase();
    switch (role) {
      case 'admin':
        return '/admin/dashboard';
      case 'staff':
        return '/staff/dashboard';
      case 'customer':
      case 'user':
        return '/customer/dashboard';
      default:
        console.warn(`Unknown user role: ${role}. Defaulting to homepage.`);
        return '/';
    }
  }
}

// Export singleton instance
export default new GoogleAuthService();