import jwt from 'jsonwebtoken';
export const signAccessToken = (payload, expiresIn = null) => {
  try {
    const secret = process.env.JWT_SECRET;
    
    if (!secret) {
      console.error('❌ JWT_SECRET is not defined in environment variables');
      throw new Error('JWT secret not configured');
    }

    const options = {
      expiresIn: expiresIn || process.env.JWT_EXPIRES_IN || '30d',
      issuer: 'abay-insurance-api',
      audience: 'abay-insurance-users'
    };

    const token = jwt.sign(payload, secret, options);
    
    console.log('🔐 Token generated for:', payload.email || payload.id);
    return token;
  } catch (error) {
    console.error('❌ Token generation error:', error.message);
    throw new Error('Failed to generate token');
  }
};
export const verifyAccessToken = (token) => {
  try {
    const secret = process.env.JWT_SECRET;
    
    if (!secret) {
      throw new Error('JWT secret not configured');
    }

    const decoded = jwt.verify(token, secret);
    return decoded;
  } catch (error) {
    console.error('❌ Token verification error:', error.message);
    
    if (error.name === 'TokenExpiredError') {
      throw new Error('Token has expired');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('Invalid token');
    } else {
      throw new Error('Token verification failed');
    }
  }
};
export const extractTokenFromHeader = (authHeader) => {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
};