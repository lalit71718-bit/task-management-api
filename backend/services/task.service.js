const Task = require('../models/task.model');

const createTask = (data) => Task.create(data);

const getTasks = () => Task.find().sort({ createdAt: -1 });

const getTaskById = (id) => Task.findById(id);

// PUT replaces the whole task, so fields that were not sent are reset
const updateTask = async (id, data) => {
  const task = await Task.findById(id);

  if (!task) {
    return null;
  }

  task.set({
    title: data.title,
    description: data.description,
    completed: data.completed ?? false,
    priority: data.priority ?? 'medium',
    dueDate: data.dueDate,
  });

  return task.save();
};

const updateTaskCompletion = (id, completed) =>
  Task.findByIdAndUpdate(
    id,
    { completed },
    { returnDocument: 'after', runValidators: true }
  );

const deleteTask = (id) => Task.findByIdAndDelete(id);

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskCompletion,
  deleteTask,
};
