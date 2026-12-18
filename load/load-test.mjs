/**
 * PA#5 Load Test: 80 concurrent student submissions within 10 seconds.
 *
 * Environment variables:
 *   BASE_URL           Target base URL (e.g. https://leetkob.example.com)
 *   LAB_ID             Target lab ID (default: 1)
 *   LOAD_ACCOUNTS_JSON Optional JSON array of { username, password }
 *   LOAD_USER_PREFIX   Username prefix when LOAD_ACCOUNTS_JSON is unset (default: student_)
 *   LOAD_USER_START    Starting index (default: 1)
 *   LOAD_COUNT         Number of students (default: 80)
 *   LOAD_PASSWORD      Shared password when LOAD_ACCOUNTS_JSON is unset (default: password123)
 *   POLL_TIMEOUT_MS    Max wait for all 80 to finish judging (default: 900000 = 15 min)
 */

const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:3007').replace(/\/+$/, '');
const LAB_ID = process.env.LAB_ID || '1';
const LOAD_COUNT = Number(process.env.LOAD_COUNT || 80);
const LOAD_USER_PREFIX = process.env.LOAD_USER_PREFIX || 'student_';
const LOAD_USER_START = Number(process.env.LOAD_USER_START || 1);
const LOAD_PASSWORD = process.env.LOAD_PASSWORD || 'password123';
const POLL_TIMEOUT_MS = Number(process.env.POLL_TIMEOUT_MS || 15 * 60 * 1000);

const SAMPLE_CODE = `#include <iostream>
int main() {
  int a, b;
  if (std::cin >> a >> b) std::cout << (a + b) << "\\n";
  return 0;
}
`;

function getAccounts() {
  if (process.env.LOAD_ACCOUNTS_JSON) {
    return JSON.parse(process.env.LOAD_ACCOUNTS_JSON);
  }
  return Array.from({ length: LOAD_COUNT }, (_, i) => ({
    username: `${LOAD_USER_PREFIX}${LOAD_USER_START + i}`,
    password: LOAD_PASSWORD,
  }));
}

async function login(account) {
  const res = await fetch(`${BASE_URL}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(account),
  });
  if (!res.ok) {
    throw new Error(`Login failed for ${account.username}: HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.token || data.user?.token;
}

async function submitWithRetry(token, maxRetries = 5) {
  let attempt = 0;
  while (attempt <= maxRetries) {
    const res = await fetch(`${BASE_URL}/api/labs/${LAB_ID}/submissions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code: SAMPLE_CODE }),
    });
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after') || 1);
      await new Promise((r) => setTimeout(r, retryAfter * 1000));
      attempt += 1;
      continue;
    }
    const body = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, body };
  }
  return { status: 429, ok: false, body: { detail: 'Max 429 retries exceeded' } };
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

async function main() {
  const accounts = getAccounts();
  console.log(`Logging in ${accounts.length} student accounts against ${BASE_URL}...`);
  const tokens = await Promise.all(accounts.map(login));

  console.log(`Sending ${tokens.length} submissions to lab ${LAB_ID} within 10s...`);
  const burstStart = Date.now();
  const submitResults = await Promise.all(
    tokens.map(async (token, idx) => {
      // Stagger slightly across 0..8s so all 80 land within 10s
      await new Promise((r) => setTimeout(r, Math.floor((idx / tokens.length) * 8000)));
      const t0 = Date.now();
      const res = await submitWithRetry(token);
      return { idx, token, t0, ...res };
    }),
  );
  const burstDurationMs = Date.now() - burstStart;

  const accepted = submitResults.filter((r) => r.ok && r.body?.id);
  const failed = submitResults.filter((r) => !r.ok);
  const uniqueIds = new Set(accepted.map((r) => r.body.id));
  const duplicateCount = accepted.length - uniqueIds.size;

  console.log(
    `Burst finished in ${burstDurationMs}ms: accepted=${accepted.length}, failed=${failed.length}, duplicates=${duplicateCount}`,
  );
  if (failed.length > 0) {
    console.log(
      'Failed submissions:',
      failed.map((f) => ({ idx: f.idx, status: f.status })),
    );
  }

  // Poll until all accepted submissions reach a final state or timeout
  const pending = new Map(accepted.map((r) => [r.body.id, r]));
  const latenciesMs = [];
  const pollStart = Date.now();

  while (pending.size > 0 && Date.now() - pollStart < POLL_TIMEOUT_MS) {
    await new Promise((r) => setTimeout(r, 3000));
    await Promise.all(
      Array.from(pending.entries()).map(async ([id, item]) => {
        const res = await fetch(`${BASE_URL}/api/submissions/${id}`, {
          headers: { Authorization: `Bearer ${item.token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === 'judged' || data.status === 'failed') {
          const endMs = data.judgedAt ? new Date(data.judgedAt).getTime() : Date.now();
          latenciesMs.push(Math.max(0, endMs - item.t0));
          pending.delete(id);
        }
      }),
    );
  }

  const queueDrainMs = Date.now() - burstStart;
  latenciesMs.sort((a, b) => a - b);

  const report = {
    acceptedCount: accepted.length,
    finalJudgeResultCount: latenciesMs.length,
    failedCount: failed.length,
    duplicateCount,
    p50Ms: percentile(latenciesMs, 50),
    p95Ms: percentile(latenciesMs, 95),
    queueDrainMs,
    modelCallCount: 'See observability dashboard / metrics',
    modelCost: 'See observability dashboard / metrics',
  };

  console.log('--- LOAD TEST REPORT ---');
  console.log(JSON.stringify(report, null, 2));

  if (failed.length > 0 || duplicateCount > 0 || latenciesMs.length < accounts.length) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
