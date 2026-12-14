const mongoose = require('mongoose');
const config = require('./env');

let connected = false;

async function connectDB() {
  if (connected) return mongoose.connection;
  const conn = await mongoose.connect(config.mongoUri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  });
  connected = true;
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    connected = false;
    console.log('MongoDB disconnected');
  }
}

module.exports = { connectDB, disconnectDB };
