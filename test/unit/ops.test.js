import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { createOps } from '../../src/backend/features/ops/router.js';
import { workerTrace } from '../../src/backend/features/ops/telemetry.js';
import { open, createSubmissionTransaction } from '../../src/backend/db.js';
import { createApp } from '../../src/backend/app.js';
import { createWorker } from '../../src/worker.js';
import { evaluateSubmission } from '../../src/checker/index.js';
import { setupOps, snapshot, sample } from '../../src/backend/features/ops/ops-model.js';

test('grader follows one sanitized submission from HTTP to a committed verdict', async (t) => {
  const db = open();
  const opsPassword = randomUUID();
  const app = createApp(db);
  const server = createServer((req, res) => {
    if (!ops(req, res, new URL(req.url, 'http://localhost'))) app.emit('request', req, res);
  });
  const ops = createOps(db, server, opsPassword);
  server.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port;
  const headers = {
    authorization: 'Basic ' + Buffer.from('grader:' + opsPassword).toString('base64'),
  };
  assert.equal((await fetch(base + '/ops')).status, 401);
  assert.equal((await fetch(base + '/ops', { headers, method: 'POST' })).status, 405);
  assert.equal((await fetch(base + '/api/submissions/1', { headers })).status, 401);
  const response = await fetch(base + '/api/labs/1/submissions', {
    method: 'POST',
    headers: {
      authorization: 'Bearer tok-student-1',
      'content-type': 'application/json',
      'x-request-id': 'private-id',
    },
    body: JSON.stringify({ code: 'int main() {} // private-code' }),
  });
  assert.equal(response.status, 202);
  const { id } = await response.json();
  let trace;
  let saveDone;
  const worker = createWorker({
    db,
    modelOff: false,
    maxModelCalls: 1,
    judge: async () => {
      trace = workerTrace(db, { submissionId: id, attempts: 1 });
      const sandboxDone = trace.span('sandbox');
      const judgment = { verdict: 'Accepted' };
      sandboxDone();
      return judgment;
    },
    check: async (input) => {
      const evaluation = await evaluateSubmission({
        ...input,
        options: {
          ...input.options,
          span: trace.span,
          capturePrompt: true,
          modelClient: {
            model: 'fixture',
            generate: () => ({
              output: '{"verdict":"pass","evidence":[]}',
              promptTokens: 12,
              completionTokens: 5,
              costUsd: 0,
            }),
          },
        },
      });
      saveDone = trace.span('save-verdict');
      return evaluation;
    },
  });
  await worker.runOnce();
  assert.equal(db.prepare('SELECT status FROM jobs WHERE submission_id=?').get(id).status, 'done');
  saveDone();
  trace.finish('ok');
  const { events, http, labs } = snapshot(db, id);
  assert.equal(http.errors, 1);
  assert.equal(labs[0].calls, 1);
  assert.equal(labs[0].reserved, 1);
  assert.equal(labs[0].usd, 0);
  assert.deepEqual(
    events.map((e) => e.name),
    ['http', 'queue', 'sandbox', 'hard-rules', 'model', 'save-verdict', 'worker'],
  );
  assert.equal(events[4].promptTokens, 12);
  assert.equal(events[4].status, 'ok');
  for (const event of events) {
    assert.equal(event.traceId, events[0].traceId);
    assert.ok(event.durationMs >= 0);
    if (event.name !== 'http') assert.ok(events.some((e) => e.spanId === event.parentSpanId));
  }
  const page = await fetch(base + '/ops?submissionId=' + id, { headers });
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.ok(html.includes(events[0].traceId));
  assert.doesNotMatch(
    html,
    /private-|tok-student|Implement merge sort|providerRequestId|studentId/,
  );
});

test('SLO excludes immature jobs, counts late, pending and system failures, and deduplicates minutes', (t) => {
  const db = open();
  t.after(() => db.close());
  setupOps(db);
  const now = Date.now();
  const iso = (offset) => new Date(now + offset).toISOString();
  function job(age, duration, verdict = 'Accepted') {
    const id = createSubmissionTransaction(db, { labId: 1, studentId: 6, code: 'synthetic' });
    db.prepare('UPDATE submissions SET created_at=?, judged_at=?, judge_verdict=? WHERE id=?').run(
      iso(-age),
      duration === null ? null : iso(duration - age),
      verdict,
      id,
    );
  }
  job(60000, 60000);
  job(61000, 60001);
  job(61000, 10, 'SystemError');
  job(61000, null, null);
  job(59999, 20);
  job(900000, null, null);
  sample(db, now);
  sample(db, now);
  const latest = () => snapshot(db, null, now).history[0];
  assert.equal(latest().total, 4);
  assert.equal(latest().good, 1);
  assert.equal(latest().state, 'pending');
  sample(db, now + 60000);
  assert.equal(latest().state, 'firing');
  sample(db, now + 960000);
  assert.equal(latest().state, 'no-data');
  assert.equal(latest().firing, 1);
  job(-960000, 10);
  sample(db, now + 1020000);
  assert.equal(latest().state, 'recovered');
});
