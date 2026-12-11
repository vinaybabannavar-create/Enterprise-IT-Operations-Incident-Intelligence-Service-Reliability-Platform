/**
 * Wraps an async Express route/controller handler so rejected promises
 * are passed directly to Express's central error middleware.
 * @param {Function} fn
 * @returns {import('express').RequestHandler}
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
