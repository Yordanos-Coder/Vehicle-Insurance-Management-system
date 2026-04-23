import React, { useState, useEffect } from 'react';
import GoogleAuthService from '../../services/googleAuth';

/**
 * Google Auth Test Component
 * Use this component to test Google OAuth integration
 */
const GoogleAuthTest = () => {
  const [status, setStatus] = useState('Initializing...');
  const [isAvailable, setIsAvailable] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const testGoogleAuth = async () => {
      try {
        await GoogleAuthService.initialize();
        setIsAvailable(true);
        setStatus('✅ Google Auth initialized successfully');
      } catch (error) {
        setIsAvailable(false);
        setStatus(`❌ Google Auth initialization failed: ${error.message}`);
      }
    };

    testGoogleAuth();
  }, []);

  const handleTestSignIn = async () => {
    setLoading(true);
    try {
      const result = await GoogleAuthService.signIn({
        useOneTap: false,
        onSuccess: (result) => {
          setUser(result.user);
          setStatus(`✅ Sign-in successful: ${result.user.email}`);
        },
        onError: (error) => {
          setStatus(`❌ Sign-in failed: ${error.message}`);
        }
      });
    } catch (error) {
      setStatus(`❌ Sign-in error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await GoogleAuthService.signOut();
      setUser(null);
      setStatus('✅ Signed out successfully');
    } catch (error) {
      setStatus(`❌ Sign-out error: ${error.message}`);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-8 p-6 bg-white rounded-lg shadow-lg border">
      <h2 className="text-xl font-bold mb-4 text-center">Google Auth Test</h2>
      
      {/* Status */}
      <div className="mb-4 p-3 rounded-lg bg-gray-100">
        <p className="text-sm font-mono">{status}</p>
      </div>

      {/* Configuration Check */}
      <div className="mb-4 space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span>Client ID:</span>
          <span className={process.env.REACT_APP_GOOGLE_CLIENT_ID ? 'text-green-600' : 'text-red-600'}>
            {process.env.REACT_APP_GOOGLE_CLIENT_ID ? '✅ Configured' : '❌ Missing'}
          </span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>Google SDK:</span>
          <span className={isAvailable ? 'text-green-600' : 'text-red-600'}>
            {isAvailable ? '✅ Available' : '❌ Not Available'}
          </span>
        </div>
      </div>

      {/* User Info */}
      {user && (
        <div className="mb-4 p-3 rounded-lg bg-green-100 border border-green-300">
          <h3 className="font-semibold text-green-800 mb-2">Signed In User:</h3>
          <div className="text-sm space-y-1">
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Role:</strong> {user.role}</p>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-3">
        {!user ? (
          <button
            onClick={handleTestSignIn}
            disabled={!isAvailable || loading}
            className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors ${
              isAvailable && !loading
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {loading ? 'Testing Sign-In...' : 'Test Google Sign-In'}
          </button>
        ) : (
          <button
            onClick={handleSignOut}
            className="w-full py-2 px-4 rounded-lg font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors"
          >
            Sign Out
          </button>
        )}

        {/* Configuration Help */}
        {!isAvailable && (
          <div className="text-xs text-gray-600 bg-yellow-50 p-3 rounded-lg border border-yellow-200">
            <p className="font-semibold mb-1">Configuration Required:</p>
            <p>1. Set REACT_APP_GOOGLE_CLIENT_ID in your .env file</p>
            <p>2. Configure OAuth consent screen in Google Cloud Console</p>
            <p>3. Add authorized origins: http://localhost:3001</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default GoogleAuthTest;