require('dotenv').config();
const config = require('./config/env');
const { connectDB } = require('./config/db');
const app = require('./app');

async function start() {
  if (!config.jwtSecret) {
    console.error('JWT_SECRET is not set. Copy server/.env.example to server/.env and set a strong secret.');
    process.exit(1);
  }
  await connectDB();
  app.listen(config.port, () => {
    console.log(`API Sentinel server listening on port ${config.port} (${config.nodeEnv})`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
