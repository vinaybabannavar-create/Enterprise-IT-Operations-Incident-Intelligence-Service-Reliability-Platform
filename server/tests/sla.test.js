const { SLA_TARGETS_MINUTES, calculateSlaDeadlines } = require('../src/utils/sla');

describe('SLA deadline calculation', () => {
  const baseDate = new Date('2026-01-15T10:00:00.000Z');

  it.each([
    ['SEV1', 15, 240],
    ['SEV2', 30, 480],
    ['SEV3', 120, 1440],
    ['SEV4', 480, 4320]
  ])(
    'calculates exact acknowledge (%i min) and resolve (%i min) deadlines for %s at scale 1',
    (severity, ackMins, resolveMins) => {
      expect(SLA_TARGETS_MINUTES[severity]).toEqual({
        ackMinutes: ackMins,
        resolveMinutes: resolveMins
      });

      const { ackDeadlineAt, resolveDeadlineAt } = calculateSlaDeadlines(severity, baseDate, 1);

      expect(ackDeadlineAt.getTime() - baseDate.getTime()).toBe(ackMins * 60 * 1000);
      expect(resolveDeadlineAt.getTime() - baseDate.getTime()).toBe(resolveMins * 60 * 1000);
    }
  );

  it('scales deadlines proportionally with SLA_TIME_SCALE', () => {
    const half = calculateSlaDeadlines('SEV1', baseDate, 0.5);
    expect(half.ackDeadlineAt.getTime() - baseDate.getTime()).toBe(7.5 * 60 * 1000);
    expect(half.resolveDeadlineAt.getTime() - baseDate.getTime()).toBe(120 * 60 * 1000);

    const tenth = calculateSlaDeadlines('SEV2', baseDate, 0.1);
    expect(tenth.ackDeadlineAt.getTime() - baseDate.getTime()).toBe(3 * 60 * 1000);
    expect(tenth.resolveDeadlineAt.getTime() - baseDate.getTime()).toBe(48 * 60 * 1000);
  });

  it('throws on unsupported severity or invalid timeScale', () => {
    expect(() => calculateSlaDeadlines('SEV9', baseDate, 1)).toThrow(/Unsupported severity/);
    expect(() => calculateSlaDeadlines('', baseDate, 1)).toThrow(/Unsupported severity/);
    expect(() => calculateSlaDeadlines('SEV1', baseDate, 0)).toThrow(/Invalid SLA timeScale/);
    expect(() => calculateSlaDeadlines('SEV1', baseDate, -0.5)).toThrow(/Invalid SLA timeScale/);
    expect(() => calculateSlaDeadlines('SEV1', baseDate, Number.NaN)).toThrow(
      /Invalid SLA timeScale/
    );
  });
});
