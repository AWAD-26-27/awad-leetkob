import assert from 'node:assert/strict';
import test from 'node:test';
import { retryUnavailable } from '../../scripts/pa4-retry.mjs';

function dataset(statuses) {
  const calls = statuses.map((providerHttpStatus, index) => ({
    solution: 'binary-search/s0' + (index + 1),
    constraint: 'C2',
    providerHttpStatus,
  }));
  const rows = calls.map(({ solution, constraint }) => ({
    solution,
    constraint,
    verdict: 'unsure',
    evidence: [],
  }));
  return { dataset: 'eval/dev', calls, rows };
}

const unavailable = { providerHttpStatus: 503 };
const success = { providerHttpStatus: 200, output: '{"verdict":"pass","evidence":[]}' };

test('live eval retries only 503s, stops on success and keeps one prediction per pair', async () => {
  const data = dataset([503, 503, 429, 200, undefined]);
  const replies = [success, unavailable, unavailable];
  const delays = [];
  await retryUnavailable([data], {
    configuredBudget: 90,
    perLabBudget: 28,
    intervalMs: 6000,
    modelClient: { generate: () => replies.shift() },
    wait: async (ms) => delays.push(ms),
  });
  assert.deepEqual(delays, [6000, 6000, 12000]);
  assert.deepEqual(
    data.rows.map((row) => row.verdict),
    ['pass', 'unsure', 'unsure', 'unsure', 'unsure'],
  );
  assert.deepEqual(
    data.calls.slice(5).map((call) => call.solution),
    ['binary-search/s01', 'binary-search/s02', 'binary-search/s02'],
  );
});

test('initial attempts and retries consume both live evaluation budgets', async () => {
  const full = dataset([503, 503]);
  const next = dataset([503]);
  const last = dataset([503]);
  await retryUnavailable([full, next, last], {
    configuredBudget: 5,
    perLabBudget: 2,
    intervalMs: 1,
    modelClient: { generate: () => unavailable },
    wait: async () => {},
  });
  assert.deepEqual([full.calls.length, next.calls.length, last.calls.length], [2, 2, 1]);
});
