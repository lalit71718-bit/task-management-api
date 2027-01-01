const path = require('path');

// Load .env before requiring any file that reads process.env
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, (error) => {
  if (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }

  console.log(`Server running in ${process.env.NODE_ENV} mode on http://localhost:${PORT}`);
});
