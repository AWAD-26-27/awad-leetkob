import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { baseUrl, login, request } from './http.mjs';

const STUDENTS = 80;
const TIME_LIMIT_MS = 14 * 60_000;
const POLL_MS = 2000;
const solution = readFileSync(
  new URL('../eval/dev/solutions/sort-merge/s01.cpp', import.meta.url),
  'utf8',
);

function configuration() {
  const base = baseUrl(process.env.BASE_URL);
  const labId = Number(process.env.LOAD_LAB_ID);
  const accounts = JSON.parse(process.env.LOAD_ACCOUNTS_JSON ?? 'null');
  const staff = JSON.parse(process.env.LOAD_TA_JSON ?? 'null');
  const timeoutMs = Number(process.env.LOAD_TIMEOUT_MS ?? TIME_LIMIT_MS);
  const valid = (account) =>
    typeof account?.username === 'string' &&
    account.username.trim() === account.username &&
    account.username.length > 0 &&
    typeof account.password === 'string' &&
    account.password.length > 0;
  if (
    !Number.isSafeInteger(labId) ||
    labId < 1 ||
    !Array.isArray(accounts) ||
    accounts.length !== STUDENTS ||
    !accounts.every(valid) ||
    new Set(accounts.map(({ username }) => username.toLowerCase())).size !== STUDENTS ||
    !valid(staff) ||
    !Number.isInteger(timeoutMs) ||
    timeoutMs < 1000 ||
    timeoutMs > TIME_LIMIT_MS
  ) {
    throw new Error('Configure LOAD_LAB_ID, 80 unique students, a TA and a valid timeout');
  }
  return { base, labId, accounts, staff, timeoutMs };
}

function percentile(values, proportion) {
  if (!values.length) return null;
  return Math.round(values[Math.ceil(values.length * proportion) - 1]);
}

function tally(values) {
  const counts = {};
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1;
  return counts;
}

