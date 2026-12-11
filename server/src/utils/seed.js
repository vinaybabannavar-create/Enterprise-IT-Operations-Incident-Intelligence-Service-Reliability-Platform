const bcrypt = require('bcryptjs');
const { env } = require('../config/env');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const Team = require('../models/Team');
const Service = require('../models/Service');
const HealthCheck = require('../models/HealthCheck');
const Incident = require('../models/Incident');
const IncidentEvent = require('../models/IncidentEvent');
const Counter = require('../models/Counter');
const { calculateSlaDeadlines } = require('./sla');

/**
 * Seeds realistic OpsPilot users, teams, services, dependency graph, health checks,
 * and incident history. Safe to re-run: if the admin user already exists and
 * `reset` is false, it skips seeding cleanly.
 *
 * @param {{ reset?: boolean }} [options]
 * @returns {Promise<{ skipped: boolean, counts?: object }>}
 */
async function seedData(options = {}) {
  const { reset = false } = options;

  if (reset) {
    await Promise.all([
      // Use collection.deleteMany to bypass IncidentEvent's application-level hook during explicit CLI --reset
      IncidentEvent.collection.deleteMany({}),
      Incident.deleteMany({}),
      Counter.deleteMany({}),
      HealthCheck.deleteMany({}),
      Service.deleteMany({}),
      Team.deleteMany({}),
      User.deleteMany({})
    ]);
  } else {
    const existingAdmin = await User.findOne({ email: env.SEED_ADMIN_EMAIL.toLowerCase() });
    if (existingAdmin) {
      return { skipped: true };
    }
  }

  const [adminHash, engHash, viewerHash] = await Promise.all([
    bcrypt.hash(env.SEED_ADMIN_PASSWORD, 10),
    bcrypt.hash('Engineer123!', 10),
    bcrypt.hash('Viewer123!', 10)
  ]);

  const admin = await User.create({
    name: env.SEED_ADMIN_NAME,
    email: env.SEED_ADMIN_EMAIL.toLowerCase(),
    passwordHash: adminHash,
    role: 'admin'
  });

  const priya = await User.create({
    name: 'Priya Nair',
    email: 'priya@opspilot.local',
    passwordHash: engHash,
    role: 'engineer'
  });

  const marcus = await User.create({
    name: 'Marcus Chen',
    email: 'marcus@opspilot.local',
    passwordHash: engHash,
    role: 'engineer'
  });

  const sam = await User.create({
    name: 'Sam Patel',
    email: 'viewer@opspilot.local',
    passwordHash: viewerHash,
    role: 'viewer'
  });

  const coreTeam = await Team.create({
    name: 'Core Infrastructure',
    description: 'Databases, identity, and shared platform runtime',
    leadUserId: priya._id
  });

  const paymentsTeam = await Team.create({
    name: 'Payments & Checkout',
    description: 'Transaction ledger and checkout APIs',
    leadUserId: marcus._id
  });

  const cxTeam = await Team.create({
    name: 'Customer Experience',
    description: 'Web storefront and customer portal',
    leadUserId: admin._id
  });

  await User.updateOne({ _id: priya._id }, { $set: { teamId: coreTeam._id } });
  await User.updateOne({ _id: marcus._id }, { $set: { teamId: paymentsTeam._id } });
  await User.updateOne({ _id: sam._id }, { $set: { teamId: cxTeam._id } });

  const postgres = await Service.create({
    name: 'Primary PostgreSQL',
    slug: 'primary-postgresql',
    description: 'Primary transactional cluster',
    ownerTeamId: coreTeam._id,
    healthUrl: 'https://status.opspilot.example.com/postgres',
    status: 'healthy',
    monitoringEnabled: false,
    lastCheckedAt: new Date(),
    lastLatencyMs: 14
  });

  const authApi = await Service.create({
    name: 'Identity & Auth API',
    slug: 'identity-auth-api',
    description: 'JWT issuance and session verification',
    ownerTeamId: coreTeam._id,
    healthUrl: 'https://status.opspilot.example.com/auth',
    status: 'healthy',
    dependsOn: [postgres._id],
    monitoringEnabled: false,
    lastCheckedAt: new Date(),
    lastLatencyMs: 28
  });

  const ledger = await Service.create({
    name: 'Payments Ledger',
    slug: 'payments-ledger',
    description: 'Double-entry settlement engine',
    ownerTeamId: paymentsTeam._id,
    healthUrl: 'https://status.opspilot.example.com/ledger',
    status: 'healthy',
    dependsOn: [postgres._id],
    monitoringEnabled: false,
    lastCheckedAt: new Date(),
    lastLatencyMs: 31
  });

  const checkout = await Service.create({
    name: 'Checkout API',
    slug: 'checkout-api',
    description: 'Order validation and payment orchestration',
    ownerTeamId: paymentsTeam._id,
    healthUrl: 'https://status.opspilot.example.com/checkout',
    status: 'degraded',
    dependsOn: [authApi._id, ledger._id],
    consecutiveFailures: 1,
    monitoringEnabled: false,
    lastCheckedAt: new Date(),
    lastLatencyMs: 412,
    lastError: 'HTTP 502'
  });

  const storefront = await Service.create({
    name: 'Web Storefront',
    slug: 'web-storefront',
    description: 'Customer-facing e-commerce frontend',
    ownerTeamId: cxTeam._id,
    healthUrl: 'https://status.opspilot.example.com/storefront',
    status: 'healthy',
    dependsOn: [checkout._id, authApi._id],
    monitoringEnabled: false,
    lastCheckedAt: new Date(),
    lastLatencyMs: 55
  });

  const demoBaseUrl = (
    process.env.RENDER_EXTERNAL_URL || `http://127.0.0.1:${env.PORT}`
  ).replace(/\/+$/, '');

  const demoTarget = await Service.create({
    name: 'Demo Target Service',
    slug: 'demo-target-service',
    description: 'Built-in OpsPilot demo endpoint controlled from Admin / Dashboard',
    ownerTeamId: coreTeam._id,
    healthUrl: `${demoBaseUrl}/api/demo/target`,
    status: 'healthy',
    dependsOn: [authApi._id],
    monitoringEnabled: true,
    lastCheckedAt: new Date(),
    lastLatencyMs: 4
  });

  await HealthCheck.insertMany([
    { serviceId: postgres._id, ok: true, statusCode: 200, latencyMs: 14 },
    { serviceId: authApi._id, ok: true, statusCode: 200, latencyMs: 28 },
    { serviceId: ledger._id, ok: true, statusCode: 200, latencyMs: 31 },
    { serviceId: checkout._id, ok: false, statusCode: 502, latencyMs: 412, error: 'HTTP 502' },
    { serviceId: storefront._id, ok: true, statusCode: 200, latencyMs: 55 },
    { serviceId: demoTarget._id, ok: true, statusCode: 200, latencyMs: 4 }
  ]);

  const now = Date.now();
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);
  const minsAfter = (date, m) => new Date(date.getTime() + m * 60 * 1000);

  // Historical closed & resolved incidents (gives realistic history + data for Code0 analytics/similar search)
  const inc1Created = hoursAgo(48);
  const inc1Sla = calculateSlaDeadlines('SEV2', inc1Created, 1);
  const inc1 = await Incident.create({
    incidentNumber: 'INC-0001',
    title: 'Payments Ledger timeout spike during settlement batch',
    description: 'Batch reconciliation queries locked hot rows in PostgreSQL.',
    severity: 'SEV2',
    status: 'closed',
    source: 'manual',
    serviceId: ledger._id,
    ownerTeamId: paymentsTeam._id,
    assigneeId: marcus._id,
    createdById: priya._id,
    version: 5,
    rootCause: 'Missing composite index on settlement_entries(merchant_id, created_at)',
    fixNotes: 'Added concurrent composite index and chunked batch job to 500 rows.',
    createdAt: inc1Created,
    acknowledgedAt: minsAfter(inc1Created, 8),
    resolvedAt: minsAfter(inc1Created, 95),
    closedAt: minsAfter(inc1Created, 110),
    ...inc1Sla
  });

  const inc2Created = hoursAgo(24);
  const inc2Sla = calculateSlaDeadlines('SEV1', inc2Created, 1);
  const inc2 = await Incident.create({
    incidentNumber: 'INC-0002',
    title: 'Primary PostgreSQL connection pool exhausted',
    description: 'Checkout and Auth pods reported PgBouncer max_client_conn errors.',
    severity: 'SEV1',
    status: 'resolved',
    source: 'monitor',
    serviceId: postgres._id,
    ownerTeamId: coreTeam._id,
    assigneeId: priya._id,
    createdById: null,
    version: 4,
    rootCause: 'Idle-in-transaction connections leaked by background retry worker.',
    fixNotes: 'Deployed statement_timeout=15s and restarted leaked worker pods.',
    createdAt: inc2Created,
    acknowledgedAt: minsAfter(inc2Created, 6),
    resolvedAt: minsAfter(inc2Created, 64),
    ...inc2Sla
  });

  const inc3Created = hoursAgo(12);
  const inc3Sla = calculateSlaDeadlines('SEV3', inc3Created, 1);
  const inc3 = await Incident.create({
    incidentNumber: 'INC-0003',
    title: 'Identity & Auth API elevated 500 errors after key rotation',
    description: 'Stale JWKS cache caused intermittent token verification failures.',
    severity: 'SEV3',
    status: 'resolved',
    source: 'manual',
    serviceId: authApi._id,
    ownerTeamId: coreTeam._id,
    assigneeId: priya._id,
    createdById: admin._id,
    version: 4,
    rootCause: 'JWKS cache TTL exceeded key rotation overlap window.',
    fixNotes: 'Reduced JWKS cache TTL to 5 minutes and flushed edge cache.',
    createdAt: inc3Created,
    acknowledgedAt: minsAfter(inc3Created, 15),
    resolvedAt: minsAfter(inc3Created, 45),
    ...inc3Sla
  });

  const inc4Created = hoursAgo(0.25);
  const inc4Sla = calculateSlaDeadlines('SEV2', inc4Created);
  const inc4 = await Incident.create({
    incidentNumber: 'INC-0004',
    title: 'Checkout API intermittent HTTP 502 from upstream gateway',
    description: 'Approximately 4% of checkout requests returning 502 Bad Gateway.',
    severity: 'SEV2',
    status: 'investigating',
    source: 'manual',
    serviceId: checkout._id,
    ownerTeamId: paymentsTeam._id,
    assigneeId: marcus._id,
    createdById: priya._id,
    version: 3,
    createdAt: inc4Created,
    acknowledgedAt: minsAfter(inc4Created, 4),
    ...inc4Sla
  });

  await Counter.findOneAndUpdate(
    { _id: 'incident' },
    { $set: { seq: 4 } },
    { upsert: true }
  );

  await IncidentEvent.insertMany([
    {
      incidentId: inc1._id,
      type: 'created',
      actorId: priya._id,
      message: 'Incident INC-0001 opened by user (SEV2)',
      createdAt: inc1Created
    },
    {
      incidentId: inc1._id,
      type: 'status_changed',
      actorId: marcus._id,
      message: 'Status changed from investigating to resolved',
      createdAt: minsAfter(inc1Created, 95)
    },
    {
      incidentId: inc2._id,
      type: 'created',
      actorId: null,
      message: 'Incident INC-0002 opened by automated health monitor (SEV1)',
      createdAt: inc2Created
    },
    {
      incidentId: inc2._id,
      type: 'monitor_recovered',
      actorId: null,
      message: 'Service passed 2 consecutive health checks and is now healthy. Awaiting human resolution.',
      createdAt: minsAfter(inc2Created, 58)
    },
    {
      incidentId: inc2._id,
      type: 'status_changed',
      actorId: priya._id,
      message: 'Status changed from investigating to resolved',
      createdAt: minsAfter(inc2Created, 64)
    },
    {
      incidentId: inc3._id,
      type: 'created',
      actorId: admin._id,
      message: 'Incident INC-0003 opened by user (SEV3)',
      createdAt: inc3Created
    },
    {
      incidentId: inc3._id,
      type: 'status_changed',
      actorId: priya._id,
      message: 'Status changed from investigating to resolved',
      createdAt: minsAfter(inc3Created, 45)
    },
    {
      incidentId: inc4._id,
      type: 'created',
      actorId: priya._id,
      message: 'Incident INC-0004 opened by user (SEV2)',
      createdAt: inc4Created
    },
    {
      incidentId: inc4._id,
      type: 'status_changed',
      actorId: marcus._id,
      message: 'Status changed from acknowledged to investigating: Checking upstream gateway logs.',
      createdAt: minsAfter(inc4Created, 7)
    }
  ]);

  return {
    skipped: false,
    counts: {
      users: 4,
      teams: 3,
      services: 6,
      incidents: 4
    }
  };
}

async function runCli() {
  const reset = process.argv.includes('--reset');
  await connectDB(env.MONGODB_URI);
  try {
    const result = await seedData({ reset });
    if (result.skipped) {
      console.log('Seed skipped: admin user already exists (pass --reset to wipe and reseed).');
    } else {
      console.log('Seed completed:', result.counts);
      console.log(`Admin login: ${env.SEED_ADMIN_EMAIL} / ${env.SEED_ADMIN_PASSWORD}`);
      console.log('Engineer login: priya@opspilot.local / Engineer123!');
      console.log('Viewer login: viewer@opspilot.local / Viewer123!');
    }
  } finally {
    await disconnectDB();
  }
}

if (require.main === module) {
  runCli().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seedData };
