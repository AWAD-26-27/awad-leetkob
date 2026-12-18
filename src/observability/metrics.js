const state = {
  httpRequestsTotal: 0,
  httpErrorsTotal: 0,
  judgeDurationsMs: [],
  modelCallsTotal: 0,
  modelErrorsTotal: 0,
  modelTimeoutsTotal: 0,
  modelUnsureTotal: 0,
  modelLatencyMs: [],
  modelSpendUsd: 0,
};

export function recordHttpRequest(status) {
  state.httpRequestsTotal += 1;
  if (status >= 500) state.httpErrorsTotal += 1;
}

export function recordJudgeDuration(ms) {
  state.judgeDurationsMs.push(ms);
  if (state.judgeDurationsMs.length > 1000) state.judgeDurationsMs.shift();
}

export function recordModelCall({
  latencyMs = 0,
  error = false,
  timeout = false,
  unsure = false,
  costUsd = 0,
} = {}) {
  state.modelCallsTotal += 1;
  if (error) state.modelErrorsTotal += 1;
  if (timeout) state.modelTimeoutsTotal += 1;
  if (unsure) state.modelUnsureTotal += 1;
  state.modelLatencyMs.push(latencyMs);
  if (state.modelLatencyMs.length > 1000) state.modelLatencyMs.shift();
  state.modelSpendUsd += Number(costUsd || 0);
}

export function getMetricsSnapshot(db) {
  let queueDepth = 0;
  let oldestJobAgeSec = 0;
  if (db) {
    try {
      const row = db
        .prepare(
          `SELECT COUNT(*) AS cnt, MIN(created_at) AS oldest
           FROM submissions WHERE status IN ('queued', 'running')`,
        )
        .get();
      queueDepth = row?.cnt ?? 0;
      if (row?.oldest) {
        oldestJobAgeSec = Math.max(
          0,
          Math.floor((Date.now() - new Date(row.oldest).getTime()) / 1000),
        );
      }
    } catch {
      // ignore if table not ready
    }
  }

  const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
  const unsureShare = state.modelCallsTotal
    ? Number((state.modelUnsureTotal / state.modelCallsTotal).toFixed(4))
    : 0;

  return {
    httpRequestsTotal: state.httpRequestsTotal,
    httpErrorsTotal: state.httpErrorsTotal,
    queueDepth,
    oldestJobAgeSec,
    avgJudgeTimeMs: avg(state.judgeDurationsMs),
    modelCallsTotal: state.modelCallsTotal,
    modelErrorsTotal: state.modelErrorsTotal,
    modelTimeoutsTotal: state.modelTimeoutsTotal,
    modelUnsureTotal: state.modelUnsureTotal,
    unsureShare,
    avgModelLatencyMs: avg(state.modelLatencyMs),
    modelSpendUsd: Number(state.modelSpendUsd.toFixed(6)),
    modelCapPerLab: Number(process.env.MAX_MODEL_CALLS_PER_LAB || 0),
  };
}
