// Entry point used only by Vercel. Locally, backend/server.js is used instead.
const app = require('../backend/app');
const connectDB = require('../backend/config/db');

// Kept outside the handler, so later requests reuse the same connection
let connection = null;

module.exports = async (req, res) => {
  try {
    connection = connection || connectDB();
    await connection;
  } catch (error) {
    // Forget the failed attempt, so the next request tries again
    connection = null;
    console.error(`Database connection failed: ${error.message}`);

    return res.status(503).json({
      success: false,
      message: 'Service temporarily unavailable',
    });
  }

  return app(req, res);
};
