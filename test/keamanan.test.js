// Test regresi keamanan (pertemuan 14): mengunci perbaikan temuan pertemuan 12
// agar tidak muncul lagi tanpa ketahuan. Dipetakan ke OWASP Top 10:2025.
const { createApp } = require('../src/app');
const { createRepo } = require('../src/repo');
const { createKrsService } = require('../src/krsService');

describe('regresi keamanan', () => {
  let server, base;
  beforeAll((done) => {
    // tanpa fungsi resetData, seperti server dengan NODE_ENV=production
    server = createApp(createKrsService(createRepo())).listen(0, () => {
      base = `http://localhost:${server.address().port}`;
      done();
    });
  });
  afterAll((done) => {
    server.closeAllConnections();
    server.close(done);
  });

  test('A02: halaman /app mengirim header keamanan', async () => {
    const h = (await fetch(`${base}/app`)).headers;
    expect(h.get('x-content-type-options')).toBe('nosniff');
    expect(h.get('x-frame-options')).toBe('DENY');
    expect(h.get('content-security-policy')).toContain("frame-ancestors 'none'");
    expect(h.get('x-powered-by')).toBeNull();
  });

  test('A02/A10: /reset tertutup, body raksasa 413, JSON rusak 400 tanpa stack trace', async () => {
    expect((await fetch(`${base}/reset`, { method: 'POST' })).status).toBe(404);

    const besar = JSON.stringify({ nim: 'X'.repeat(2 * 1024 * 1024), kodeMk: 'TI701' });
    expect((await fetch(`${base}/krs`, { method: 'POST', body: besar })).status).toBe(413);

    const rusak = await fetch(`${base}/krs`, { method: 'POST', body: '{"nim": ' });
    expect(rusak.status).toBe(400);
    expect(await rusak.text()).not.toMatch(/at .*\.js/);
  });
});
