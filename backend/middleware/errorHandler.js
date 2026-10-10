/**
 * Centralized Error Handler for Nearby Hyperlocal Platform
 * Formats errors consistently and ensures zero stack trace leakage in production.
 */

export const errorHandler = (err, req, res, next) => {
  const isProduction = process.env.NODE_ENV === 'production';

  // Log error internally with contextual metadata
  console.error(`[Error Handler] ${req.method} ${req.originalUrl}:`, {
    message: err.message,
    name: err.name,
    status: err.status || err.statusCode,
    ...(isProduction ? {} : { stack: err.stack })
  });

  // 1. CORS Origin Blocked Error
  if (err.message && err.message.includes('CORS error: Origin')) {
    return res.status(403).json({
      success: false,
      code: 'CORS_FORBIDDEN',
      message: err.message
    });
  }

  // 2. Mongoose CastError (e.g. invalid ObjectId format)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      code: 'INVALID_ID_FORMAT',
      message: `Resource not found with specified ${err.path}: "${err.value}".`
    });
  }

  // 3. Mongoose Validation Errors
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message
    }));
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_FAILED',
      message: 'Database schema validation failed.',
      errors
    });
  }

  // 4. MongoDB Duplicate Key Error (E11000)
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldName = fields[0] || 'record';
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_ENTRY',
      message: `A record with this ${fieldName} already exists.`
    });
  }

  // 5. JWT Authentication Errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      code: 'INVALID_TOKEN',
      message: 'Authentication token is malformed or invalid.'
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      code: 'TOKEN_EXPIRED',
      message: 'Your session has expired. Please log in again.'
    });
  }

  // 6. Multer File Upload Errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        code: 'FILE_TOO_LARGE',
        message: 'Uploaded file exceeds the maximum allowed size of 5 MB.'
      });
    }
    return res.status(400).json({
      success: false,
      code: 'UPLOAD_ERROR',
      message: err.message || 'Error occurred during file upload.'
    });
  }

  // 7. Generic Fallback Server Error
  const statusCode = err.status || err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    code: err.code || 'INTERNAL_SERVER_ERROR',
    message: isProduction && statusCode === 500 ? 'An unexpected internal server error occurred.' : err.message,
    ...(isProduction ? {} : { stack: err.stack })
  });
};

export default errorHandler;
