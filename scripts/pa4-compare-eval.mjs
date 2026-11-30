import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const directories = process.argv.slice(2);
if (directories.length !== 3) {
  throw new Error('Usage: node scripts/pa4-compare-eval.mjs <run-1> <run-2> <run-3>');
}

const runs = directories.map((directory) => {
  const run = JSON.parse(readFileSync(join(directory, 'run.json'), 'utf8'));
  const dev = run.datasets.find((dataset) => dataset.name === 'dev');
  if (
    run.mode !== '--live' ||
    !/^[0-9a-f]{40}$/.test(run.commit) ||
    !run.config ||
    !dev ||
    dev.missing !== 0 ||
    dev.confirmed === 0
  ) {
    throw new Error(`Missing complete live dev results in ${directory}`);
  }
  const rows = readFileSync(join(directory, 'dev.predictions.jsonl'), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map(JSON.parse);
  const predictions = new Map(
    rows.map(({ solution, constraint, verdict }) => [`${solution}/${constraint}`, verdict]),
  );
  if (rows.length !== dev.pairs || predictions.size !== rows.length) {
    throw new Error(`The dev prediction file has missing or duplicate pairs in ${directory}`);
  }
  return { ...run, dev, predictions };
});

const [first, second, third] = runs;
if (
  new Set(runs.map((run) => run.startedAt)).size !== 3 ||
  runs.some(
    (run) =>
      run.commit !== first.commit ||
      JSON.stringify(run.config) !== JSON.stringify(first.config) ||
      run.predictions.size !== first.predictions.size,
  )
) {
  throw new Error('Use three distinct runs of the same commit and model configuration');
}

const changes = { run1To2: 0, run1To3: 0, run2To3: 0, any: 0 };
for (const [pair, a] of first.predictions) {
  if (!second.predictions.has(pair) || !third.predictions.has(pair))
    throw new Error(`Missing pair ${pair}`);
  const b = second.predictions.get(pair);
  const c = third.predictions.get(pair);
  if (a !== b) changes.run1To2++;
  if (a !== c) changes.run1To3++;
  if (b !== c) changes.run2To3++;
  if (a !== b || a !== c) changes.any++;
}

const recall = runs.map((run) => run.dev.recall);
const unsure = runs.map((run) => run.dev.unsureRate);
console.log(
  JSON.stringify(
    {
      commit: first.commit,
      config: first.config,
      pairs: first.predictions.size,
      changedVerdicts: changes,
      recall: { min: Math.min(...recall), max: Math.max(...recall) },
      unsure: { min: Math.min(...unsure), max: Math.max(...unsure) },
      wrongful: runs.map((run) => run.dev.wrongful),
      allRunsPassed: runs.every((run) => run.passed),
    },
    null,
    2,
  ),
);
