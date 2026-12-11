const { MongoMemoryReplSet } = require('mongodb-memory-server');

async function startInMemoryDemo() {
  console.log('Starting ephemeral in-memory MongoDB Replica Set for local preview...');
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1 }
  });

  // Set MONGODB_URI and ALLOW_PRIVATE_TARGETS before loading env.js
  process.env.MONGODB_URI = replSet.getUri();
  process.env.ALLOW_PRIVATE_TARGETS = 'true';
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.startsWith('replace-with-')) {
    process.env.JWT_SECRET = 'local-in-memory-preview-secret-key-32-chars';
  }

  const { env } = require('../config/env');
  const { connectDB, disconnectDB } = require('../config/db');
  const createApp = require('../app');
  const { seedData } = require('./seed');
  const monitorJob = require('../jobs/monitor.job');
  const slaJob = require('../jobs/sla.job');

  await connectDB(env.MONGODB_URI);
  await seedData({ reset: true });

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`\nOpsPilot local preview running at http://localhost:${env.PORT}`);
    console.log(`Admin:    ${env.SEED_ADMIN_EMAIL} / ${env.SEED_ADMIN_PASSWORD}`);
    console.log('Engineer: priya@opspilot.local / Engineer123!');
    console.log('Viewer:   viewer@opspilot.local / Viewer123!\n');
  });

  monitorJob.startMonitorJob();
  slaJob.startSlaJob();

  const shutdown = async () => {
    monitorJob.stopMonitorJob();
    slaJob.stopSlaJob();
    server.close(async () => {
      await disconnectDB();
      await replSet.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startInMemoryDemo().catch((err) => {
  console.error('Failed to start in-memory preview:', err);
  process.exit(1);
});
