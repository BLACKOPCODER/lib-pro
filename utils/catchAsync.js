/**
 * Wraps async route handlers to automatically catch errors
 * and pass them to Express error middleware — eliminates try/catch boilerplate.
 */
const catchAsync = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = catchAsync;
