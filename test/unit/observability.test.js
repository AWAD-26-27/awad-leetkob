import test from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeMeta } from '../../src/observability/logger.js';
import { startSpan } from '../../src/observability/tracer.js';
import {
  getMetricsSnapshot,
  recordHttpRequest,
  recordJudgeDuration,
  recordModelCall,
} from '../../src/observability/metrics.js';

test('observability: sanitizeMeta redacts API_KEY and sensitive fields', () => {
  process.env.API_KEY = 'sk-super-secret-key-123';
  const cleaned = sanitizeMeta({
    id: 42,
    authorization: 'Bearer abc',
    prompt: 'check code with sk-super-secret-key-123',
  });
  assert.equal(cleaned.id, 42);
  assert.equal(cleaned.authorization, '[REDACTED]');
  assert.equal(cleaned.prompt.includes('sk-super-secret-key-123'), false);
  assert.equal(cleaned.prompt.includes('[REDACTED]'), true);
  delete process.env.API_KEY;
});

test('observability: startSpan propagates traceId and returns durationMs', () => {
  const span = startSpan('judge.sandbox', { traceId: 'trace-123', submissionId: 7 });
  assert.equal(span.traceId, 'trace-123');
  const duration = span.end({ status: 'ok' });
  assert.equal(typeof duration, 'number');
  assert.ok(duration >= 0);
});

test('observability: getMetricsSnapshot returns Criterion 3 fields', () => {
  recordHttpRequest(200);
  recordHttpRequest(500);
  recordJudgeDuration(120);
  recordModelCall({ latencyMs: 300, unsure: true, costUsd: 0.002 });

  const snap = getMetricsSnapshot(null);
  assert.ok(snap.httpRequestsTotal >= 2);
  assert.ok(snap.httpErrorsTotal >= 1);
  assert.equal(typeof snap.queueDepth, 'number');
  assert.equal(typeof snap.oldestJobAgeSec, 'number');
  assert.ok(snap.avgJudgeTimeMs >= 0);
  assert.ok(snap.modelCallsTotal >= 1);
  assert.ok(snap.unsureShare > 0);
  assert.ok(snap.modelSpendUsd >= 0.002);
});
