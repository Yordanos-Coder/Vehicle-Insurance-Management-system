// Simplified API_BASE configuration
// In development with proxy: use '/api'
// In production or with explicit URL: use full URL
const rawApiBase = process.env.REACT_APP_API_URL;

let API_BASE;
if (rawApiBase) {
  // Explicit API URL provided
  API_BASE = rawApiBase.startsWith('http') ? rawApiBase : `http://${rawApiBase}`;
} else {
  // No explicit URL - prefer the dev server proxy in development to avoid CORS
  // and rely on the `proxy` field in package.json. In production the same
  // relative path will be used (assumed to be configured by the deployment).
  API_BASE = '/api';
}

console.log('🔧 API_BASE configured as:', API_BASE);

export { API_BASE };

export function getToken() {
  try {

    const token = localStorage.getItem('token');
    if (token) return token;
    const userInfoRaw = localStorage.getItem('userInfo');
    if (userInfoRaw) {
      try {
        const user = JSON.parse(userInfoRaw);
        if (user && user.token) return user.token;
        if (user && user.access_token) return user.access_token;
      } catch (e) {

      }
    }
    const userRaw = localStorage.getItem('user');
    if (userRaw) {
      try {
        const userObj = JSON.parse(userRaw);
        if (userObj && userObj.token) return userObj.token;
        if (userObj && userObj.access_token) return userObj.access_token;
      } catch (e) {

      }
    }

    return null;
  } catch (e) {
    return null;
  }
}

export function getAuthHeaders(includeContentType = true) {
  const token = getToken();
  const headers = {};
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  // Only include Content-Type if requested (don't include for FormData uploads)
  if (includeContentType) {
    headers['Content-Type'] = 'application/json';
  }
  
  return headers;
}

export function clearAuth() {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('userInfo');
  } catch (e) {}
}

export default { API_BASE, getToken, getAuthHeaders, clearAuth };
