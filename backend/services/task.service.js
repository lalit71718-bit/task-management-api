const Task = require('../models/task.model');

const createTask = (data) => Task.create(data);

// Makes characters such as . * ( match themselves instead of acting as a pattern
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Pending tasks first, nearest due date at the top, tasks without a date after them.
// A normal sort puts missing dates first, so this adds a temporary field to sort by.
const findByUrgency = (filter, skip, limit) =>
  Task.aggregate([
    { $match: filter },
    { $set: { hasNoDueDate: { $lte: ['$dueDate', null] } } },
    { $sort: { completed: 1, hasNoDueDate: 1, dueDate: 1, _id: 1 } },
    { $skip: skip },
    { $limit: limit },
    { $unset: 'hasNoDueDate' },
  ]);

const getTasks = async ({
  search,
  completed,
  priority,
  sortBy,
  order,
  page,
  limit,
}) => {
  const filter = {};

  if (search) {
    filter.title = { $regex: escapeRegex(search), $options: 'i' };
  }

  if (completed !== undefined) {
    filter.completed = completed;
  }

  if (priority) {
    filter.priority = priority;
  }

  // _id breaks ties, so tasks with equal dates keep the same order on every page
  const direction = order === 'asc' ? 1 : -1;
  const sort = { [sortBy]: direction, _id: direction };
  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    sortBy === 'urgency'
      ? findByUrgency(filter, skip, limit)
      : Task.find(filter).sort(sort).skip(skip).limit(limit),
    Task.countDocuments(filter),
  ]);

  return {
    tasks,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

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
