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
- **TA rehearsal with two pending appeals:** Type into both reason fields before deciding. Verify each field keeps its own text, then click Reject and Accept while the corresponding input is focused. Check both decisions after reload. [L03 handoff](handoff-drafts.md#l03--phúc-khảo-phía-ta--31122026)

## 2–3 Commits Prepared to Explain
1. `7195580` — `docs(pa6): add L01 scenario, L02 demo steps, and L04 handoff brief` (defines allowed files, preserved tests, and acceptance criteria before edits).
2. `a5c0030` — `test(l03): record red run evidence for missing appeal button and focus bug` (removes silent `if (isVisible)` skip in `e2e/appeals.spec.js` and logs the red failure before fixing).
3. `fix/pa6-appeal-focus-post` — fixes `SubmissionRow.js` to capture appeal reason via `onInput` + `useRef` instead of blur-triggered `onChange` full DOM tear-down, ensuring single `POST 201` when clicking `Gửi` while focused.
