const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');
const IncidentEvent = require('../src/models/IncidentEvent');
const incidentService = require('../src/services/incident.service');
const slaService = require('../src/services/sla.service');

describe('SLA Breach Detection & Escalation', () => {
  it('flags ack and resolve breaches only once and escalates to the team lead in-app', async () => {
    const passwordHash = await bcrypt.hash('Password123!', 10);
    const teamLead = await User.create({
      name: 'Team Lead',
      email: 'lead@sla.test',
      passwordHash,
      role: 'engineer'
    });
    const team = await Team.create({
      name: 'Infra SRE',
      leadUserId: teamLead._id
    });
    const service = await Service.create({
      name: 'Edge Router',
      slug: 'edge-router',
      ownerTeamId: team._id,
      healthUrl: 'https://93.184.216.34/edge'
    });

    const inc = await incidentService.createIncident({
      title: 'Packet loss on edge router',
      severity: 'SEV1',
      serviceId: service._id.toString(),
      createdById: teamLead._id.toString()
    });

    // Simulate time passing beyond ack deadline (but before resolve deadline)
    const afterAckDeadline = new Date(new Date(inc.ackDeadlineAt).getTime() + 60 * 1000);

    const run1 = await slaService.checkSlaBreaches(afterAckDeadline);
    expect(run1).toEqual({ ackBreachesFlagged: 1, resolveBreachesFlagged: 0 });

    // Running again must NOT flag ack breach a second time
    const run2 = await slaService.checkSlaBreaches(new Date(afterAckDeadline.getTime() + 30 * 1000));
    expect(run2).toEqual({ ackBreachesFlagged: 0, resolveBreachesFlagged: 0 });

    let updated = await Incident.findById(inc.id);
    expect(updated.ackBreached).toBe(true);
    expect(updated.resolveBreached).toBe(false);
    expect(updated.escalatedToUserId.toString()).toBe(teamLead._id.toString());

    // Simulate time passing beyond resolve deadline
    const afterResolveDeadline = new Date(new Date(inc.resolveDeadlineAt).getTime() + 60 * 1000);
    const run3 = await slaService.checkSlaBreaches(afterResolveDeadline);
    expect(run3).toEqual({ ackBreachesFlagged: 0, resolveBreachesFlagged: 1 });

    // Running again must NOT flag resolve breach a second time
    const run4 = await slaService.checkSlaBreaches(
      new Date(afterResolveDeadline.getTime() + 30 * 1000)
    );
    expect(run4).toEqual({ ackBreachesFlagged: 0, resolveBreachesFlagged: 0 });

    updated = await Incident.findById(inc.id);
    expect(updated.resolveBreached).toBe(true);

    const breachEvents = await IncidentEvent.find({
      incidentId: inc.id,
      type: 'sla_breach'
    }).sort({ createdAt: 1 });
    expect(breachEvents).toHaveLength(2);
    expect(breachEvents.map((e) => e.metadata.breachType)).toEqual(['ack', 'resolve']);
  });
});
