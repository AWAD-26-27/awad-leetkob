# PA5 load results

The [public `pa5` run](https://github.com/AWAD-26-27/awad-leetkob/releases/tag/pa5) publishes the measured JSON, dashboard capture, UTC time, SHA and bottleneck analysis as release assets. The client records both server receive-to-verdict and client-observed latency.

## Azure staging · 19 December 2026

On Azure Korea, commit `e49939a8156fc7c58d4927cc4c84c3e3c8a41583` accepted all 80 distinct submissions at `11:36:57.900 UTC` and completed its final result at `11:45:10.247 UTC`. The isolated lab used two sandbox workers, seven tests, and a six-second shared Gemini dispatch interval. The worker session was resumed after the foreground SSH session ended. These figures use the server's persisted timestamps and include that interruption.

All 80 ended `Accepted`, with no duplicates or failed jobs. Server p50 was 246.327 s and p95 was 468.140 s. Gemini handled 80 calls with USD 0 recorded, 79 successful responses, one HTTP 503 and no HTTP 429. The 503 produced `unsure` for the semantic constraint while the sandbox verdict remained `Accepted`. The SLO alert first fired in the 11:39 UTC bucket with 8 of 80 on time. [Dashboard during the burst](../evidence/pa5-release/azure-staging-dashboard.png) · [Trace and alert evidence](../evidence/pa5-release/azure-staging-ops.json).

## Local rehearsal · 19 December 2026

- Start `2026-12-19T11:24:44.319Z`, at `http://127.0.0.1:3085`. The run used the PA4-derived working tree on base `0a1a25f`, with the PA5 release changes present and no release SHA configured.
- The Docker harness submitted the public `sort-merge/s01` fixture to the same seven-test lab from 80 synthetic accounts. Four worker processes used the existing Docker C++ sandbox and a separate SQLite database. Model calls were disabled for this rehearsal.
- The last of the 80 first requests started within 10 ms. The API acknowledged all 80. All 80 ended as `Accepted`, with zero lost or duplicate records, HTTP submit errors, pending records or polling errors.
- Server receive-to-verdict p50 was **37.948 s** and p95 was **71.065 s**. Client-observed p50 was **38.106 s** and p95 was **72.146 s**. The harness observed the queue drained at **76.160 s** from the first dispatch. Model metrics showed zero calls and USD 0 with the model disabled.
- There is no dashboard capture for this rehearsal. The public run must measure CPU, worker throughput and model limits while collecting dashboard evidence before attributing saturation to any one resource.
