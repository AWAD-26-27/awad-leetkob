# Live Browser Test Guide — LeeTKOB (PA#4 Baseline + PA#5 Criterion 2)

Use this checklist to manually verify all **PA#4 baseline** flows and **PA#5 Criterion 2** (_deadlines, real-time polling, per-test verdicts, published grades, and appeals_) on the running app (`npm start` or deployed HTTPS URL).

---

## Part 1 — PA#4 Baseline Flows (Regression)

### 1.1 Authentication & Role Switching

- [ ] Open `/` in the browser.
- [ ] Log in / switch between **Admin** (`admin`), **TA** (`ta_a`), **Student 1** (`stu1`), **Student 2** (`stu2`), and **TA of another class** (`ta_b`).
- [ ] Verify each role sees only its own class labs and actions.

### 1.1b Admin Portal (User & Class Management)

- [ ] Log in as **Admin** (`admin`).
- [ ] **User Directory:** Open the Admin Dashboard, filter/search users by role (`student`, `ta`, `admin`), and verify no passwords or secrets are exposed.
- [ ] **Create User:** Create a new student or TA account, then verify the new account can log in.
- [ ] **Class Assignment:** Assign/reassign a student or TA to a class and verify they immediately see that class's labs.
- [ ] **Admin Override:** Verify Admin can view lab details, publish grades, and access the **⚖️ Phúc khảo (Appeals)** tab.

### 1.2 Lab Creation, Editing & Cross-Class Isolation (Teacher / TA)

- [ ] As **TA** (`ta_a`), open **+ Tạo bài thực hành mới** (`CreateLabForm`).
- [ ] Create a lab with title, Markdown statement, test cases, and 2 constraints (one hard rule, one model constraint, each with a deduction).
- [ ] **Edit Lab (Assigned Teacher Only):** Click **✏️ Sửa bài lab** on a lab in Class A, update the title/statement, save, and verify the changes persist.
- [ ] **Class Roster:** View the class student roster and verify only Class A students are listed.
- [ ] **Cross-Class Isolation:** Switch to **TA of another class** (`ta_b`) and verify Class A's labs, review queue, and appeals are **not** accessible (`404`).

### 1.3 Student Full Journey (View, Submit, Poll, Check & Privacy)

- [ ] **View Lab:** As **Student 1** (`stu1`), select a lab and verify you can read the Markdown statement, constraints, and `⏰ Hạn nộp` deadline badge (if set).
- [ ] **Code Draft & Submit:** Type C++ code in `CodeEditorWindow` (verify draft persists on reload), then click **Nộp bài** before `deadlineAt` → verify `202 Queued` and `SubmissionStepper` appears.
- [ ] **Submission Privacy Invariant (Before Publish):** Verify the student **cannot** see official grades, deductions, or test inputs/outputs before Publish (`Chờ công bố (Hidden until TA publishes)`).
- [ ] **Cross-Student Privacy:** Verify Student 1 cannot view Student 2's source code, submissions, or grades.

### 1.4 TA Review Queue & Publish Gate

- [ ] As **TA** (`ta_a`), open the review queue and confirm/reject flagged constraint violations.
- [ ] Attempt to click **Publish** while a review item is still pending → verify it is **refused**.
- [ ] Complete all pending reviews, click **Publish** → verify `Published at <timestamp>` appears and repeated clicks are idempotent (timestamp does not change).

---

## Part 2 — PA#5 Criterion 2 Flows (New & Fixed)

### 2.1 Lab Deadline (`deadlineAt`)

- [ ] As **TA** (`ta_a`), create a lab with **Hạn nộp bài (Deadline)** set in the future.
- [ ] Verify `LabDetailsCard` displays the `⏰ Hạn nộp: ...` badge.
- [ ] **Early Publish Gate:** Attempt to click **Publish** _before_ `deadlineAt` is reached → verify it is refused (`409 deadline-not-reached`).
- [ ] **Late Submission Gate:** After `deadlineAt` passes, submit as a student → verify it is refused (`409 deadline-passed`).

### 2.2 Real-Time Judge Status Polling (No Reload)

- [ ] As **Student 1**, submit a compliant C++ solution (e.g., `sort-merge/s01`).
- [ ] **Do not reload the page.** Watch `SubmissionStepper` and `SubmissionRow` transition automatically every 3s: `QUEUED` → `JUDGING` → `JUDGED`.
- [ ] As **Student 2**, submit a solution that breaks a constraint (e.g., `sort-merge/s04` with 2 deductions) and watch it transition to `JUDGED` without reloading.

### 2.3 Per-Test Verdicts (`testVerdicts`) & Privacy

- [ ] On a judged submission in `SubmissionRow`, verify per-test badges appear in order (`#1:Accepted`, `#2:WA`, `#3:SKIPPED`, etc.).
- [ ] Verify **no test input or expected/actual output** is shown anywhere in the student UI or network responses.

### 2.4 Counted Submission Rule (Latest Valid)

- [ ] As a student, submit an `Accepted` solution, then submit a `WA` solution before the deadline.
- [ ] Verify the **latest** valid submission (`WA`) is the one counted for grading and in the TA review queue.

### 2.5 Pre-Publish Appeal Refusal

- [ ] Before the TA clicks **Publish**, have **Student 2** attempt to appeal → verify it is **refused** with the contract error.

### 2.6 Published Grade & Deductions

- [ ] As **TA** (`ta_a`), process the review queue and click **Publish** (after deadline).
- [ ] As **Student 1** and **Student 2**, verify `publishedGrade.score` and each deduction (constraint code, `-deduction`, reason, evidence) are now visible in `SubmissionRow`.

### 2.7 Student Appeals & TA Decision Audit Trail

- [ ] As **Student 2**, click **Phúc khảo** on Deduction 1, enter a reason, and submit → verify status shows `PENDING`.
- [ ] As **TA** (`ta_a`), open the **⚖️ Phúc khảo (Appeals)** tab in `LabDetailsCard`:
  - Enter a decision reason and click **✕ Từ chối** (Reject) on Deduction 1 → verify Student 2 sees `REJECTED` with the TA's reason.
  - On Deduction 2 (e.g., `sort-merge/s04`), have Student 2 appeal, then TA clicks **✓ Chấp nhận** (Accept) with a reason → verify `publishedGrade.score` updates and the audit trail records **who decided, when, reason, and old → new score**.
- [ ] **Duplicate Appeal Refusal:** Verify a deduction that already has an appeal cannot be appealed a second time.
- [ ] **Cross-Student Appeal Refusal:** As **Student 1**, attempt to appeal **Student 2**'s submission → verify it is **refused** with the contract error (`403`/`404`).
