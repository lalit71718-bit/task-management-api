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

module.exports = { taskBodySchema, completionBodySchema, taskIdSchema };
