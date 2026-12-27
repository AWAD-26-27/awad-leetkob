# L01 — Accounts, Classes & Labs Scenario (PA6)

- **Branch:** `feat/pa6-tuong` (baseline `b66811a`)
- **Owner:** Huỳnh Mạnh Tường
- **Environment:** Local backend + synthetic DB (staging evidence to be appended after Tú provisions access)

> All IDs and accounts below are synthetic. Credentials are shared only via private channel.

## Synthetic Accounts (PA5 Seed Pattern)
| Role | Username | Class | Purpose |
| --- | --- | --- | --- |
| Admin | `admin` | All | Cross-class oversight & rehearsal window |
| TA Class A | `ta_a` | Lớp 1 (A) | Create labs, review evidence, publish grades, decide appeals |
| TA Class B | `ta_b` | Lớp 2 (B) | Cross-class isolation check (`404` on lab A) |
| Student A1 | `student_1` | Lớp 1 (A) | Submit AC/WA solutions, view own grades, submit appeals |
| Student A2 | `student_2` | Lớp 1 (A) | Cross-student appeal access isolation check (`404`) |

## Scenario Matrix
| Step | Role | Action | Expected HTTP / UI | Evidence Status |
| --- | --- | --- | --- | --- |
| 1 | `ta_a` | Create lab with statement, deadline, multiline test cases, 1 syntax constraint + 1 semantic constraint with clear deductions | `POST /api/labs` → `201`; multiline tests preserved; persists after reload | Automated in `e2e/lab-access.spec.js` (verify on staging) |
| 2 | `student_1` | Open lab A statement | `200`; statement visible; `#lab-tests-tab-btn` count is `0`; API/UI never leaks hidden test input/output | Automated in `e2e/lab-access.spec.js` (verify on staging) |
| 3 | `ta_b` | Navigate directly to `#/labs/<labId>` | `GET /api/labs/<labId>` → `404`; `#lab-access-error-callout` displays `404`; no `Publish grades` button | Automated in `e2e/lab-access.spec.js` (verify on staging) |
| 4 | `student_1` | Submit to separate expired lab | Server rejects overdue submission (`409` / deadline closed per contract); DB unchanged | Covered in `test/contract/pa5-lifecycle.contract.test.js` (record staging ID) |

## Staging Run Record (To Fill Before 02/01)
- Active Lab ID (synthetic): `<TBD>`
- Expired Lab ID (synthetic): `<TBD>`
- Sanitized screenshots/logs: `<TBD>`
