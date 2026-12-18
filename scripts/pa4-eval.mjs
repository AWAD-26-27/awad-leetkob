import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';

const [mode, output] = process.argv.slice(2);
if (!['--offline', '--live'].includes(mode) || !output) {
  throw new Error('Usage: node scripts/pa4-eval.mjs --offline|--live <output-directory>');
}

let live = mode === '--live';
if (live && (!process.env.API_KEY || !process.env.API_MODEL)) {
  console.warn('Skipping live eval: API_KEY or API_MODEL not set; falling back to --offline.');
  live = false;
}

const configuredBudget = Number(process.env.CHECKER_MAX_MODEL_CALLS);
const perLabBudget = Number(process.env.MAX_MODEL_CALLS_PER_LAB);
const intervalMs = Number(process.env.CHECKER_MODEL_INTERVAL_MS);
if (
  live &&
  (!Number.isSafeInteger(configuredBudget) ||
    configuredBudget < 1 ||
    !Number.isSafeInteger(perLabBudget) ||
    perLabBudget < 1 ||
    !Number.isSafeInteger(intervalMs) ||
    intervalMs < 1)
) {
  throw new Error('Live eval requires positive global and per-lab limits and a request interval');
}

const startedAt = new Date().toISOString();
const revision = spawnSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' });
const commit = process.env.GITHUB_SHA ?? (revision.status === 0 ? revision.stdout.trim() : null);
const config = live
  ? {
      model: process.env.API_MODEL,
      billingTier: process.env.GEMINI_BILLING_TIER ?? null,
      configuredBudget,
      perLabBudget,
      intervalMs,
    }
  : null;
mkdirSync(output, { recursive: true });
let remaining = live ? configuredBudget : 0;
let failed = false;
const datasets = [];
for (const name of ['dev', 'custom']) {
  // Each dataset starts a fresh CLI process with its own pacing timer.
  if (live && name === 'custom') await wait(intervalMs);
  const dataset = `eval/${name}`;
  const predictions = join(output, `${name}.predictions.jsonl`);
  const callsPath = join(output, `${name}.calls.jsonl`);
  const reportPath = join(output, `${name}.eval.json`);
  const checker = spawnSync(process.execPath, ['src/checker/cli.js', dataset, predictions], {
    stdio: 'inherit',
    env: {
      ...process.env,
      MODEL_OFF: live ? '0' : '1',
      CHECKER_CAPTURE_PROMPT: '0',
      CHECKER_CALL_LOG: callsPath,
      CHECKER_MAX_MODEL_CALLS: String(remaining),
    },
  });
  if (checker.status !== 0) throw new Error(`Checker failed for ${name}`);
  const calls = readFileSync(callsPath, 'utf8').split('\n').filter(Boolean).map(JSON.parse);
  remaining -= calls.length;
  if (remaining < 0) throw new Error('Checker exceeded the global call limit');

  const scorer = spawnSync(
    process.execPath,
    ['eval/dev/eval.mjs', '--data', dataset, '--predictions', predictions, '--json', reportPath],
    { stdio: 'inherit' },
  );
  if (![0, 1].includes(scorer.status)) throw new Error(`Scorer failed to read ${name} predictions`);
  const report = JSON.parse(readFileSync(reportPath, 'utf8'));
  const confirmed = calls.filter((call) => call.status === 'ok' && call.providerRequestId).length;
  if (scorer.status !== 0 || report.missing !== 0 || (live && confirmed === 0)) failed = true;
  const httpErrors = {};
  for (const { providerHttpStatus } of calls) {
    if (providerHttpStatus >= 400)
      httpErrors[providerHttpStatus] = (httpErrors[providerHttpStatus] ?? 0) + 1;
  }
  datasets.push({
    name,
    calls: calls.length,
    confirmed,
    scorerExit: scorer.status,
    pairs: report.pairs,
    missing: report.missing,
    wrongful: report.wrongful,
    recall: report.recall,
    unsureRate: report.unsureRate,
    httpErrors,
    timeouts: calls.filter((call) => call.status === 'timeout').length,
    costUsd: calls.every((call) => typeof call.costUsd === 'number')
      ? calls.reduce((total, call) => total + call.costUsd, 0)
      : null,
  });
}
const run = { mode, commit, startedAt, config, passed: !failed, datasets };
writeFileSync(join(output, 'run.json'), `${JSON.stringify(run, null, 2)}\n`);
if (failed) process.exitCode = 1;