function sqliteTime(value) {
  if (!value) return NaN;
  return Date.parse(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
}

async function run({ base, labId, accounts, staff, timeoutMs }) {
  const finishAt = performance.now() + timeoutMs;
  const remaining = () => Math.max(0, finishAt - performance.now());
  const requestTimeout = () => Math.min(5000, remaining());
  const route = `/api/labs/${labId}`;
  const { body: version } = await request(base, '/api/version', { timeoutMs: requestTimeout() });
  const { token: staffToken } = await login(base, staff, 'ta');
  const students = [];
  for (let start = 0; start < STUDENTS; start += 10) {
    if (!remaining()) throw new Error('Timeout before the submission burst');
    students.push(
      ...(await Promise.all(
        accounts.slice(start, start + 10).map((account) => login(base, account, 'student')),
      )),
    );
  }
  const cohort = new Set(students.map(({ userId }) => userId));
  if (cohort.size !== STUDENTS) throw new Error('The 80 accounts must resolve to distinct users');

  async function submissions() {
    const { status, body } = await request(base, `${route}/submissions`, {
      token: staffToken,
      timeoutMs: requestTimeout(),
    });
    if (status !== 200 || !Array.isArray(body?.items)) {
      throw new Error(`TA could not read lab submissions (HTTP ${status})`);
    }
    return body.items.filter(({ studentId }) => cohort.has(studentId));
  }

  const existing = await submissions();
  if (existing.some(({ status }) => status !== 'judged')) {
    throw new Error('The load lab still has unfinished work for these students');
  }
  if (!remaining()) throw new Error('Timeout before the submission burst');
  const known = new Set(existing.map(({ id }) => id));
  const observed = new Map();
  const dispatched = new Map();
  const startedAt = new Date().toISOString();
  const burstAt = performance.now();
  let dispatchMs = 0;
  const results = await Promise.all(
    students.map(async ({ token, userId }) => {
      dispatchMs = performance.now() - burstAt;
      dispatched.set(userId, dispatchMs);
      const attempts = [];
      do {
        try {
          const { status, body, retryAfter } = await request(base, `${route}/submissions`, {
            token,
            payload: { code: solution },
            timeoutMs: requestTimeout(),
          });
          attempts.push(status);
          if (status !== 429 || attempts.length === 3) {
            return {
              attempts,
              id: status === 202 && Number.isSafeInteger(body?.id) ? body.id : null,
            };
          }

          const seconds = Number(retryAfter);
          const delay =
            retryAfter && Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 1000;
          if (delay >= remaining()) break;
          await wait(delay);
        } catch {
          // The server may have saved a submission when the response was lost.
          // Reconcile the staff listing instead of sending another submission.
          attempts.push('network');
          break;
        }
      } while (remaining());
      return { attempts, id: null };
    }),
  );

  const acknowledged = results.flatMap(({ id }) => (id ? [id] : []));
  const reconcileUntil = performance.now() + 5000;
  const uncertain = results.some(
    ({ id, attempts }) =>
      !id && attempts.some((status) => status === 202 || status === 'network' || status >= 500),
  );
  let rows = [];
  let listVerified = false;
  let pollErrors = 0;
  while (remaining() > 0) {
    try {
      rows = (await submissions()).filter(({ id }) => !known.has(id));
      listVerified = true;
      for (const row of rows) {
        if (row.status === 'judged' && !observed.has(row.id)) {
          observed.set(row.id, performance.now() - burstAt);
        }
      }
      if (
        acknowledged.every((id) => rows.some((row) => row.id === id)) &&
        rows.every(({ status }) => status === 'judged') &&
        (!uncertain || rows.length >= STUDENTS || performance.now() >= reconcileUntil)
      ) {
        break;
      }
    } catch {
      pollErrors++;
    }
    await wait(Math.min(POLL_MS, remaining()));
  }

  const final = rows.filter(({ status }) => status === 'judged');
  const validVerdicts = final.filter(
    ({ judgeVerdict }) => judgeVerdict && judgeVerdict !== 'SystemError',
  );
  const durations = validVerdicts
    .map(({ createdAt, judgedAt }) => sqliteTime(judgedAt) - sqliteTime(createdAt))
    .filter((ms) => Number.isFinite(ms) && ms >= 0)
    .sort((a, b) => a - b);
  const observedDurations = validVerdicts
    .map(({ id, studentId }) => observed.get(id) - dispatched.get(studentId))
    .sort((a, b) => a - b);
  const submitted = new Set(rows.map(({ studentId }) => studentId));
  const submitErrors = tally(
    results.flatMap(({ attempts }) => attempts.filter((status) => status !== 202)),
  );
  const metricsIds = rows.map(({ id }) => id).join(',');
  let modelMetrics = null;
  if (listVerified && !metricsIds)
    modelMetrics = { modelSubmissions: 0, modelCalls: 0, modelCostUsd: 0 };
  if (metricsIds && remaining() > 0) {
    try {
      const { status, body } = await request(
        base,
        `${route}/load-metrics?submissionIds=${metricsIds}`,
        {
          token: staffToken,
          timeoutMs: requestTimeout(),
        },
      );
      if (status === 200) modelMetrics = body;
    } catch {
      // Keep the run report when the metrics probe is unavailable.
    }
  }

  const report = {
    startedAt,
    baseUrl: base,
    commit: version?.commit ?? null,
    labId,
    sent: STUDENTS,
    lastFirstRequestDispatchedMs: Math.ceil(dispatchMs),
    acknowledgedByApi: acknowledged.length,
    received: listVerified ? submitted.size : null,
    finalJudgeResults: new Set(validVerdicts.map(({ studentId }) => studentId)).size,
    accepted: validVerdicts.filter(({ judgeVerdict }) => judgeVerdict === 'Accepted').length,
    verdicts: tally(final.map(({ judgeVerdict }) => judgeVerdict ?? 'missing')),
    pollErrors,
    submissionHttpErrors: submitErrors,
    lost: listVerified ? STUDENTS - submitted.size : null,
    duplicateRecords: listVerified ? rows.length - submitted.size : null,
    pending: listVerified ? rows.length - final.length : null,
    p50ReceiveToVerdictMs: percentile(durations, 0.5),
    p95ReceiveToVerdictMs: percentile(durations, 0.95),
    p50SubmitToObservedVerdictMs: percentile(observedDurations, 0.5),
    p95SubmitToObservedVerdictMs: percentile(observedDurations, 0.95),
    queueDrainedObservedMs:
      rows.length && final.length === rows.length
        ? Math.ceil(Math.max(...observed.values()))
        : null,
    modelMetrics,
  };
  console.log(JSON.stringify(report, null, 2));
  if (
    report.finalJudgeResults !== STUDENTS ||
    report.duplicateRecords !== 0 ||
    report.pending !== 0 ||
    report.lastFirstRequestDispatchedMs > 10_000 ||
    !modelMetrics ||
    Object.keys(submitErrors).some((status) => status === 'network' || Number(status) >= 500)
  )
    process.exitCode = 1;
}

try {
  const options = configuration();
  await run(options);
} catch (error) {
  console.error(error instanceof SyntaxError ? 'Invalid JSON load credentials' : error.message);
  process.exitCode = 1;
}
