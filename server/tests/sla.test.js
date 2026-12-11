/**
 * TODO(code0): Unit tests for SLA deadline calculation (`server/src/utils/sla.js`).
 * Contract to test:
 * - SEV1: 15m acknowledge / 240m resolve
 * - SEV2: 30m acknowledge / 480m resolve
 * - SEV3: 120m acknowledge / 1440m resolve
 * - SEV4: 480m acknowledge / 4320m resolve
 * - `timeScale` scales deadlines accurately (e.g. 0.5 halves, 0.1 shrinks to 10%)
 * - Throws an error on unsupported severity or invalid (<= 0 / NaN) timeScale
 */
describe('SLA deadline calculation (reserved for Code0)', () => {
  test.todo('calculates SEV1-SEV4 acknowledge and resolve deadlines');
  test.todo('scales deadlines proportionally with SLA_TIME_SCALE');
  test.todo('rejects unknown severity or non-positive timeScale');
});
