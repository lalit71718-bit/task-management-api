const ApiError = require('../utils/ApiError');

// Runs when no route matched the request
const notFound = (req, res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.path}`));
};

// Turns known errors into an ApiError. Anything unknown becomes a 500.
const toApiError = (err) => {
  if (err instanceof ApiError) {
    return err;
  }

  // express.json() could not parse the body
  if (err.type === 'entity.parse.failed') {
    return new ApiError(400, 'Request body contains invalid JSON');
  }

  // Other client errors raised by Express, such as a body that is too large
  if (err.status >= 400 && err.status < 500) {
    return new ApiError(err.status, err.message);
  }

  // The Mongoose schema rejected the data
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((fieldError) => ({
      field: fieldError.path,
      message: fieldError.message,
    }));
    return new ApiError(400, 'Validation failed', errors);
  }

  return new ApiError(500, 'Internal server error');
};

// Express recognises an error handler by its four parameters
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const { statusCode, message, errors } = toApiError(err);

  if (statusCode >= 500) {
    console.error(err); // full details stay in the server log
  }

  // JSON leaves out errors when it is undefined
  res.status(statusCode).json({ success: false, message, errors });
};

module.exports = { notFound, errorHandler };
