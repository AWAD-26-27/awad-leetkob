# PA6 Handoff Drafts — Issue #46 & Issue #47

> All IDs and accounts must be synthetic. Do not paste real credentials, tokens, or student data.

## Draft for Nam Anh — [Issue #46](https://github.com/AWAD-26-27/awad-leetkob/issues/46)
**Deadline:** before `18:00 29/12/2026 (ICT)`

```markdown
Cập nhật handoff trace cho Nam Anh (branch `feat/pa6-tuong`, SHA `78b465e`):

| Case | Lab ID | Submission ID | Run Time (ICT) | Expected State |
| --- | --- | --- | --- | --- |
| Accepted + hard rule | `<TBD staging>` | `<TBD staging>` | `<TBD>` | `AC` / hard-rule deduction recorded |
| Semantic live | `<TBD staging>` | `<TBD staging>` | `<TBD>` | `violation` / `unsure` with exact evidence lines |
| Wrong Answer | `<TBD staging>` | `<TBD staging>` | `<TBD>` | `WA` / counted submission policy verified |

W2.2 (PA3 autosave incident, nếu dùng):
- PR merge: `dd84584` (`fix/pa3-draft-autosave`)
- Test hardening: `4a57bde` (`test(pa3): wait for autosave before submitting in Chromium`)
- Fix: `2674870` (`fix(pa3): render saved draft time without reformatting`)

Mình sẽ cập nhật ID tổng hợp ngay khi ghép run staging với Tú.
```

---

## Draft for Tú — [Issue #47](https://github.com/AWAD-26-27/awad-leetkob/issues/47)
**Deadline:** before `18:00 29/12/2026 (ICT)`

```markdown
Cập nhật bàn giao PA6 từ Tường (phạm vi L01–L04, phần sản phẩm L15):

- **Branch / SHA:** `feat/pa6-tuong` @ `78b465e` (baseline `b66811a`)
- **PR:** `<link PR feat/pa6-tuong -> main>`
- **CI:** `<link GitHub Actions gates + e2e>`
- **Chuỗi commit L04 (W1.1–W1.5, W2.3, W4.1):**
  - Brief: `7195580` (`docs/pa6/l04-handoff-brief.md`)
  - Assistant E2E tests: `67179fb` (`e2e/appeals.spec.js`, `e2e/pa5-criterion2.spec.js`)
  - Review / AI-LOG decision: `78b465e` (`AI-LOG.md`)
- **Bước chạy 5 dòng F1–F3, F8–F9:**
  - L01: `docs/pa6/l01-scenario.md`
  - L02: `docs/pa6/l02-demo-steps.md`
  - L03: `e2e/appeals.spec.js` (role `403`, cross-student `404`, single-POST focus check; chờ run staging để lấy 2 appeal ID accept/reject)
- **Kiểm local hiện tại:** `npm run lint` pass, unit pass, contract `68/68` pass, `npm run e2e` `6/6` pass (Chromium, 14.9s).
- **Còn thiếu / cần retry:** `<ghi rõ sau khi chạy staging — hiện còn chờ staging ID cho L01/L02/L03>`.
```

## L03 · Phúc khảo phía TA · 31/12/2026

[#52](https://github.com/AWAD-26-27/awad-leetkob/issues/52) · [PR #59](https://github.com/AWAD-26-27/awad-leetkob/pull/59) · [Regression trước bản sửa](https://github.com/AWAD-26-27/awad-leetkob/commit/671e8e2)

- Trên `main` `4287d0c`, khi hai đơn cùng chờ, gõ `Keep the deduction` vào đơn #1 chỉ giữ lại `K` ở ô đó. Sau khi nhập ký tự đầu, UI đặt focus vào ô có cùng placeholder của đơn kia.
- Nhánh `fix/pa6-ta-appeal-reason` gán ID theo từng đơn để UI đặt lại focus vào đúng ô. Bài kiểm Chromium gõ từng ký tự vào cả hai ô, giữ lý do riêng và kiểm đúng một POST `200` cho mỗi nút.
- Fixture cục bộ dùng lab #1, bài nộp #1 và đơn #1/#2. Từ chối giữ điểm `6 → 6`, chấp nhận tăng `6 → 8`. TA tải lại vẫn thấy cả hai lý do và API sinh viên trả điểm 8.
- Khi tổng duyệt trên SHA demo, dùng lab tổng hợp có hai khoản trừ đã công bố. Gõ hai lý do trước khi bấm nút, kiểm focus và nội dung ở từng ô, rồi từ chối một đơn và chấp nhận đơn còn lại. Lưu SHA, lab/bài nộp, hai mã đơn và điểm trước/sau để Tú đưa vào biên bản nghiệm thu.

## Nghiệm thu trên bản demo công khai

Lab **#30**, bài **#554** (`Accepted`) và **#555** (`WA`), phúc khảo **#9** bị từ chối và **#10** được chấp nhận. Hai quyết định gửi một lần, dữ liệu còn sau reload. Bản ghi [nghiệm thu Azure](public-demo.md) có đủ năm vai, SHA, trace model thật và permalink eval cho Nam Anh và Tú.
