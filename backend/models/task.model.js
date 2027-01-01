const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title cannot be longer than 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot be longer than 1000 characters'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: 'Priority must be low, medium or high',
      },
      default: 'medium',
    },
    dueDate: {
      type: Date,
    },
  },
  {
    timestamps: true, // adds and maintains createdAt and updatedAt
    versionKey: false, // leaves out the internal __v field
  }
);

// Each index supports a query that the task list runs.
// _id is included because the list uses it to break ties when sorting.
taskSchema.index({ createdAt: -1, _id: -1 }); // newest tasks first
taskSchema.index({ completed: 1, createdAt: -1, _id: -1 }); // filter by status, newest first
taskSchema.index({ dueDate: 1, _id: 1 }); // sort by due date

module.exports = mongoose.model('Task', taskSchema);
