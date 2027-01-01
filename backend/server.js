const path = require('path');

// Load .env before requiring any file that reads process.env
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect first, so the API never accepts requests without a database
    await connectDB();
  } catch (error) {
    console.error(`Database connection failed: ${error.message}`);
    process.exit(1);
  }

  app.listen(PORT, (error) => {
    if (error) {
      console.error(`Failed to start server: ${error.message}`);
      process.exit(1);
    }

    console.log(`Server running in ${process.env.NODE_ENV} mode on http://localhost:${PORT}`);
  });
};

startServer();
