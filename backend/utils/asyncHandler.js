// Wraps an async controller so that any error it throws reaches next()
const asyncHandler = (fn) => (req, res, next) => {
  fn(req, res, next).catch(next);
};

module.exports = asyncHandler;
