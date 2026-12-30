import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { createApp } from '../src/backend/app.js';
import { open } from '../src/backend/db.js';
import { snapshot } from '../src/backend/features/ops/ops-model.js';
import { evaluateSubmission } from '../src/checker/index.js';
import { createWorker } from '../src/worker.js';

const DEMO_CASES = [
  {
    name: 'F5 hard rule + semantic violation',
    token: 'tok-student-1',
    code: '#include <algorithm>\nint main() { return std::min(0, 1); }',
    c1: { verdict: 'violation', lines: [2] },
    c2: { verdict: 'violation', source: 'model', lines: [2], requestId: 'sim-req-1' },
  },
  {
    name: 'F6 semantic violation with exact evidence line',
    token: 'tok-student-2',
    code: 'int main() {\n  int s = 0;\n  for (int i = 0; i < 3; ++i) s += i;\n  return s - 3;\n}',
    c1: { verdict: 'pass', lines: [] },
    c2: { verdict: 'violation', source: 'model', lines: [3], requestId: 'sim-req-2' },
  },
  {
    name: 'F7 lab call cap fallback to pending TA review',
    token: 'tok-student-1',
    code: 'int f(int n) { return n ? f(n - 1) : 0; }\nint main() { return f(3); }',
    c1: { verdict: 'pass', lines: [] },
    c2: {
      verdict: 'unsure',
      source: 'guardrail_fallback',
      reason: 'lab_call_cap',
      lines: [],
      requestId: null,
    },
  },
];

test('PA6 demo replays F5-F7 through HTTP, Docker worker, TA queue and /ops traces', async (t) => {
  const db = open();
  const opsPassword = randomUUID();
  const server = createApp(db, { opsPassword });
  server.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  const base = `http://127.0.0.1:${server.address().port}`;
  const taHeaders = {
    authorization: 'Bearer tok-ta-a',
    'content-type': 'application/json',
  };
  const opsHeaders = {
    authorization: `Basic ${Buffer.from(`grader:${opsPassword}`).toString('base64')}`,
  };

  const labRes = await fetch(`${base}/api/labs`, {
    method: 'POST',
    headers: taHeaders,
    body: JSON.stringify({
      title: 'PA6 shared checker demo',
      statement: 'Write a C++ program that returns zero and produces no output.',
      testCases: [{ input: '', expectedOutput: '' }],
      constraints: [
        { code: 'C1', text: 'Do not call `std::min`.', deduction: 2 },
        { code: 'C2', text: 'Use recursion.', deduction: 2 },
      ],
    }),
  });
  assert.equal(labRes.status, 201);
  const { id: labId } = await labRes.json();

  const ids = [];
  for (const demo of DEMO_CASES) {
    const submitRes = await fetch(`${base}/api/labs/${labId}/submissions`, {
      method: 'POST',
      headers: { authorization: `Bearer ${demo.token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ code: demo.code }),
    });
    assert.equal(submitRes.status, 202, demo.name);
    const { id } = await submitRes.json();
    ids.push(id);

    const modelClient = {
      model: 'fixture',
      generate({ prompt }) {
        const data = JSON.parse(prompt.split('\n').at(-1));
        assert.equal(data.constraint.id, 'C2');
        const line = demo.c2.lines[0];
        return {
          output: JSON.stringify({
            verdict: demo.c2.verdict,
            evidence: line ? [data.code[line - 1]] : [],
          }),
          providerRequestId: demo.c2.requestId,
          model: 'fixture',
          promptTokens: 64,
          completionTokens: 16,
          costUsd: 0,
          providerHttpStatus: 200,
        };
      },
    };

    const worker = createWorker({
      db,
      maxModelCalls: 2,
      modelOff: false,
      check: (input) =>
        evaluateSubmission({ ...input, options: { ...input.options, modelClient } }),
    });
    await worker.runOnce();

    const sub = db.prepare('SELECT status, judge_verdict FROM submissions WHERE id = ?').get(id);
    assert.deepEqual({ ...sub }, { status: 'judged', judge_verdict: 'Accepted' });

    const calls = db
      .prepare(
        `SELECT c.code, l.provider_request_id, l.status, l.cost_usd
         FROM llm_call_logs l
         JOIN constraints c ON c.id = l.constraint_id
         WHERE l.submission_id = ?`,
      )
      .all(id);
    if (demo.c2.requestId) {
      assert.equal(calls.length, 1);
      assert.equal(calls[0].code, 'C2');
      assert.equal(calls[0].provider_request_id, demo.c2.requestId);
      assert.equal(calls[0].status, 'ok');
      assert.equal(calls[0].cost_usd, 0);
    } else {
      assert.equal(calls.length, 0);
    }

    const { events } = snapshot(db, id);
    const expectedStages = demo.c2.requestId
      ? ['http', 'queue', 'sandbox', 'hard-rules', 'model', 'save-verdict', 'worker']
      : ['http', 'queue', 'sandbox', 'hard-rules', 'save-verdict', 'worker'];
    assert.deepEqual(
      events.map((e) => e.name),
      expectedStages,
    );
    for (const event of events) {
      assert.equal(event.traceId, events[0].traceId);
      if (event.name !== 'http') assert.ok(events.some((e) => e.spanId === event.parentSpanId));
    }

    const opsRes = await fetch(`${base}/ops?submissionId=${id}`, { headers: opsHeaders });
    assert.equal(opsRes.status, 200);
    assert.ok((await opsRes.text()).includes(events[0].traceId));
  }

  const queueRes = await fetch(`${base}/api/labs/${labId}/queue`, { headers: taHeaders });
  assert.equal(queueRes.status, 200);
  const { items } = await queueRes.json();
  const findItem = (submissionId, code) =>
    items.find((row) => row.submissionId === submissionId && row.constraintCode === code);

  const f5Hard = findItem(ids[0], 'C1');
  assert.equal(f5Hard.source, 'hard_rule');
  assert.equal(f5Hard.verdict, 'violation');
  assert.deepEqual(
    f5Hard.evidence.map((e) => e.line),
    [2],
  );

  const f6Semantic = findItem(ids[1], 'C2');
  assert.equal(f6Semantic.source, 'model');
  assert.equal(f6Semantic.verdict, 'violation');
  assert.equal(f6Semantic.reviewStatus, 'pending');
  assert.deepEqual(f6Semantic.evidence, [
    { line: 3, text: '  for (int i = 0; i < 3; ++i) s += i;' },
  ]);

  const f7Fallback = findItem(ids[2], 'C2');
  assert.equal(f7Fallback.source, 'guardrail_fallback');
  assert.equal(f7Fallback.verdict, 'unsure');
  assert.equal(f7Fallback.reason, 'lab_call_cap');
  assert.equal(f7Fallback.reviewStatus, 'pending');
  assert.deepEqual(f7Fallback.evidence, []);
});
