const AppError = require('../utils/AppError');

/**
 * Restricts route access to users whose role is in `allowedRoles`.
 * Must be placed after `authenticate`.
 * @param {...('admin'|'engineer'|'viewer')} allowedRoles
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action')
      );
    }

    return next();
  };
}

module.exports = authorize;
