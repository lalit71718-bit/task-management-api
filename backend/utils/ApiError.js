// An error that also knows which HTTP status code it should produce
class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors; // optional list of { field, message }
  }
}

module.exports = ApiError;
