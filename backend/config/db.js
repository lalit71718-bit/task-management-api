const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('MONGODB_URI is not set. Add it to backend/.env');
  }

  // Give up after 5 seconds if no MongoDB server can be reached
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });

  const { connection } = mongoose;
  console.log(`MongoDB connected: ${connection.host}/${connection.name}`);

  // From here on, report if the connection drops or comes back
  connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  connection.on('reconnected', () => console.log('MongoDB reconnected'));
};

module.exports = connectDB;
