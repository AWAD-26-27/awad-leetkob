const escape = (value) =>
  String(value ?? '—')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');

function table(headers, rows) {
  return `<div class="scroll"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((row) => `<tr>${row.map((v) => `<td>${escape(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function dashboard({ http, queue, labs, history, events }, id) {
  const cap = Number(process.env.MAX_MODEL_CALLS_PER_LAB);
  const limit = Number.isSafeInteger(cap) && cap > 0 ? cap : 0;
  const current = history[0];
  return `<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Operations · LeeTKOB</title>
  <link rel="stylesheet" href="/src/frontend/src/config/theme.css">
  <style>
  body{margin:auto;max-width:80rem;padding:3vw;background:var(--bg-main);color:var(--text-main);font:1rem/1.5 system-ui}
  h1,h2{letter-spacing:-.035em} h2{font-size:1.2rem;margin-top:2rem}
  .metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:1rem}
  article,.scroll,pre{background:var(--card-bg);border:1px solid var(--card-border);border-radius:.7rem;padding:1rem;overflow:auto}
  b{display:block;font-size:1.6rem}article,th{color:var(--text-secondary)}
  .alert{background:var(--danger-bg);color:var(--danger-text)}
  table{border-collapse:collapse;width:100%;white-space:nowrap;font-variant-numeric:tabular-nums}
  th,td{text-align:left;padding:.55rem;border-bottom:1px solid var(--card-border)}
  input,button{font:inherit;padding:.45rem;border-radius:.4rem;border:1px solid var(--card-hover-border)}
  button{background:var(--primary);color:var(--card-bg);cursor:pointer}
  pre{white-space:pre-wrap;overflow-wrap:anywhere;background:var(--code-bg);color:var(--code-text)}
  </style><main><h1>LeeTKOB · Operations</h1>
  <div class="metrics"><article>Requests / min<b>${http.requests}</b></article>
  <article>4xx + 5xx / min<b>${http.errors}</b></article>
  <article>Queued<b>${queue.depth}</b></article><article>Oldest queued<b>${queue.oldest ?? 0} s</b></article>
  <article class="${current?.firing ? 'alert' : ''}">60 s SLO<b>${current?.firing ? 'firing' : (current?.state ?? 'waiting')}</b></article></div>
  <h2>Labs · lifetime totals and means</h2>
  ${table(
    [
      'Lab',
      'Received',
      'Judge s',
      'Calls',
      'Reserved / cap',
      'Model ms',
      'Errors',
      'Timeouts',
      'Input tokens',
      'Output tokens',
      process.env.GEMINI_BILLING_TIER === 'free' ? 'USD / budget' : 'USD',
      'Unsure %',
    ],
    labs.map((l) => [
      l.lab_id,
      l.received,
      l.seconds,
      l.calls ?? 0,
      `${l.reserved} / ${limit}`,
      l.latency,
      l.errors ?? 0,
      l.timeouts ?? 0,
      l.input,
      l.output,
      process.env.GEMINI_BILLING_TIER === 'free' ? `${l.usd ?? '—'} / 0` : l.usd,
      l.unsure,
    ]),
  )}
  <h2>Submission trace</h2><form method="get"><label>Submission ID <input required name="submissionId" type="number" min="1" value="${id ?? ''}"></label> <button>Find trace</button></form>
  ${
    id
      ? events.length
        ? table(
            ['Span', 'Duration ms', 'Status', 'Service', 'Time UTC'],
            events.map((e) => [e.name, e.durationMs, e.status, e.service, e.time]),
          ) +
          '<details><summary>JSONL</summary><pre>' +
          events.map((e) => escape(JSON.stringify(e))).join('\n') +
          '</pre></details>'
        : '<p>No events found.</p>'
      : ''
  }
  <h2>Verdicts within 60 seconds · target 95% over 15 minutes</h2>
  ${table(
    ['Minute UTC', 'On time', 'Eligible', 'Success %', 'State'],
    history.map((h) => [
      new Date(h.minute * 60000).toISOString().slice(0, 16),
      h.good,
      h.total,
      h.total ? ((100 * h.good) / h.total).toFixed(2) : null,
      h.state,
    ]),
  )}
  </main></html>`;
}
