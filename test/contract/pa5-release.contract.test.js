import assert from 'node:assert/strict';
import { test } from 'node:test';
import { startApp } from '../helpers.js';

test('version reports the configured SHA and fails clearly with missing release metadata', async () => {
  const commit = 'a'.repeat(40);
  const configured = await startApp(undefined, { commit });
  const unconfigured = await startApp(undefined, { commit: '' });
  try {
    const result = await configured.as(null).get('/api/version');
    assert.equal(result.status, 200);
    assert.deepEqual(result.body, { commit });
    const missing = await unconfigured.as(null).get('/api/version');
    assert.equal(missing.status, 503);
    assert.deepEqual(missing.body, { commit: null });
  } finally {
    await Promise.all([configured.close(), unconfigured.close()]);
  }
});

test('load metrics are restricted to selected submissions in the staff member’s lab', async () => {
  const app = await startApp();
  try {
    const log = app.db.prepare(`
      INSERT INTO llm_call_logs (submission_id, constraint_id, attempt, status, cost_usd)
      VALUES (?, ?, ?, ?, ?)
    `);
    log.run(1, 1, 1, 'ok', 0);
    log.run(1, 1, 2, 'timeout', 0);
    log.run(2, 1, 1, 'error', null);
    log.run(3, 2, 1, 'ok', 123);
    const url = '/api/labs/1/load-metrics?submissionIds=1,3';
    assert.equal((await app.as(null).get(url)).status, 401);
    assert.equal((await app.as('student_1').get(url)).status, 403);
    assert.equal((await app.as('ta_b').get(url)).status, 404);
    const total = await app.as('ta_a').get(url);
    assert.equal(total.status, 200);
    assert.deepEqual(total.body, {
      modelSubmissions: 1,
      modelCalls: 2,
      modelErrors: 0,
      modelTimeouts: 1,
      modelCostUsd: 0,
    });
    const unknown = await app.as('ta_a').get('/api/labs/1/load-metrics?submissionIds=2');
    assert.equal(unknown.body.modelCostUsd, null);
    assert.equal(
      (await app.as('ta_a').get('/api/labs/1/load-metrics?submissionIds=foo')).status,
      400,
    );
  } finally {
    await app.close();
  }
});
