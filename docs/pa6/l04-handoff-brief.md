# L04 — Assistant Handoff Brief (PA6)

- **Base SHA:** `b66811a` (`origin/main`)
- **Branch:** `feat/pa6-tuong`
- **Owner:** Huỳnh Mạnh Tường
- **Status:** Draft — finalize target (L03 bug fix vs L02 browser regression gap) after L03 Chromium reproduction

## Goal
Close an observed P0 gap in PA6 verification (either reproducing and fixing an L03 appeal focus/POST issue, or expanding the L02 browser regression stub in `e2e/pa5-criterion2.spec.js`) with clean, auditable assistant-to-human handoff evidence for **W1.1–W1.5, W2.3, W4.1**.

## Allowed Files
- `e2e/pa5-criterion2.spec.js` (L02 regression expansion)
- `e2e/appeals.spec.js` (L03 appeal E2E verification, if added)
- `src/frontend/src/features/submissions/components/SubmissionRow.js` (only if L03 reproduces a real UI bug)
- `docs/pa6/*`
- `AI-LOG.md`

## Preserved / Out-of-Scope Files
- `test/` (unit and contract tests remain untouched unless explicitly hardening a failing test)
- `eval/` and scorers (must not be modified)
- `docs/contract/publish.md` (contract remains intact)

## Acceptance Criteria
1. Targeted E2E tests pass reliably in Chromium (`npm run e2e`).
2. `npm run check` (`lint`, `format:check`, `test`, `contract`) passes with zero weakened assertions.
3. `git diff origin/main...HEAD` stays strictly within allowed files.
4. Assistant commit(s) and human review/fix commit(s) are clearly separated and logged in `AI-LOG.md`.
