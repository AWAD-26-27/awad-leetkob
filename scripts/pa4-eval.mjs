import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [mode, output] = process.argv.slice(2);
if (!['--offline', '--live'].includes(mode) || !output) {
  throw new Error('Usage: node scripts/pa4-eval.mjs --offline|--live <output-directory>');
}

const live = mode === '--live';
if (live && (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL)) {
  throw new Error('Live eval requires GEMINI_API_KEY and GEMINI_MODEL');
}

const configuredBudget = Number(process.env.CHECKER_MAX_MODEL_CALLS);
const perLabBudget = Number(process.env.MAX_MODEL_CALLS_PER_LAB);
if (
  live &&
  (!Number.isSafeInteger(configuredBudget) ||
    configuredBudget < 1 ||
    !Number.isSafeInteger(perLabBudget) ||
    perLabBudget < 1)
) {
  throw new Error('Live eval requires positive global and per-lab call limits');
}

mkdirSync(output, { recursive: true });
let remaining = live ? configuredBudget : 0;
let failed = false;
const datasets = [];
for (const name of ['dev', 'custom']) {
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
  const confirmed = calls.filter((call) => call.status === 'ok' && call.providerRequestId).length;
  if (scorer.status !== 0 || (live && confirmed === 0)) failed = true;
  datasets.push({
    name,
    calls: calls.length,
    confirmed,
    scorerExit: scorer.status,
    costUsd: calls.every((call) => typeof call.costUsd === 'number')
      ? calls.reduce((total, call) => total + call.costUsd, 0)
      : null,
  });
}
writeFileSync(join(output, 'run.json'), `${JSON.stringify({ mode, datasets }, null, 2)}\n`);
if (failed) process.exitCode = 1;
