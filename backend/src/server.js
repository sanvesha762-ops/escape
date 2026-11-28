require('./config/env');
const http = require('http');
const app = require('./app');
const config = require('./config/env');
const { connectDB } = require('./config/db');
const { initSocketServer } = require('./services/socketService');
const { validateProductionConfig } = require('./config/validate');

async function start() {
  validateProductionConfig(config);
  await connectDB();
  const server = http.createServer(app);
  initSocketServer(server);
  server.listen(config.port, () => {
    console.log(`ESCAPE API listening on http://localhost:${config.port}`);
    console.log(`Health check: http://localhost:${config.port}/api/health`);
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});
