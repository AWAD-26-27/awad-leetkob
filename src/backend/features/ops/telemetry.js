import { randomUUID } from 'node:crypto';

function emit(db, fields) {
  const now = Date.now();
  const event = JSON.stringify({ time: new Date(now).toISOString(), level: 'info', ...fields });
  console.log(event);
  try {
    db.prepare('INSERT INTO ops_events VALUES (?,?,?)').run(
      now,
      fields.submissionId ?? null,
      event,
    );
  } catch {
    console.error(
      JSON.stringify({
        time: new Date(now).toISOString(),
        level: 'error',
        service: fields.service,
        name: 'telemetry-write',
      }),
    );
  }
}

export function observeRequest(db, req, res) {
  const started = Date.now();
  const traceId = randomUUID();
  const spanId = randomUUID();
  req.trace = { traceId, spanId, started };
  res.once('close', () => {
    const status = res.writableFinished ? res.statusCode : 499;
    emit(db, {
      name: 'http',
      service: 'web',
      traceId,
      spanId,
      parentSpanId: null,
      submissionId: req.trace.submissionId,
      durationMs: Date.now() - started,
      status,
      level: status >= 400 ? 'error' : 'info',
    });
  });
}

export function workerTrace(db, job) {
  const { submissionId, attempts: attempt } = job;
  let context;
  try {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE name='job_traces'").get()) return;
    context = db.prepare('SELECT * FROM job_traces WHERE submission_id=?').get(submissionId);
  } catch {
    console.error(
      JSON.stringify({
        time: new Date().toISOString(),
        service: 'worker',
        level: 'error',
        name: 'telemetry-read',
      }),
    );
    return;
  }
  if (!context) return;
  const common = { service: 'worker', traceId: context.trace_id, submissionId, attempt };
  const started = Date.now();
  const queueId = randomUUID();
  emit(db, {
    ...common,
    name: 'queue',
    spanId: queueId,
    parentSpanId: context.root_id,
    durationMs: started - context.queued_at,
  });
  const workerId = randomUUID();
  function span(name) {
    const begin = Date.now();
    return (status = 'ok', log) => {
      const model = log && {
        model: log.model,
        providerHttpStatus: log.providerHttpStatus,
        promptTokens: log.promptTokens,
        completionTokens: log.completionTokens,
        costUsd: log.costUsd,
      };
      emit(db, {
        ...common,
        name,
        spanId: randomUUID(),
        parentSpanId: workerId,
        durationMs: Date.now() - begin,
        level: status === 'ok' ? 'info' : 'error',
        status,
        ...model,
      });
    };
  }
  return {
    span,
    finish(status) {
      emit(db, {
        ...common,
        name: 'worker',
        spanId: workerId,
        parentSpanId: queueId,
        durationMs: Date.now() - started,
        status,
        level: status === 'ok' ? 'info' : 'error',
      });
    },
  };
}
