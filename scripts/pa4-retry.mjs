import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { evaluateSubmission } from '../src/checker/index.js';

function retryPair(dataset, { solution, constraint }, modelClient) {
  const [problem, file] = solution.split('/');
  const lab = join(dataset, 'problems', problem);
  const constraints = JSON.parse(readFileSync(join(lab, 'constraints.json'), 'utf8'));
  return evaluateSubmission({
    statement: readFileSync(join(lab, 'statement.md'), 'utf8'),
    code: readFileSync(join(dataset, 'solutions', problem, file + '.cpp'), 'utf8'),
    constraints: [constraints.find((item) => item.id === constraint)],
    options: { modelClient },
  });
}

export async function retryUnavailable(
  batches,
  { configuredBudget, perLabBudget, intervalMs, modelClient, wait = sleep },
) {
  let remaining = configuredBudget;
  let pending = [];
  for (const batch of batches) {
    const counts = new Map();
    remaining -= batch.calls.length;
    for (const call of batch.calls) {
      const lab = call.solution.split('/')[0];
      counts.set(lab, (counts.get(lab) ?? 0) + 1);
      if (call.providerHttpStatus === 503) pending.push({ batch, counts, lab, call });
    }
  }

  // Give every unavailable pair a first retry before spending quota on second retries.
  for (let retry = 1; retry <= 2; retry++) {
    const next = [];
    let delay = retry * intervalMs;
    for (const entry of pending) {
      if (remaining <= 0) return;
      const { batch, counts, lab, call } = entry;
      if (counts.get(lab) >= perLabBudget) continue;
      await wait(delay);
      delay = intervalMs;
      const { callLogs, verdicts } = await retryPair(batch.dataset, call, modelClient);
      if (callLogs.length !== 1) throw new Error('Expected one semantic retry');
      remaining--;
      counts.set(lab, counts.get(lab) + 1);
      batch.calls.push({ solution: call.solution, retry, ...callLogs[0] });
      if (callLogs[0].providerHttpStatus === 503) next.push(entry);
      const row = batch.rows.find(
        (item) => item.solution === call.solution && item.constraint === call.constraint,
      );
      row.verdict = verdicts[0].verdict;
      row.evidence = verdicts[0].evidence;
    }
    pending = next;
  }
}
