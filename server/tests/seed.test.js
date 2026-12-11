const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');
const { seedData } = require('../src/utils/seed');
const incidentService = require('../src/services/incident.service');
const serviceService = require('../src/services/service.service');

describe('Seed Script', () => {
  it('seeds realistic users, teams, services, dependencies, and incidents idempotently', async () => {
    const firstRun = await seedData();
    expect(firstRun.skipped).toBe(false);
    expect(await User.countDocuments()).toBe(4);
    expect(await Team.countDocuments()).toBe(3);
    expect(await Service.countDocuments()).toBe(6);
    expect(await Incident.countDocuments()).toBe(4);

    // Re-running without reset skips cleanly without duplicating
    const secondRun = await seedData();
    expect(secondRun.skipped).toBe(true);
    expect(await User.countDocuments()).toBe(4);

    // Next incident created after seeding gets INC-0005
    const postgres = await Service.findOne({ slug: 'primary-postgresql' });
    const admin = await User.findOne({ role: 'admin' });
    const nextInc = await incidentService.createIncident({
      title: 'Post-seed verification incident',
      severity: 'SEV4',
      serviceId: postgres._id.toString(),
      createdById: admin._id.toString()
    });
    expect(nextInc.incidentNumber).toBe('INC-0005');

    // Blast radius on Primary PostgreSQL includes direct & indirect dependents
    const blast = await serviceService.getBlastRadius(postgres._id.toString());
    const names = blast.map((b) => b.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'Identity & Auth API',
        'Payments Ledger',
        'Checkout API',
        'Web Storefront',
        'Demo Target Service'
      ])
    );
  });
});
