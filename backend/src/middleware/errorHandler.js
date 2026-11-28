const multer = require('multer');
const config = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found.`,
    },
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Something went wrong on our cozy bookshelf server.';
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `Attachment exceeds maximum allowed size of ${Math.round(
        config.uploads.maxBytes / (1024 * 1024)
      )} MB.`;
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'At most 3 attachments can be uploaded per message.';
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    details = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = details.map((d) => d.message).join('; ') || 'Validation failed.';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = `Invalid identifier for ${err.path}.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_KEY';
    const fields = Object.keys(err.keyPattern || {});
    message = `A record with this ${fields.join(', ') || 'value'} already exists.`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Authentication token is invalid or expired.';
  }

  if (statusCode >= 500 && config.nodeEnv !== 'test') {
    console.error('[ESCAPE Error]', err);
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

module.exports = { notFoundHandler, errorHandler };
