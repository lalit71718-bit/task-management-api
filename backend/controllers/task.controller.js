const taskService = require('../services/task.service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const createTask = asyncHandler(async (req, res) => {
  const task = await taskService.createTask(req.validated.body);

  res.status(201).json({
    success: true,
    message: 'Task created successfully',
    data: task,
  });
});

const getTasks = asyncHandler(async (req, res) => {
  const { tasks, pagination } = await taskService.getTasks(req.validated.query);

  res.status(200).json({
    success: true,
    message: 'Tasks retrieved successfully',
    data: tasks,
    pagination,
  });
});

const getTaskById = asyncHandler(async (req, res) => {
  const task = await taskService.getTaskById(req.validated.params.id);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task retrieved successfully',
    data: task,
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const { params, body } = req.validated;
  const task = await taskService.updateTask(params.id, body);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task updated successfully',
    data: task,
  });
});

const updateTaskCompletion = asyncHandler(async (req, res) => {
  const { params, body } = req.validated;
  const task = await taskService.updateTaskCompletion(params.id, body.completed);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: `Task marked as ${task.completed ? 'completed' : 'pending'}`,
    data: task,
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await taskService.deleteTask(req.validated.params.id);

  if (!task) {
    throw new ApiError(404, 'Task not found');
  }

  res.status(200).json({
    success: true,
    message: 'Task deleted successfully',
    data: task,
  });
});

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskCompletion,
  deleteTask,
};
