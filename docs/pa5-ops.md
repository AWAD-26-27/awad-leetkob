# PA5 operations handoff

## Integration required

The [isolated fixture](../test/unit/ops.test.js) connects the modules for local tests. The production entry points need these changes during integration.

- Tú · In `src/backend/app.js`, initialize `const ops = createOps(db, server, process.env.OPS_PASSWORD)` once after creating the server. After security headers and URL parsing, call `if (ops?.(req, res, url)) return;` before routing. This also attaches the server receipt time and trace to normal submissions.
- Tường · In `src/worker.js`, call `workerTrace(db, job)` after each successful claim. Time the sandbox and verdict transaction with `trace?.span('sandbox')` and `trace?.span('save-verdict')`. Call each returned function with the outcome. Pass `span: trace?.span` to checker options and call `trace?.finish(status)` in finally. Use `ok` only for a committed successful operation. Mark stale claims and errors explicitly. Legacy jobs can return an undefined trace.

## Access and lookup

Tú sets a unique high-entropy `OPS_PASSWORD` on the web service through the deployment secret store. Serve only over HTTPS. Give the marker username `grader` and the password privately. The account uses HTTP Basic on GET `/ops` only. Without a password the feature stays off. Set the same `MAX_MODEL_CALLS_PER_LAB` and `GEMINI_BILLING_TIER` on web and worker. Start web first with the same persistent `DB_PATH` as the worker. Use synthetic submissions. Share only the filtered events, excluding startup output and other application logs.

Open `/ops?submissionId=123` with the numeric ID returned by POST (replace 123). Expand JSONL. The server generates the trace and root span. The submission transaction saves the context against the unique SQLite job. Each attempt links queue to HTTP, worker to queue, and executed stages to worker. Queue duration measures time from enqueue to that claim, including retries. Web and worker emit JSONL to stdout and index the same events in SQLite for seven days. An untraced legacy job still contributes to aggregate metrics.

[Local trace](../evidence/pa5-ops/trace.jsonl) comes from `node --test test/unit/ops.test.js` on an isolated DB with a simulated Accepted sandbox, real checker and fixture model. ID 4 belongs to this run only. Production lookups need the deployment's own ID.

## Reading the dashboard

Refresh to sample the last 60 seconds of HTTP traffic (excluding /ops), queued count and oldest age in seconds. Each lab row covers its lifetime. Judge seconds average server receipt to verdict, model milliseconds average logged calls. Errors and timeouts are separate. Unsure percentage uses all recorded constraint decisions for queued submissions. USD sums logged costs and displays an unknown value for incomplete cost data. The free tier has a USD 0 budget. Reserved calls include attempts that consumed quota before a retry. The cap comes from worker configuration.

For the 80-user run use a fresh lab. Capture the row and queue during the burst and after drain. Copy lab ID, UTC interval, call counts, latency, errors, timeouts, tokens, USD, reservations/cap and unsure percentage to `load/RESULT.md`. Client percentiles come from the load harness.

## SLO and staging drill

Every minute the web process counts accepted jobs with server receipt in (now - 15 minutes, now - 60 seconds]. Success requires a non-SystemError verdict within 60 seconds inclusive. Pending, late and SystemError jobs miss. Two consecutive minute buckets below 95% fire an error-level JSONL event. Empty buckets break a pending streak and keep an existing alert open until a populated bucket reaches 95%. SQLite retains one sample per minute across restarts. The dashboard shows the latest 15.

On an isolated staging queue, pause the worker and submit one synthetic job. Wait for pending and firing. Resume the worker, submit fresh jobs and keep checking until a populated window reaches 95%. A late verdict stays late. If the miss ages out, ensure a fresh success is still eligible. Save the corresponding UTC events and dashboard history before the load run.

[Local wall-clock drill](../evidence/pa5-ops/alert.jsonl), 16 December 2026 UTC, separate in-memory DB. The worker was held idle with one queued job at 15:14:05.024. The sampler recorded pending at 15:15:05.138 and firing at 15:16:05.241. The worker with a synthetic WA judge recorded the late verdict at 15:16:05.244. Nineteen fresh jobs met the deadline. The sampler recovered at 15:17:05.348 (19/20). Azure evidence and the PA5 load lab remain pending.
