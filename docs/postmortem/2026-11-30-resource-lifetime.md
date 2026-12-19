# PA4 pilot: false resource-lifetime violation

## Summary

On 30 November 2026 the live checker flagged a resource leak for a vector that cleans up its own storage. The scorer stopped the pilot. A subsequent required check blocked PR #30 when it replayed the earlier checker.

## Impact

In the [pilot artifact](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46369349213) `dev.eval.json` reports 1 wrongful prediction among 65 pass labels (102 pairs), exactly `dynamic-array/s04 C3`. All 37 violations were caught. Custom had 0 wrongful predictions across 20 pairs. Both sets had zero missing and zero unsure. These were evaluation fixtures. The artifact measures predictions and provides no evidence of a published grade change.

## Timeline

30 November 2026, UTC. Run times denote starts.

- 06:51:31 - [Pilot run.json](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46369349213) records checker `c453d23`, 47 dev and 10 custom calls, no timeouts. Dev scorer exited 1.
- 07:02:41 - [Regression test](https://github.com/AWAD-26-27/awad-leetkob/commit/bd10929) added for independent constraint evaluation.
- 07:03:33 - [Prompt correction](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b6) committed.
- 07:04, 07:31 and 07:38 - [First](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46370993960), [second](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46374390863) and [third](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46375248291) corrected runs passed. Dev recall ranged from 97.3% to 100%. [Scorer comparison](../../PA4.md#kết-quả-pilot)
- 08:37:43 - [PR #30 gate run](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46383305638) evaluated the old checker on a PR merge ref (`6a92d69`). Its separate artifact again lists exactly the same wrongful pair. [Blocked merge](../../evidence/pa4-eval/pr-30-eval-gate-blocked.png)

## Detection

The scorer compares predicted violations against pass labels with a zero wrongful threshold. HTTP success, exact line matching and 100% recall all coexisted with this failure. The required [eval-gate job](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46383305638/job/141727355569) exposed it before merge.

## Root cause

In the pilot's `dev.predictions.jsonl`, C3 cites the include and vector declaration (lines 1 and 5). Those lines show container use, relevant to another constraint. They establish no leak. The previous prompt asked for an exact line but left the ownership and destructor analysis implicit. The evidence supports this failure mechanism. The model's internal reasoning is unknown.

## Fix

The [change](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b6) makes the statement context, scopes judgment to the supplied constraint, and asks the checker to trace automatic cleanup and cite specific evidence. Three replays yielded zero wrongful deductions on both sets. Variation in sort-merge recall remains documented in PA4.

## Follow-up

| Owner | Action | Status |
| --- | --- | --- |
| Nam Anh, checker | Verify constraint isolation and destructor handling with the regression test and three replays | Complete, linked above |
| Release team | Require the live gate and demonstrate that a bad checker blocks merge | Complete, [PR #30](https://github.com/AWAD-26-27/awad-leetkob/pull/30) |
| Nam Anh | Track latency and model failures independently of semantic correctness | Implemented locally in [operations](../pa5-ops.md), Azure drill pending |
