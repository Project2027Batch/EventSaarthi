import { ApiError } from '../utils/ApiError.js';

export function validate(schema, source = 'body') {
  return function validateRequest(req, res, next) {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(
        new ApiError(
          400,
          'Request validation failed',
          result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message
          }))
        )
      );
    }

    req.validated = req.validated || {};
    req.validated[source] = result.data;
    return next();
  };
}
