const express = require('express');
const taskRoutes = require('./routes/task.routes');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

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

// These must stay last: they handle whatever the routes above did not
app.use(notFound);
app.use(errorHandler);

module.exports = app;
