const { z } = require('zod');

const bodyError = { error: 'Request body must be a JSON object' };

// Used by POST and PUT. Fields that are not listed here are removed.
const taskBodySchema = z.object(
  {
    title: z
      .string({
        error: (issue) =>
          issue.input === undefined ? 'Title is required' : 'Title must be text',
      })
      .trim()
      .min(1, 'Title is required')
      .max(100, 'Title cannot be longer than 100 characters'),
    description: z
      .string('Description must be text')
      .trim()
      .max(1000, 'Description cannot be longer than 1000 characters')
      .optional(),
    completed: z.boolean('Completed must be true or false').optional(),
    priority: z
      .enum(['low', 'medium', 'high'], 'Priority must be low, medium or high')
      .optional(),
    dueDate: z
      .union(
        [z.iso.date(), z.iso.datetime({ offset: true })],
        'Due date must be a valid date, such as 2027-02-01'
      )
      .optional(),
  },
  bodyError
);

const completionBodySchema = z.object(
  { completed: z.boolean('Completed must be true or false') },
  bodyError
);

const taskIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid task ID'),
});

// Query values always arrive as text, so numbers and booleans are converted here
const taskQuerySchema = z.object({
  search: z
    .string('Search must be a single text value')
    .trim()
    .max(100, 'Search cannot be longer than 100 characters')
    .optional(),
  completed: z
    .enum(['true', 'false'], 'Completed must be true or false')
    .transform((value) => value === 'true')
    .optional(),
  priority: z
    .enum(['low', 'medium', 'high'], 'Priority must be low, medium or high')
    .optional(),
  sortBy: z
    .enum(
      ['createdAt', 'dueDate', 'urgency'],
      'sortBy must be createdAt, dueDate or urgency'
    )
    .default('createdAt'),
  order: z.enum(['asc', 'desc'], 'Order must be asc or desc').default('desc'),
  page: z.coerce
    .number('Page must be a number')
    .int('Page must be a whole number')
    .min(1, 'Page must be at least 1')
    .default(1),
  limit: z.coerce
    .number('Limit must be a number')
    .int('Limit must be a whole number')
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot be more than 100')
    .default(10),
});

module.exports = {
  taskBodySchema,
  completionBodySchema,
  taskIdSchema,
  taskQuerySchema,
};
