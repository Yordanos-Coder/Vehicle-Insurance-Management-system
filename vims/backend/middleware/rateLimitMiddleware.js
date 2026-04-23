import rateLimit from 'express-rate-limit';
import slowDown from 'express-slow-down';
import MongoStore from 'rate-limit-mongo';
const createMongoStore = () => {
  try {
    return new MongoStore({
      uri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/vims',
      collectionName: 'rate_limits',
      expireTimeMs: 15 * 60 * 1000
    });
  } catch (error) {
    console.warn('MongoDB rate limit store failed, using memory store:', error.message);
    return undefined;
  }
};
export const generalRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {

    return req.user?.id || req.ip;
  },
  skip: (req) => {

    return process.env.NODE_ENV === 'development' && req.user?.role === 'admin';
  }
});
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    retryAfter: '15 minutes'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {

    return `${req.body.email || 'unknown'}:${req.ip}`;
  },
  skipSuccessfulRequests: true,
  skipFailedRequests: false
});
export const passwordResetRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: {
    success: false,
    message: 'Too many password reset attempts, please try again later.',
    retryAfter: '1 hour'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {
    return `${req.body.email || 'unknown'}:${req.ip}`;
  }
});
export const uploadRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many file uploads, please wait before uploading more files.',
    retryAfter: '1 minute'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {
    return req.user?.id || req.ip;
  }
});
export const apiEndpointRateLimit = (maxRequests = 50, windowMinutes = 15) => {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    max: maxRequests,
    message: {
      success: false,
      message: `Too many requests to this endpoint, please try again later.`,
      retryAfter: `${windowMinutes} minutes`
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: createMongoStore(),
    keyGenerator: (req) => {
      return `${req.originalUrl}:${req.user?.id || req.ip}`;
    }
  });
};
export const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000,
  delayAfter: 50,
  delayMs: 500,
  maxDelayMs: 20000,
  store: createMongoStore(),
  keyGenerator: (req) => {
    return req.user?.id || req.ip;
  }
});
export const roleBasedRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: (req) => {

    switch (req.user?.role) {
      case 'admin':
        return 500;
      case 'staff':
        return 200;
      case 'customer':
        return 100;
      default:
        return 50;
    }
  },
  message: (req) => ({
    success: false,
    message: `Rate limit exceeded for ${req.user?.role || 'anonymous'} users.`,
    retryAfter: '15 minutes'
  }),
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {
    return `${req.user?.role || 'anonymous'}:${req.user?.id || req.ip}`;
  }
});
export const paymentRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many payment attempts, please contact support if you need assistance.',
    retryAfter: '1 hour'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {
    return req.user?.id || req.ip;
  }
});
export const claimRateLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: 'Too many claim submissions today, please contact support if you need to submit more claims.',
    retryAfter: '24 hours'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {
    return req.user?.id || req.ip;
  }
});
export const registrationRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: {
    success: false,
    message: 'Too many registration attempts from this IP, please try again later.',
    retryAfter: '1 hour'
  },
  standardHeaders: true,
  legacyHeaders: false,
  store: createMongoStore(),
  keyGenerator: (req) => {
    return req.ip;
  }
});
export const advancedRateLimit = (options = {}) => {
  const {
    windowMs = 15 * 60 * 1000,
    maxRequests = 100,
    skipSuccessful = false,
    skipFailed = false,
    customKeyGenerator = null,
    customSkipFunction = null,
    customMessage = null
  } = options;

  return rateLimit({
    windowMs,
    max: maxRequests,
    message: customMessage || {
      success: false,
      message: 'Rate limit exceeded, please try again later.',
      retryAfter: Math.ceil(windowMs / 60000) + ' minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: createMongoStore(),
    keyGenerator: customKeyGenerator || ((req) => req.user?.id || req.ip),
    skip: customSkipFunction || (() => false),
    skipSuccessfulRequests: skipSuccessful,
    skipFailedRequests: skipFailed,
    onLimitReached: (req, res, options) => {
      console.warn(`Rate limit reached for ${req.ip} on ${req.originalUrl}`);
      if (global.analyticsService) {
        global.analyticsService.trackEvent('rate_limit_exceeded', {
          userId: req.user?.id,
          userRole: req.user?.role || 'anonymous',
          requestInfo: {
            ip: req.ip,
            endpoint: req.originalUrl,
            method: req.method,
            userAgent: req.get('User-Agent')
          },
          eventData: {
            windowMs,
            maxRequests,
            currentRequests: options.totalHits
          }
        });
      }
    }
  });
};
export const rateLimitHeaders = (req, res, next) => {

  res.set({
    'X-RateLimit-Policy': 'VIMS-Standard',
    'X-RateLimit-Identifier': req.user?.id || req.ip
  });
  
  next();
};
export const bypassRateLimit = (req, res, next) => {

  const bypassConditions = [

    req.originalUrl === '/api/health',

    process.env.NODE_ENV === 'development' && req.user?.role === 'admin',

    req.headers['x-api-key'] === process.env.BYPASS_API_KEY
  ];

  if (bypassConditions.some(condition => condition)) {
    req.skipRateLimit = true;
  }

  next();
};
export const rateLimitMonitor = (req, res, next) => {
  const originalSend = res.send;
  
  res.send = function(data) {

    if (res.statusCode === 429) {
      console.warn(`🚨 Rate limit triggered: ${req.method} ${req.originalUrl} from ${req.ip}`);
      if (process.env.NODE_ENV === 'production') {
      }
    }

    originalSend.call(this, data);
  };

  next();
};

export default {
  generalRateLimit,
  authRateLimit,
  passwordResetRateLimit,
  uploadRateLimit,
  apiEndpointRateLimit,
  speedLimiter,
  roleBasedRateLimit,
  paymentRateLimit,
  claimRateLimit,
  registrationRateLimit,
  advancedRateLimit,
  rateLimitHeaders,
  bypassRateLimit,
  rateLimitMonitor
};