import crypto from 'node:crypto';
import { createLogger } from './logger.js';

const traceLogger = createLogger('tracer');

export function newId(bytes = 8) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function startSpan(
  name,
  { traceId, parentSpanId = null, submissionId = null, attributes = {} } = {},
) {
  const tid = traceId || newId(16);
  const spanId = newId(8);
  const startMs = Date.now();

  return {
    traceId: tid,
    spanId,
    end(extra = {}) {
      const durationMs = Date.now() - startMs;
      traceLogger.info(`span:${name}`, {
        id: submissionId,
        traceId: tid,
        spanId,
        parentSpanId,
        durationMs,
        ...attributes,
        ...extra,
      });
      return durationMs;
    },
  };
}
