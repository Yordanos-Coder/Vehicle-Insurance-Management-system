const notFound = (req, res, next) => {
  const error = new Error(`Not Found - ${req.originalUrl}`);
  error.statusCode = 404;
  error.code = 'RESOURCE_NOT_FOUND';
  next(error);
};
const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;
  error.stack = err.stack;
  console.log("Error:", error.message);
  console.log("Path:", req.originalUrl);
  if (err.name === 'CastError') {
    const message = `Resource not found with id of ${err.value}`;
    error = {
      message,
      statusCode: 404,
      code: 'INVALID_ID_FORMAT'
    };
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const value = err.keyValue[field];
    const message = `Duplicate field value: ${value}. Please use another value.`;
    error = {
      message,
      statusCode: 400,
      code: 'DUPLICATE_ENTRY'
    };
  }
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map(val => ({
      field: val.path,
      message: val.message
    }));
    
    const message = 'Validation failed. Please check your input.';
    error = {
      message,
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: errors
    };
  }
  if (err.name === 'MulterError' || err.code === 'LIMIT_UNEXPECTED_FILE') {
    const field = err.field || (Array.isArray(err.field) ? err.field.join(',') : err.field) || 'file';
    error = {
      message: `Unexpected file field: ${field}`,
      statusCode: 400,
      code: 'UNEXPECTED_FILE_FIELD'
    };
  }
  if (err.name === 'JsonWebTokenError') {
    error = {
      message: 'Invalid token. Please log in again.',
      statusCode: 401,
      code: 'INVALID_TOKEN'
    };
  }

  if (err.name === 'TokenExpiredError') {
    error = {
      message: 'Token has expired. Please log in again.',
      statusCode: 401,
      code: 'TOKEN_EXPIRED'
    };
  }
  const statusCode = error.statusCode || err.statusCode || res.statusCode || 500;
  const errorResponse = {
    success: false,
    error: {
      message: error.message || 'Internal Server Error',
      code: error.code || 'INTERNAL_ERROR',
      timestamp: new Date().toISOString(),
      path: req.originalUrl
    }
  };
  if (process.env.NODE_ENV === 'development') {
    errorResponse.error.stack = error.stack;
    if (error.details) {
      errorResponse.error.details = error.details;
    }
  }
  res.status(statusCode).json(errorResponse);
};
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export { notFound, errorHandler, asyncHandler };