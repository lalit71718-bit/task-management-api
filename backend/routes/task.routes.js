const express = require('express');
const taskController = require('../controllers/task.controller');

const router = express.Router();

// These paths are added to /api/tasks, which is set in app.js
router.post('/', taskController.createTask);
router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTaskById);
router.put('/:id', taskController.updateTask);
router.patch('/:id/complete', taskController.updateTaskCompletion);
router.delete('/:id', taskController.deleteTask);

module.exports = router;
