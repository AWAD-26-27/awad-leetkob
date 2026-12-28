# L15 — Rehearsal Checklist (PA6)

- **Branch / SHA:** `feat/pa6-tuong` @ `78b465e`
- **Owner:** Huỳnh Mạnh Tường
- **Target:** Re-verify before end of `02/01`

## Pre-Demo Browser Windows
- [ ] Window 1: **Admin** (`admin`)
- [ ] Window 2: **TA Class A** (`ta_a`, Lớp 1)
- [ ] Window 3: **Student A1** (`student_1`, Lớp 1)
- [ ] Optional Window 4: **TA Class B** (`ta_b`, Lớp 2) for `404` isolation demo

## F1–F3, F8–F9 Dry-Run Notes
- **L01 (lab creation, multiline tests, hidden test protection, TA B `404`, overdue lab):** `<OK / retry note>`
- **L02 (submit, polling, reload, AC & WA counted policy, evidence review, `409` pending block, Publish):** `<OK / retry note>`
- **L03 (2 independent deductions: accept changes score, reject keeps score, focus single-POST, duplicate `409`, cross-student `404`):** `<OK / retry note>`

## 2–3 Commits Prepared to Explain
1. `7195580` — `docs(pa6): add L01 scenario, L02 demo steps, and L04 handoff brief` (defines allowed files, preserved tests, and acceptance criteria before edits).
2. `67179fb` — `test(e2e): add L03 appeal isolation/focus test and expand L02 lifecycle check` (verifies role `403`, cross-student `404`, single-POST Chromium appeal submission, `409` pending publish guard, and reload persistence).
3. `78b465e` — `docs(pa6): log L02/L03 verification and handoff decision in AI-LOG` (records rejected changes and local verification evidence).
