const express = require('express');
const taskController = require('../controllers/task.controller');
const validate = require('../middlewares/validate.middleware');
const {
  taskBodySchema,
  completionBodySchema,
  taskIdSchema,
  taskQuerySchema,
} = require('../validators/task.validator');

const router = express.Router();

// These paths are added to /api/tasks, which is set in app.js
router.post('/', validate({ body: taskBodySchema }), taskController.createTask);
router.get('/', validate({ query: taskQuerySchema }), taskController.getTasks);
router.get('/:id', validate({ params: taskIdSchema }), taskController.getTaskById);
router.put(
  '/:id',
  validate({ params: taskIdSchema, body: taskBodySchema }),
  taskController.updateTask
);
router.patch(
  '/:id/complete',
  validate({ params: taskIdSchema, body: completionBodySchema }),
  taskController.updateTaskCompletion
);
router.delete('/:id', validate({ params: taskIdSchema }), taskController.deleteTask);

module.exports = router;
