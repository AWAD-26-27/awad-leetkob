# Incident Post-Mortem: `<Title>`

_(Note: If this was a controlled fault injected to rehearse, state that on line 1.)_

## 1. Summary

2–3 sentences describing what happened, when, and the outcome.

## 2. Impact

- **Who:** `<affected users/roles>`
- **How many:** `<count>`
- **How long:** `<duration>`
- **Wrong marks:** `<Yes/No — details>`

## 3. Timeline (UTC+7)

- `HH:MM` — First sign of issue (`<evidence: log/alert/commit>`)
- `HH:MM` — Detection / Investigation
- `HH:MM` — Mitigation / Fix applied (`<commit/PR>`)
- `HH:MM` — Resolved

## 4. Detection

- **How found:** `<alert / manual / load test>`
- **Time to detect:** `<duration after start>`
- **Would Criterion 3 alert catch it today?** `<Yes/No — why>`

## 5. Root Cause

Mechanism with supporting evidence (logs, traces, code).

## 6. Fix

- Commit/PR: `<link>`
- Verification: `<how you checked it worked>`

## 7. Follow-up

| Action                           | Owner     | Status  | Link     |
| :------------------------------- | :-------- | :------ | :------- |
| `<action 1>`                     | `<owner>` | Done    | `<link>` |
| `<action 2 (changes detection)>` | `<owner>` | Pending | —        |
