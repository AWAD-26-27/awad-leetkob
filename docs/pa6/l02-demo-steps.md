# L02 — Submit, Judge, Review & Publish Demo Steps (PA6)

- **Branch:** `feat/pa6-tuong` (baseline `b66811a`)
- **Owner:** Huỳnh Mạnh Tường
- **Handoff Target:** Nam Anh ([Issue #46](https://github.com/AWAD-26-27/awad-leetkob/issues/46))

## Demo Steps by Role
1. **Student (`student_1`, Lớp 1):**
   - Submit **Accepted** solution (triggers hard rule / semantic constraint check) → observe `QUEUED`/`JUDGING` → verdict auto-updates → reload page and confirm verdict + per-test details persist.
   - Submit **Wrong Answer** solution (or vice versa) to confirm latest submission is counted per contract.
   - Confirm grade remains hidden (`Chờ công bố`) before TA publishes.
2. **TA (`ta_a`, Lớp 1):**
   - Open review queue / evidence panel → verify `violation`, `unsure`, and sampled `pass` entries per policy (`ceil(pass_count / 10)`).
   - Attempt `Publish grades` while review is pending → verify `409 reviews-pending` and student still cannot see score.
   - Complete all pending reviews; once deadline/time condition is satisfied, click `Publish grades` → reload → confirm `publishedAt` timestamp persists.
3. **Student (`student_1`, Lớp 1):**
   - Reload submission history → verify published score and deductions appear accurately.

## Trace Handoff Table (For Nam Anh — Issue #46)
| Case | Lab ID | Submission ID | Run Time (ICT) | Expected State |
| --- | --- | --- | --- | --- |
| Accepted + hard rule | `<TBD>` | `<TBD>` | `<TBD>` | `AC` / hard-rule deduction recorded |
| Semantic live | `<TBD>` | `<TBD>` | `<TBD>` | `violation` / `unsure` with exact evidence lines |
| Wrong Answer | `<TBD>` | `<TBD>` | `<TBD>` | `WA` / counted submission policy verified |
