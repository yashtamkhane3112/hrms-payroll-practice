import { ZodError } from 'zod';

export function validate(schema) {
  return (req, res, next) => {
    try {
      schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const fields = {};
        for (const issue of err.issues) {
          const path = issue.path.join('.');
          fields[path] = issue.message;
        }
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid input', fields },
          statusCode: 400
        });
      }
      next(err);
    }
  };
}

export function validateQuery(schema) {
  return (req, res, next) => {
    try {
      // CONCEPT: parse() returns a NEW object — it doesn't mutate the input
      // What it does: Grabs zod's parsed output (with coercion applied) and
      // makes it the req.query the handlers actually see.
      // Why we use it: schema.parse() alone only VALIDATES. Its coercions
      // (e.g. "2" -> 2) live in the returned value, which the old code threw
      // away — so handlers received the raw strings and strict comparisons
      // like e.departmentId === departmentId silently matched nothing.
      // Object.defineProperty is used because Express 5 exposes req.query as
      // a getter; plain assignment would throw in strict-mode ESM.
      const parsed = schema.parse(req.query);
      Object.defineProperty(req, 'query', {
        value: parsed,
        writable: true,
        enumerable: true,
        configurable: true
      });
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const fields = {};
        for (const issue of err.issues) {
          const path = issue.path.join('.');
          fields[path] = issue.message;
        }
        return res.status(400).json({
          success: false,
          error: { code: 'VALIDATION_ERROR', message: 'Invalid query parameters', fields },
          statusCode: 400
        });
      }
      next(err);
    }
  };
}