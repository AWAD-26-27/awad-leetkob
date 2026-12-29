import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import { setupOps } from '../src/backend/features/ops/ops-model.js';
import { evaluateSubmission } from '../src/checker/index.js';
import { createWorker } from '../src/worker.js';
import { workerDatabase } from './fixtures/worker-db.js';

test('PA6 demo with Docker and two simulated semantic calls', async (t) => {
  const { db, enqueue, verdicts } = workerDatabase(t);
  setupOps(db);
  const cases = [
    ['#include <algorithm>\nint main() { return std::min(0, 1); }', 'violation', 'violation', 2],
    ['int f(int n) { return n ? f(n - 1) : 0; }\nint main() { return f(3); }', 'pass', 'pass', 1],
    ['int main() { return 0; }', 'pass', 'unsure', null],
  ];
  for (const [code, hard, semantic, line] of cases) {
    const id = enqueue(code);
    db.prepare('INSERT INTO job_traces VALUES (?, ?, ?, ?)').run(
      id,
      randomUUID(),
      randomUUID(),
      Date.now(),
    );
    const modelClient = {
      model: 'fixture',
      generate({ prompt }) {
        const data = JSON.parse(prompt.split('\n').at(-1));
        assert.equal(data.constraint.id, 'C2');
        return { output: JSON.stringify({ verdict: semantic, evidence: [data.code[line - 1]] }) };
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
    assert.equal(
      db.prepare('SELECT judge_verdict FROM submissions WHERE id=?').get(id).judge_verdict,
      'Accepted',
    );
    const [c1, c2] = verdicts(id);
    assert.equal(c1.source, 'hard_rule');
    assert.equal(c1.verdict, hard);
    assert.deepEqual(
      c1.evidence.map((e) => e.line),
      hard === 'pass' ? [] : [2],
    );
    assert.equal(c2.source, line ? 'model' : 'guardrail_fallback');
    assert.equal(c2.verdict, semantic);
    assert.deepEqual(
      c2.evidence.map((e) => e.line),
      line ? [line] : [],
    );
    const calls = db
      .prepare('SELECT constraint_id FROM llm_call_logs WHERE submission_id=?')
      .all(id);
    assert.deepEqual(
      calls.map((c) => c.constraint_id),
      line ? [2] : [],
    );
    if (!line) {
      const row = db
        .prepare(
          'SELECT fallback_reason, review_status FROM constraint_verdicts WHERE submission_id=? AND constraint_id=2',
        )
        .get(id);
      assert.equal(row.fallback_reason, 'lab_call_cap');
      assert.equal(row.review_status, 'pending');
    }
  }
});
