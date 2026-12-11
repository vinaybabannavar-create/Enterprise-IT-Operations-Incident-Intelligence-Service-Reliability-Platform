const AppError = require('../utils/AppError');

/**
 * Validates request body, params, and/or query against Zod schemas.
 * @param {{ body?: import('zod').ZodTypeAny, params?: import('zod').ZodTypeAny, query?: import('zod').ZodTypeAny }} schemas
 */
function validate(schemas) {
  return (req, res, next) => {
    const targets = ['body', 'params', 'query'];
    const issues = [];

    for (const target of targets) {
      if (!schemas[target]) continue;
      const result = schemas[target].safeParse(req[target]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          issues.push({
            location: target,
            field: issue.path.join('.'),
            message: issue.message
          });
        }
      } else {
        req[target] = result.data;
      }
    }

    if (issues.length > 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', issues));
    }

    return next();
  };
}

module.exports = validate;
