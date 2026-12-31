# PA6 rehearsal & verification · Nam Anh · [#53](https://github.com/AWAD-26-27/awad-leetkob/issues/53) (cont. [#46](https://github.com/AWAD-26-27/awad-leetkob/issues/46))

29 Dec 2026 (ICT) · verified on `origin/main` at [6e0d8c4](https://github.com/AWAD-26-27/awad-leetkob/tree/6e0d8c4) (includes PR #55 appeal focus fix) with [#46](https://github.com/AWAD-26-27/awad-leetkob/issues/46) merged (`c6283bf`). Open the sections below in order for **F4–F7, F10–F11, W2.2, W3.1–W3.3** and Nam Anh's L15 demo slice. Keep local simulated results strictly separate from live staging evidence (due **02/01/2027 ICT**).

## L05 · Sandbox & worker recovery

[PA5 tag sandbox CI](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/50522119174/job/155889592488) · [PR #51 sandbox CI](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52317576108/job/161803713221) · [`main` 6e0d8c4 CI](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52363537887) · [sandbox tests](../test/sandbox.test.js#L64) · [worker recovery test](../test/worker.test.js#L58) · [limits](../src/sandbox.js#L11) · [Docker arguments](../src/sandbox.js#L70).

The [worker](../src/worker.js#L42) defaults to `runSandbox` and [passes only code and tests](../src/worker.js#L260). On 29 Dec 2026 (`6e0d8c4` base, sandbox image `sha256:cf50eb1ff107`), all **9/9** sandbox controls, **1/1** worker restart/recovery test (`test/worker.test.js`), **1/1** HTTP/Docker/TA/`/ops` replay (`test/pa6-demo.test.js`), `npm run check` (**92** unit + **68** contract + lint/format), and `npm run e2e` (**6/6** Chromium) passed locally without skips.

| Test and control | Production setting | Observed locally (29 Dec) |
| --- | --- | --- |
| 01 outbound route | `--network none` | loopback only |
| 02 CPU | 1 CPU, 3 s soft / 4 s hard | 1 s override, TLE before wall |
| 03 wall | 8 s | 3 s override, TLE and container removed |
| 04 memory | memory and memory-swap both 256 MiB | 270 MiB allocation hit MLE |
| 05 tasks | `--pids-limit 64` | 64-task cgroup limit refused next task |
| 06 output | stdout + stderr share 64 KiB | 2048 B override, OLE |
| 07 identity | UID/GID 10001 | UID 10001 |
| 08 mounts | read-only root, scratch tmpfs | no host bind mounts or Docker socket |
| 09 secrets | no inherited host secrets, blank proxy vars | compiler and runtime canaries absent |
| Worker recovery | SQLite lease expiry & restart | queued (1 attempt) and expired (2 attempts) judged exactly once |

Run from the repo root in Bash after `npm ci` with Docker running:

```bash
export SANDBOX_IMAGE=leetkob-cpp-sandbox:pa6-53
docker build -t "$SANDBOX_IMAGE" sandbox
CI=true node --test --test-reporter=spec test/sandbox.test.js
MODEL_OFF=1 node --test --test-reporter=spec test/worker.test.js
node --test --test-reporter=spec test/pa6-demo.test.js
node --test test/unit/checker-model.test.js test/unit/worker.test.js
```

## L06 · Three synthetic cases for F5–F7 (shared with [Tường #52](https://github.com/AWAD-26-27/awad-leetkob/issues/52) & [Tú #54](https://github.com/AWAD-26-27/awad-leetkob/issues/54))

Use the shared lab definition from [pa3-checker-handoff.json](../test/fixtures/pa3-checker-handoff.json): empty stdin, empty stdout, return `0`; **C1** `Do not call \`std::min\`.` (deduction 2, AST hard rule) and **C2** `Use recursion.` (deduction 2, semantic rule).

Submit the three synthetic cases in order into a fresh lab with **per-lab cap = 2** (so Cases 1 and 2 use the two model reservations and Case 3 exercises the `lab_call_cap` guardrail). Case 2 uses an iterative loop that returns `0` (`Accepted`), passes C1 (`0` model calls), and violates C2 so the model verdict is `violation` with a mandatory exact evidence line (`src/checker/model.js` rejects any `violation` with empty evidence) and is **always** shown in the TA review queue (`review-model.js` samples `pass` at 10% and a `pass` may omit evidence).

**Case 1 · F5 (Hard rule violation + 0 model calls on C1)**

```cpp
#include <algorithm>
int main() { return std::min(0, 1); }
```

**Case 2 · F6 (Accepted + semantic model verdict + exact evidence line in TA queue)**

```cpp
int main() {
  int s = 0;
  for (int i = 0; i < 3; ++i) s += i;
  return s - 3;
}
```

**Case 3 · F7 (Guardrail cap fallback → `unsure` / `lab_call_cap` / `pending` TA review)**

```cpp
int f(int n) { return n ? f(n - 1) : 0; }
int main() { return f(3); }
```

### Local simulated replay (29 Dec 2026, 02:17 UTC — zero external model calls)

[Replay test](../test/pa6-demo.test.js) runs the real HTTP app (`createApp` + `/ops`), SQLite, Docker sandbox, worker, checker, and TA review queue (`GET /api/labs/:labId/queue`) with `maxModelCalls: 2` and deterministic fixture responses for C2 (`sim-req-1`, `sim-req-2`). Trace IDs below are local and regenerated each run.

| Case | Local sub ID | Judge | C1 (`hard_rule`, 0 calls) | C2 (TA queue view) | Sim calls C1/C2 | `/ops` trace stages | Local trace ID |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| 1 (F5) | 4 | `Accepted` | `violation` L2 | `violation` L2, `model`, `pending` (`sim-req-1`) | 0/1 | `http → queue → sandbox → hard-rules → model → save-verdict → worker` | `5fd5e1eb-a50b-4441-b135-18d67a6785c2` |
| 2 (F6) | 5 | `Accepted` | `pass` | `violation` L3 (`for (int i = 0; ...)`), `model`, `pending` (`sim-req-2`) | 0/1 | `http → queue → sandbox → hard-rules → model → save-verdict → worker` | `b1f7cc02-b3fa-4e60-8243-02ac0e35fb43` |
| 3 (F7) | 6 | `Accepted` | `pass` | `unsure`, `guardrail_fallback`, `lab_call_cap`, `pending`, evidence `[]` | 0/0 | `http → queue → sandbox → hard-rules → save-verdict → worker` | `368b2701-1c84-4549-82bb-a8d6da29d5d7` |

Guardrail controls for sanitization, prose-before-JSON, unknown verdict, comment-quote injection, and wrong-line evidence are covered in [checker-model.test.js](../test/unit/checker-model.test.js#L36) (92 unit tests pass).

### Staging live-model evidence (pending Tú staging/quota approval — due 02/01/2027 ICT)

Do not fill from local simulations. Run on Tú's approved staging/demo host with the approved model/quota config, keep prompts and real student identities out of exports, and record only synthetic IDs:

| Field | F5 (Hard rule) | F6 (Real model live) | F7 (Cap/fallback) |
| --- | --- | --- | --- |
| Deployed SHA (`/api/version`) | `<TBD>` | `<TBD>` | `<TBD>` |
| Timestamp (UTC / ICT) | `<TBD>` | `<TBD>` | `<TBD>` |
| Approved model / lab cap (Tú) | `<TBD>` | `<TBD>` | `<TBD>` |
| Synthetic Lab ID / Submission ID | `<TBD>` | `<TBD>` | `<TBD>` |
| Trace ID (`/ops?submissionId=`) | `<TBD>` | `<TBD>` | `<TBD>` |
| Provider request ID (`llm_call_logs`) | `0` calls on C1 | `<TBD>` | `0` calls (capped) |
| TA window verdict, source & quoted line | `<TBD>` | `<TBD>` | `unsure` / `lab_call_cap` / `pending` |

## L07–L08 · Checker CLI/container, live eval artifacts & held-out separation

```bash
out=$(mktemp -d)
docker build -f checker.Dockerfile -t leetkob-checker:pa6-53 .
for ds in dev custom; do
  MODEL_OFF=1 CHECKER_CALL_LOG="$out/$ds.cli.calls.jsonl" \
    node src/checker/cli.js "eval/$ds" "$out/$ds.cli.jsonl"
  docker run --rm --network none -e MODEL_OFF=1 \
    -e CHECKER_CALL_LOG="/out/$ds.docker.calls.jsonl" \
    --user "$(id -u):$(id -g)" \
    --mount "type=bind,source=$PWD/eval/$ds,target=/dataset,readonly" \
    --mount "type=bind,source=$out,target=/out" \
    leetkob-checker:pa6-53 /dataset "/out/$ds.docker.jsonl"
  cmp "$out/$ds.cli.jsonl" "$out/$ds.docker.jsonl"
  node eval/dev/eval.mjs --data "eval/$ds" --predictions "$out/$ds.cli.jsonl" --json "$out/$ds.eval.json"
done
```

Verified locally on 29 Dec 2026 (`6e0d8c4` base, `--network none`, `MODEL_OFF=1`):
- `eval/dev` (47 solutions, 102 pairs, 0 missing): CLI and Docker JSONL matched SHA-256 `00a38f640e70176d1524eee8ba3887c551827514e149839a407232f9a5a17568`; both call logs empty (0 calls).
- `eval/custom` (10 solutions, 20 pairs, 0 missing): CLI and Docker JSONL matched SHA-256 `c53a2472e8e376dbdeb1c382ee825f88d0fa155437a5387cb4a0f47da668b7bc`; both call logs empty (0 calls).
- Official scorer (`eval/dev/eval.mjs`) exited `1` offline as expected with the model disabled. Thresholds remain unchanged: `maxWrongful = 0`, `minRecall >= 90%`, `maxUnsure <= 20%`.

| Evidence & dataset | Checkout SHA (`run.json`) | Calls (confirmed / 503 retries) | Wrongful | Recall | Unsure |
| --- | --- | --- | ---: | ---: | ---: |
| Local `dev`, `MODEL_OFF=1` (29 Dec) | `c6283bf` (`6e0d8c4` + `#46`) | 0 (0 / 0) | 0 | 15/37 (40.5%) | 47/102 (46.1%) |
| Local `custom`, `MODEL_OFF=1` (29 Dec) | `c6283bf` (`6e0d8c4` + `#46`) | 0 (0 / 0) | 0 | 3/5 (60.0%) | 10/20 (50.0%) |
| **PA4 held-out (separate lecturer set)** ([note](pa5-feedback-evidence.md#required-live-evaluation)) | lecturer run | unknown | **1** | **47.7%** | **41.0%** |
| [PA5 live eval #50515111198](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/50515111198#artifacts) (`dev` / `custom`) | `7a94b05` (PR head `a778a8c`) | `dev` 50 (47 / 3) · `custom` 10 (10 / 0) | 0 / 0 | 97.3% / 100% | 0% / 0% |
| [PA6 exact `main` dispatch #52316074099](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52316074099#artifacts) (`dev` / `custom`) | `9ddc4be` (exact `main`) | `dev` 56 (47 / 9) · `custom` 11 (10 / 1) | 0 / 0 | 100% / 100% | 0% / 0% |
| [PA6 PR #51 candidate #52317576137](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52317576137#artifacts) (`dev` / `custom`) | `8f171ad` (PR head `a24e733`) | `dev` 51 (47 / 4) · `custom` 12 (10 / 2) | 0 / 0 | 100% / 100% | 0% / 0% |
| [PA6 PR #55 (`main` `6e0d8c4`) #52359031602](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52359031602#artifacts) (`dev` / `custom`) | `bfdbc7c` (PR head `d010aa1`) | `dev` 49 (47 / 2) · `custom` 12 (10 / 2) | 0 / 0 | 100% / 100% | 0% / 0% |

All CI live runs above used `node scripts/pa4-eval.mjs --live pa4-eval-output` in [pa4-live-eval.yml](../.github/workflows/pa4-live-eval.yml) (`gemini-3.5-flash-lite`, Free tier, 6 s interval, 90 total / 28 per lab, 0 timeouts, USD 0 logged). Always compare `run.json`'s checkout SHA against the final deployed demo SHA; if they differ (e.g., PR merge-ref vs `main`), run `workflow_dispatch` on the final demo SHA with Tú before finalizing F10/F11.

- **Red eval gate & green fix:** [Red required job](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46383305638/job/141727355569) and [blocked PR #30](../evidence/pa4-eval/pr-30-eval-gate-blocked.png) replayed pre-fix `c453d23` (1 wrongful on C3 `std::vector`). [Ownership prompt fix `e7e87b6`](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b6) passed [dispatch #46370993960](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46370993960) and [PR #29 #46379397976](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46379397976/job/141714587592) (the red replay on PR #30 was run afterward to document gate enforcement).
- **Failure breakdown (no cross-dataset improvement claims):** [PA4 wrongful postmortem](postmortem/2026-11-30-resource-lifetime.md) was a false `resource_lifetime` deduction on `std::vector`; PA5 dev miss (`sort-merge/s08 C2`, [line 25](../eval/dev/solutions/sort-merge/s08.cpp#L25)) was a semantic verdict miss; PA4 pilot vs corrected dev runs ([pilot #46369349213](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46369349213) vs [PA4.md](../PA4.md#kết-quả-pilot)) moved from 1 wrongful to 0 wrongful on the same dev set, while PA4 held-out remains a separate instructor dataset.

## L09 & L12 · `/ops` trace, staging handoff & PA5 SLO alert

Open `/ops?submissionId=<id>` on the demo host with `grader` Basic auth (never commit credentials), expand the JSONL block, and verify one `traceId` plus valid `parentSpanId` links across `http → queue → sandbox → hard-rules → model → save-verdict → worker`. Events expire from SQLite after 7 days.

- **Shared-flow staging trace (waiting on [Tường #52](https://github.com/AWAD-26-27/awad-leetkob/issues/52) & [Tú #54](https://github.com/AWAD-26-27/awad-leetkob/issues/54)):** once Tường sends the synthetic Lab ID and Submission ID from the shared staging flow, open `/ops?submissionId=<id>` and fill the live table in L06 above.
- **Archived PA5 Azure trace & SLO alert (for SLO explanation):** [azure-load-ops.json](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/azure-load-ops.json) · [RESULT.md](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/RESULT.md) · [dashboard PNG](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/azure-load-dashboard.png). At `b66811a`, lab 25 submission 387 (`traceId` `84b7020b-7cea-4bac-98fd-98ef3f12ab91`) recorded `http (1 ms) → queue (104 ms) → worker (18,556 ms: sandbox 11,294 ms, hard-rules 16 ms, model 1,057 ms HTTP 200, save-verdict 11 ms)`. Across all 80 submissions: 80/80 `Accepted`, 0 lost, 80 provider successes, USD 0, drain 489.246 s, server p95 462.485 s (queue p95 450.382 s). The [60 s / ≥95% SLO](pa5-ops.md#slo-and-staging-drill) recorded 10/82 eligible jobs on time at `2026-12-19T18:20:00Z` (`pending`) and `18:21:00Z` (`firing`).
- **L12 & extended eval:** deferred until live flow evidence on the final SHA is complete and isolated equal-quota staging is available.

## L11 & L15 · W2.2, W3 & PDF permalink table

### W2.2 & W3 sources to confirm with Tường and Tú

| Criterion | Verified repository chain | Teammate check needed before PDF |
| --- | --- | --- |
| **W2.2 (Option A — PR #24, cited in `tu-readiness.md`)** | Codex-assisted autosave fix [2674870](https://github.com/AWAD-26-27/awad-leetkob/commit/2674870) → [CI `gates` failed Prettier #45652212433](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652212433) → formatting fix [e941a94](https://github.com/AWAD-26-27/awad-leetkob/commit/e941a94) → [green CI #45652404260](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652404260) (merged [dd84584](https://github.com/AWAD-26-27/awad-leetkob/commit/dd84584), test [4a57bde](https://github.com/AWAD-26-27/awad-leetkob/commit/4a57bde)). | Confirm Tú's author attribution (PR #24 commits are by Tú, not Tường). |
| **W2.2 (Option B — PR #55, functional + format red-to-green)** | Antigravity-assisted L03 fix [2c46aba](https://github.com/AWAD-26-27/awad-leetkob/commit/2c46aba) → [CI failed `gates` (Prettier) & `e2e` (missing `Phúc khảo` fixture) #52356592355](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52356592355) → fix [d010aa1](https://github.com/AWAD-26-27/awad-leetkob/commit/d010aa1) → [green CI #52359031562](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52359031562) (merged [6e0d8c4](https://github.com/AWAD-26-27/awad-leetkob/commit/6e0d8c4)). | Confirm with Tường & Tú whether to cite Option B (stronger functional CI catch) or Option A. |
| **W3.1 (Rules in repo)** | [AGENTS.md](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/AGENTS.md#L25-L42) and [docs/permissions.md](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/docs/permissions.md) define stack, quality gates, sandbox/secret boundaries, model guardrails, and review policy. | Ready. |
| **W3.2 (Rule adoption & subsequent rule diffs)** | Initial rules added in [431f57f](https://github.com/AWAD-26-27/awad-leetkob/commit/431f57f) after PA2 [hidden CI failure (`eba0b2a`→`09d9539`)](https://github.com/AWAD-26-27/awad-leetkob/commit/eba0b2a) & swallowed assertions. **Subsequent rule diffs:** [e771edb](https://github.com/AWAD-26-27/awad-leetkob/commit/e771edb) (`AGENTS.md` +6 lines: `<200`-line UI modularity, no deep cross-feature imports, no raw `fetch()` in components), [f6cc8c1](https://github.com/AWAD-26-27/awad-leetkob/commit/f6cc8c1) (`docs/permissions.md`: Gemini Free tier USD 0 billing boundary & authorized dev-set scope), and [efb5f7f](https://github.com/AWAD-26-27/awad-leetkob/commit/efb5f7f) (`AGENTS.md` PA3 stack update). | Confirm with Tường (`e771edb`/`efb5f7f`) and Tú which diff to highlight in PDF. |
| **W3.3 (Rule applied in practice)** | Rule [AGENTS.md#L34](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/AGENTS.md#L34) ("Never catch and discard a test assertion") applied in **PA2** ([fc92efe](https://github.com/AWAD-26-27/awad-leetkob/commit/fc92efe) exposing 3 failures → [f274493](https://github.com/AWAD-26-27/awad-leetkob/commit/f274493)) and **PA6 PR #55** ([a5c0030](https://github.com/AWAD-26-27/awad-leetkob/commit/a5c0030) removing swallowed `if (isVisible)` in `e2e/appeals.spec.js` → [2c46aba](https://github.com/AWAD-26-27/awad-leetkob/commit/2c46aba) → [d010aa1](https://github.com/AWAD-26-27/awad-leetkob/commit/d010aa1)). | Confirm human reliance on `AGENTS.md#L34` with Tường. |

### PDF permalink index (F4–F7, F10–F11, W2.2, W3.1–W3.3)

| Row | Primary GitHub permalinks | Status |
| --- | --- | --- |
| **F4** (Sandbox & recovery) | [sandbox.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/src/sandbox.js#L11-L90) · [sandbox.test.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/test/sandbox.test.js) · [worker.test.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/test/worker.test.js) · [CI #52363537887](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52363537887) | Ready |
| **F5** (Hard rules, 0 calls) | [checker/index.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/src/checker/index.js#L14-L35) · [checker/cpp.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/src/checker/cpp.js) · [replay test](../test/pa6-demo.test.js) | Local ready; confirm on staging |
| **F6** (Semantic model + TA evidence) | [checker/model.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/src/checker/model.js#L44-L68) · [worker.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/src/worker.js#L247-L296) · [replay test](../test/pa6-demo.test.js) | **Needs live staging run + provider request ID** |
| **F7** (Guardrails, cap & fallback) | [checker-model.test.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/test/unit/checker-model.test.js#L36-L205) · [PR #44 4 guardrail commits](https://github.com/AWAD-26-27/awad-leetkob/pull/44/commits) · [worker.test.js cap](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/test/unit/worker.test.js#L177-L202) | Local ready; confirm F7 staging/local split with Tú |
| **F10** (Eval gate, CLI/Docker, red→green) | [pa4-live-eval.yml](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/.github/workflows/pa4-live-eval.yml) · [red job #46383305638](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46383305638/job/141727355569) · [blocked PR #30](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/evidence/pa4-eval/pr-30-eval-gate-blocked.png) · [green #52316074099](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52316074099#artifacts) · [PR #51 #52317576137](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52317576137#artifacts) · [PR #55 #52359031602](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52359031602#artifacts) | Match final demo SHA before submission |
| **F11** (Observability, trace & SLO) | [telemetry.js](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/src/backend/features/ops/telemetry.js) · [pa5-ops.md](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/docs/pa5-ops.md) · [PA5 trace/alert](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/azure-load-ops.json) · [RESULT.md](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/RESULT.md) · [pa5-feedback-evidence.md](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/docs/pa5-feedback-evidence.md) | **Needs live `/ops` trace ID on demo SHA** |
| **W2.2** (CI caught AI-assisted change) | Option A: [2674870](https://github.com/AWAD-26-27/awad-leetkob/commit/2674870) → [#45652212433](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652212433) → [e941a94](https://github.com/AWAD-26-27/awad-leetkob/commit/e941a94) → [#45652404260](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652404260) · Option B: [2c46aba](https://github.com/AWAD-26-27/awad-leetkob/commit/2c46aba) → [#52356592355](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52356592355) → [d010aa1](https://github.com/AWAD-26-27/awad-leetkob/commit/d010aa1) → [#52359031562](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52359031562) | Lock choice with Tú & Tường |
| **W3.1** (Rules in repo) | [AGENTS.md](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/AGENTS.md) · [docs/permissions.md](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/docs/permissions.md) | Ready |
| **W3.2** (Rule diff) | [431f57f](https://github.com/AWAD-26-27/awad-leetkob/commit/431f57f) · [e771edb](https://github.com/AWAD-26-27/awad-leetkob/commit/e771edb) · [f6cc8c1](https://github.com/AWAD-26-27/awad-leetkob/commit/f6cc8c1) · [efb5f7f](https://github.com/AWAD-26-27/awad-leetkob/commit/efb5f7f) | Lock highlighted diff with Tú & Tường |
| **W3.3** (Rule applied) | [AGENTS.md#L34](https://github.com/AWAD-26-27/awad-leetkob/blob/6e0d8c4/AGENTS.md#L34) → PA2 [fc92efe](https://github.com/AWAD-26-27/awad-leetkob/commit/fc92efe)→[f274493](https://github.com/AWAD-26-27/awad-leetkob/commit/f274493) · PA6 [a5c0030](https://github.com/AWAD-26-27/awad-leetkob/commit/a5c0030)→[2c46aba](https://github.com/AWAD-26-27/awad-leetkob/commit/2c46aba)→[d010aa1](https://github.com/AWAD-26-27/awad-leetkob/commit/d010aa1) | Confirm with Tường |

### L15 oral defense commits (Nam Anh)

1. [ee847b5](https://github.com/AWAD-26-27/awad-leetkob/commit/ee847b5) — AST hard-rule short-circuit and exact-line evidence validation.
2. [85a1955](https://github.com/AWAD-26-27/awad-leetkob/commit/85a1955) — atomic per-lab quota reservation and `lab_call_cap` guardrail fallback reason.
3. [e7e87b6](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b6) — ownership prompt correction resolving the PA4 `resource_lifetime` false positive.

## Nghiệm thu trên Azure ngày 31/12/2026

[Handoff bản demo công khai](pa6/public-demo.md) ghi SHA `0b5621c`, lab #30, bài #554, provider request ID, bằng chứng C2 dòng 6 từ cửa sổ TA, trace `/ops` và artefact eval dev/custom chạy trên chính SHA triển khai.
