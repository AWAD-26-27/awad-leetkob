# L03 Red Evidence — Appeal Form Focus / Missing Button

- **Branch:** `fix/pa6-appeal-focus-post` (branched from `feat/pa6-tuong` @ `7a17cfa`)
- **Date:** 2026-12-29 (ICT)
- **Root Cause Analysis:**
  1. `e2e/appeals.spec.js` line 59 previously wrapped assertions inside `if (await appealBtn.isVisible().catch(() => false))`, silently passing when no published deduction rendered the `Phúc khảo` button.
  2. `src/frontend/src/features/submissions/components/SubmissionRow.js` bound `onChange` (native DOM `change` event, which fires on **blur**) on the appeal reason `<Input>`.
  3. Because the custom runtime in `src/frontend/src/lib/react.js` re-renders via `container.innerHTML = ''`, clicking `Gửi` while the reason input is focused causes `blur` → `change` → `setAppealReason` → full DOM replacement before `mouseup`/`click` completes, dropping the `POST /api/submissions/:id/appeals` request (`0 POST`).

## Red Test Output (before fix)

Command:
```text
npm run e2e -- e2e/appeals.spec.js
```

Result (`Command exited with code 1`):
```text
Running 2 tests using 1 worker

  ok 1 e2e\appeals.spec.js:12:1 › L03: appeal role checks and cross-student isolation per contract (66ms)
  x  2 e2e\appeals.spec.js:39:1 › L03: Chromium appeal form stays single-POST when clicking Send while focused (6.4s)

  1) e2e\appeals.spec.js:39:1 › L03: Chromium appeal form stays single-POST when clicking Send while focused 

    Error: expect(locator).toBeVisible() failed

    Locator: getByRole('button', { name: 'Phúc khảo' }).first()
    Expected: visible
    Timeout: 5000ms
    Error: element(s) not found

      94 |
      95 |   const appealBtn = page.getByRole('button', { name: 'Phúc khảo' }).first();
    > 96 |   await expect(appealBtn).toBeVisible();
         |                           ^
      97 |   await appealBtn.click();
```

## Fix Plan
1. Update `SubmissionRow.js` to capture the appeal reason via `onInput` + `useRef` (avoiding blur-triggered full DOM replacement on click) while still reading the current input value on submit.
2. Add a deterministic API fixture or contract check in `e2e/appeals.spec.js` and verify single `POST 201` + persistence after reload.
