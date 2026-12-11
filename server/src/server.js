const { env } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const createApp = require('./app');
const monitorJob = require('./jobs/monitor.job');
const slaJob = require('./jobs/sla.job');

async function startServer() {
  await connectDB(env.MONGODB_URI);
  console.log('Connected to MongoDB');

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`OpsPilot server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  monitorJob.startMonitorJob();
  slaJob.startSlaJob();

  const shutdown = async (signal) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    monitorJob.stopMonitorJob();
    slaJob.stopSlaJob();
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
