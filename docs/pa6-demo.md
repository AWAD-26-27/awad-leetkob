# PA6 rehearsal · Nam Anh · [#46](https://github.com/AWAD-26-27/awad-leetkob/issues/46)

27 Dec 2026 · application and datasets at [b66811a](https://github.com/AWAD-26-27/awad-leetkob/tree/b66811a) (pa5 and origin/main). Open the following sections in order for F4–F7, F10–F11 and W2.2/W3. Use the deployed version probe and the actual demo accounts at rehearsal.

## L05 · Sandbox

[Green tag job](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/50522119174/job/155889592488) · [tests and assertions](../test/sandbox.test.js#L64) · [limits](../src/sandbox.js#L11) · [Docker arguments](../src/sandbox.js#L70). The [worker](../src/worker.js#L42) defaults to runSandbox and [passes only code and tests](../src/worker.js#L260). The replay below uses that default. Local image ID starts with `529af58d6629`. All nine passed locally without skips and in tag CI.

| Test and control | Production setting | Observed locally |
| --- | --- | --- |
| 01 outbound route | network none | loopback only |
| 02 CPU | 1 CPU, 3 s soft / 4 s hard | 1 s test override, TLE before wall |
| 03 wall | 8 s | 3 s override, TLE and container removed |
| 04 memory | memory and memory-swap both 256 MiB | 270 MiB allocation hit MLE |
| 05 tasks | PID limit 64 | next task refused |
| 06 output | stdout and stderr share 64 KiB | 2048 B override, OLE |
| 07 identity | UID/GID 10001 | UID 10001 |
| 08 mounts | read-only root, scratch tmpfs | no host bind or Docker socket |
| 09 secrets | no inherited host secrets, blank proxy variables | compiler and runtime canaries absent, unprivileged |

Run from the repo root in Bash after npm ci with Docker running.

```bash
export SANDBOX_IMAGE=leetkob-cpp-sandbox:pa6-46
docker build -t "$SANDBOX_IMAGE" sandbox
CI=true node --test --test-reporter=spec test/sandbox.test.js
node --test --test-reporter=spec test/pa6-demo.test.js
node --test test/unit/checker-model.test.js test/unit/worker.test.js
```

## L06 · Shared lab for [Tường](https://github.com/AWAD-26-27/awad-leetkob/issues/45)

Use [this lab definition](../test/fixtures/pa3-checker-handoff.json) with empty stdin and stdout. Return zero. C1 prohibits calling `std::min`. C2 requires recursion. Submit in order with separate synthetic students so each attempt stays visible. [Replay source](../test/pa6-demo.test.js) uses real Docker, SQLite, worker and checker with scripted C2 responses and two reservations in a fresh lab. All three were Accepted. Local lab 1, 06:21 UTC, zero external calls. Trace IDs are local and regenerated each run.

| Submission | C1 hard_rule | C2 expected and observed | Simulated calls C1/C2 | Local trace |
| --- | --- | --- | --- | --- |
| 1 | violation L2 | violation L2, model | 0/1 | efb699d7-4cc0-4ad7-bbdc-89e40632494d |
| 2 | pass | pass L1, model | 0/1 | 0237b8eb-a09f-42df-8f1c-2ec5c9f9f389 |
| 3 | pass | unsure, no evidence, guardrail_fallback, lab_call_cap, pending | 0/0 | 598f086f-9f6d-4795-a3d0-af7139660618 |

**1 · Hard rule**

```cpp
#include <algorithm>
int main() { return std::min(0, 1); }
```

**2 · Semantic**

```cpp
int f(int n) { return n ? f(n - 1) : 0; }
int main() { return f(3); }
```

**3 · Review fixture**

```cpp
int main() { return 0; }
```

Staging still needed. Have Tú confirm the live model and available quota. In the TA view capture the actual Accepted result, C2 verdict, source and quoted line for case 2. A pass may omit evidence. If so, use case 1's live C2 violation to show the quote if returned. Record UTC, SHA, lab, submission, trace and provider request IDs and observed calls. Keep case 3 local unless staging has an isolated exhausted cap. With quota available it can get a real verdict. Show the pending row before TA action. Keep prompts and identities out of exports. [Sanitization and wrong-line tests](../test/unit/checker-model.test.js#L36) exercise synthetic names, comments and invalid evidence.

## L07–08 · CLI and evaluation for [Tú](https://github.com/AWAD-26-27/awad-leetkob/issues/47)

```bash
out=$(mktemp -d)
MODEL_OFF=1 CHECKER_CALL_LOG="$out/dev.calls.jsonl" node src/checker/cli.js eval/dev "$out/dev.jsonl"
docker build -f checker.Dockerfile -t leetkob-checker:pa6-46 .
docker run --rm --network none -e MODEL_OFF=1 -e CHECKER_CALL_LOG=/out/docker.calls.jsonl \
  --user "$(id -u):$(id -g)" \
  --mount "type=bind,source=$PWD/eval/dev,target=/dataset,readonly" \
  --mount "type=bind,source=$out,target=/out" leetkob-checker:pa6-46 /dataset /out/docker.jsonl
cmp "$out/dev.jsonl" "$out/docker.jsonl"
node eval/dev/eval.mjs --data eval/dev --predictions "$out/dev.jsonl" --json "$out/dev.json"
```

Local b66811a on Windows, Node 26.5.0. Both [dev](../eval/dev) JSONL files matched SHA-256 `00a38f640e70176d1524eee8ba3887c551827514e149839a407232f9a5a17568`. 47 solutions, 102 rows, none missing, both call logs empty. Expect scorer failure offline. Thresholds remain zero wrongful, recall ≥90%, unsure ≤20%.

| Evidence | Calls | Wrongful | Recall | Unsure |
| --- | ---: | ---: | ---: | ---: |
| Local dev, model off | 0 | 0 | 15/37 (40.5%) | 47/102 (46.1%) |
| [PA4 held-out](pa5-feedback-evidence.md) | unknown | 1 | 47.7% | 41.0% |
| [PA5 live dev](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/50515111198#artifacts) | 50 | 0 | 36/37 (97.3%) | 0/102 |
| Same run, [custom](../eval/custom) | 10 | 0 | 100% | 0/20 |

Use `node scripts/pa4-eval.mjs --live pa4-eval-output` only in [authorized CI](../.github/workflows/pa4-live-eval.yml). Archived PR head a778a8c, run.json checkout **7a94b05**, gemini-3.5-flash-lite, 6 s interval, 90 total / 28 per lab, USD 0 logged. Three dev 503s recovered, zero timeouts. For the final candidate compare run.json commit to deployed SHA and rerun on that ref with Tú if different. Save run.json and scorer summaries. The pa5 tag push ran ordinary CI only.

- [Required red job](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46383305638/job/141727355569) and [blocked PR #30](../evidence/pa4-eval/pr-30-eval-gate-blocked.png) replayed old c453d23. [Ownership correction](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b6) had already passed [dispatch](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46370993960) and [PR #29](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46379397976/job/141714587592). The red replay came later.
- Artifact analysis in lieu of an independently reviewed new set. [Wrongful](postmortem/2026-11-30-resource-lifetime.md) came from citing vector use as a leak. The sole PA5 dev miss was [sort-merge/s08 C2](../eval/dev/solutions/sort-merge/s08.cpp#L25). The model passed the helper at lines 7, 10, 11, 14 while main calls SORT. This is a verdict miss. Invalid line evidence instead falls back to unsure. Offline abstentions reflect disabled calls. Held-out aggregates cannot attribute misses to transport or establish improvement across different datasets.
- Same dev set and scorer, [pilot](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46369349213) versus [corrected runs](../PA4.md#kết-quả-pilot) went from one wrongful and 100% recall to zero wrongful and 97.3–100% recall. Keep this separate from held-out. No new labels or tuning claims.

The first corrected run also missed sort-merge/s06 C2 despite a violation verdict because the evidence was outside the labelled lines. That is an evidence miss.

## L09 and L12 · Trace, alert and performance

Open `/ops?submissionId=387` on the demo host with ops access, replacing 387 with the fresh ID. Expand JSONL and match trace and parent span IDs. Events expire after seven days. Use the [archived trace and samples](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/azure-load-ops.json) for lab 25, submission 387, trace `84b7020b-7cea-4bac-98fd-98ef3f12ab91`. Queue 104 ms → worker 18,556 ms containing sandbox 11,294 ms, hard rules 16 ms, model 1,057 ms (HTTP 200), save-verdict 11 ms.

[Load report](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/RESULT.md) · [dashboard](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/azure-load-dashboard.png). At b66811a all 80 finished Accepted, zero lost, 80 provider successes, USD 0. Drain took 489.246 s. Server p95 was 462.485 s with queue p95 450.382 s. Completion was reliable but too slow. [SLO](pa5-ops.md#slo-and-staging-drill) requires ≥95% non-SystemError results within 60 s for receipts aged 60 s to under 15 minutes. The service window included 82 eligible jobs. Only 10 met the target at both 18:20 and 18:21 UTC on 19 Dec 2026. The second consecutive miss fired the alert.

For rehearsal record queued count and oldest age during burst and after drain, lab judge time, reservations, calls and unsure percentage. Provider HTTP success alone cannot establish unsure rate. Defer L12 until isolated staging and equal quotas are available. Compare p95, queue wait, timeouts, 429/503, cost and unchanged quality metrics before proposing any change.

## L11 and L15 · Workflow and rehearsal

| Criterion | Evidence and decision |
| --- | --- |
| W2.2 | [Codex-assisted autosave edit](https://github.com/AWAD-26-27/awad-leetkob/commit/2674870) includes its own log entry. [PR #24 gates](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652212433) failed Prettier on CodeEditorWindow.js, exit 1. [Formatting-only fix](https://github.com/AWAD-26-27/awad-leetkob/commit/e941a94) → [green](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652404260). The browser regression was found locally. Ask Tường to confirm attribution before PDF. |
| W3.1 | [LeeTKOB rules](../AGENTS.md#L33-L41) cover pending reviews, sandbox secrets, model isolation and exact lines. |
| W3.2 | [Hidden failures](../AI-LOG.md#incident-ci-hidden-failures) → [unmask](https://github.com/AWAD-26-27/awad-leetkob/commit/eba0b2a) → [fix](https://github.com/AWAD-26-27/awad-leetkob/commit/09d9539) → [initial written rules](https://github.com/AWAD-26-27/awad-leetkob/commit/431f57f). This documents adoption after the incident. If a later edit to an existing rule is required, that remains unverified. |
| W3.3 | [No swallowed assertions](../AGENTS.md#L34) preceded [strict tests](https://github.com/AWAD-26-27/awad-leetkob/commit/fc92efe) exposing three failures including 200 instead of 409 → [guard](https://github.com/AWAD-26-27/awad-leetkob/commit/f274493). [Team record](../AI-LOG.md#L102) supports the sequence. Confirm explicit human reliance on this rule with Tường before claiming causality. |

Explain [AST short circuit and evidence validation](https://github.com/AWAD-26-27/awad-leetkob/commit/ee847b5), [cap reason](https://github.com/AWAD-26-27/awad-leetkob/commit/85a1955) and [ownership prompt](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b6). By 29 Dec 18:00 ICT share cases and order with Tường and the evidence index with Tú. By 2 Jan rehearse with real demo roles, attach filtered staging IDs and the matching live artifact, then update #46.
