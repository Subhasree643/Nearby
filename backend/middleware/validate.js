/**
 * Reusable Zod Validation Middleware for Express Route Handlers
 * Validates req.body, req.query, or req.params against standard Zod schemas.
 */

export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message
    }));
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: result.error.issues[0]?.message || 'Invalid request payload.',
      errors: formattedErrors
    });
  }
  req.validatedBody = result.data;
  next();
};

export const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message
    }));
    return res.status(400).json({
      success: false,
      code: 'QUERY_VALIDATION_ERROR',
      message: result.error.issues[0]?.message || 'Invalid query parameters.',
      errors: formattedErrors
    });
  }
  req.validatedQuery = result.data;
  next();
};

export default {
  validateBody,
  validateQuery
};
