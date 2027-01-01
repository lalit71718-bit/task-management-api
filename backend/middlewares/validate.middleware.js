const ApiError = require('../utils/ApiError');

// Example: validate({ params: taskIdSchema, body: taskBodySchema })
const validate = (schemas) => (req, res, next) => {
  const validated = {};
  const errors = [];

  for (const [source, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[source]);

    if (result.success) {
      validated[source] = result.data;
    } else {
      for (const issue of result.error.issues) {
        errors.push({
          field: issue.path.join('.') || source,
          message: issue.message,
        });
      }
    }
  }

  if (errors.length > 0) {
    return next(new ApiError(400, 'Validation failed', errors));
  }

  // Controllers read the cleaned data from here
  req.validated = validated;
  next();
};

module.exports = validate;
