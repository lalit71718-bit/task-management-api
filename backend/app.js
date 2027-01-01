const express = require('express');
const taskRoutes = require('./routes/task.routes');

const app = express();

// Parse JSON request bodies and put the result on req.body
app.use(express.json());

// Health check: confirms that the server is up and responding
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
  });
});

app.use('/api/tasks', taskRoutes);

module.exports = app;
