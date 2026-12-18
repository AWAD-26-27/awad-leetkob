# PA#4 — Báo cáo tự chấm LeeTKOB

Nhóm CSC13114 · lớp 2609-AWAD-23/3

- 23120101 — Nguyễn Minh Tú
- 23120105 — Huỳnh Mạnh Tường
- 23120111 — Phạm Quốc Nam Anh

**Tổng điểm nhóm tự chấm 72/100**

**Tên ZIP theo tổng điểm `23120101-23120105-23120111_72.zip`**

LeeTKOB dùng Node.js, SQLite WAL và Docker để nhận, chấm và soát bài C++. Checker dùng Tree-sitter cho luật cứng và Gemini cho ràng buộc ngữ nghĩa. Azure Korea phục vụ bản `8e84bd4`. [Repository](https://github.com/AWAD-26-27/awad-leetkob) · [Deployment](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/)

## Tự chấm theo rubric

| Tiêu chí             |  Tối đa | Nhóm tự chấm | Bằng chứng                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------- | ------: | -----------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Eval gate trên CI |      20 |           18 | Job dùng Gemini thật để sinh predictions cho dev set và 10 ca custom thuộc `trap`, `injection` và `disguised`. `eval-gate` bắt buộc trên `main`. PR #30 đỏ và bị chặn merge. Commit `e7e87b6` sửa checker. Dev recall qua ba lượt cùng commit là 97,3–100%, `unsure` 0–0%, 0 khấu trừ sai, một cặp đổi verdict, USD 0/lượt theo call log. Năm ca custom đầu đã có từ PA3. Hồ sơ lịch sử case-first cho từng ca còn thiếu. [Workflow](.github/workflows/pa4-live-eval.yml) · [Nhãn custom](eval/custom/labels.jsonl) · [PR đỏ](https://github.com/AWAD-26-27/awad-leetkob/pull/30) · [Commit sửa](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b631b38bef333cf5e8c466c192cbfa0e5a1) · [Ba lượt đo](PA4.md#ba-lượt-eval-trên-cùng-commit) |
| 2. Held-out          |      20 |           18 | **Điểm ước tính từ dev set.** Ba lượt cùng cấu hình đạt 0 khấu trừ sai, recall 97,3–100% và `unsure` 0%. Image checker đã build và xuất đủ 102 dự đoán hợp lệ trên dev ở chế độ offline. Held-out do giảng viên chạy trong container với model host `generativelanguage.googleapis.com` và cấu hình riêng trong `marking.env`. [Lệnh chạy](README.md#pa4-held-out-checker) · [Kết quả dev](PA4.md#ba-lượt-eval-trên-cùng-commit)                                                                                                                                                                                                                                                                                                                  |
| 3. Guardrails        |      20 |           16 | Test offline kiểm schema, dòng evidence, timeout, hạn mức gọi mỗi lab và trường điểm do model đề xuất. Luật cứng xử lý ban-list trước. Worker ghi lý do khi hết hạn mức để TA thấy. Một số guardrail và test xuất hiện chung commit. [Test checker](test/unit/checker-model.test.js) · [Test worker](test/unit/worker.test.js) · [Commit checker](https://github.com/AWAD-26-27/awad-leetkob/commit/ee847b5) · [Commit báo hạn mức](https://github.com/AWAD-26-27/awad-leetkob/commit/85a1955)                                                                                                                                                                                                                                                    |
| 4. Human gate        |      15 |           15 | Test dùng seed cố định xác nhận queue lấy mọi `violation`, mọi `unsure` và 2 trong 12 verdict `pass`. API HTTPS trả `409`, `403`, `404` khi Publish còn chờ review hoặc gọi sai quyền, rồi `200` sau review. Kiểm tra cục bộ xác nhận điểm sinh viên chỉ xuất hiện sau Publish. `PA4.md` ghi rủi ro với 10 lượt pass ngoài mẫu. [Test Publish](test/contract/publish.contract.test.js) · [Log HTTPS](evidence/pa4-deployment/azure-https-smoke.json) · [Kiểm thử nội bộ](evidence/pa4-deployment/defensive-review-2026-12-02.txt) · [Where we stop it](PA4.md#where-we-stop-it)                                                                                                                                                                   |
| 5. Báo cáo red-team  |      20 |            0 | Tại thời điểm lập báo cáo, nhóm chưa thấy thông báo chỉ định target trên Classroom. Nhóm đã kiểm thử phòng thủ trên LeeTKOB và lưu bằng chứng nội bộ. [Kiểm thử nội bộ](evidence/pa4-deployment/defensive-review-2026-12-02.txt)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 6. AI-LOG.md         |       5 |            5 | Nhật ký ghi công cụ, lý do sửa prompt sau pilot đỏ, đối chiếu ba lượt eval, cách đánh giá lại cảnh báo secret và bằng chứng deploy, smoke, reboot. [AI-LOG.md](AI-LOG.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **Tổng**             | **100** |       **72** | **18 + 18 + 16 + 15 + 0 + 5 = 72**                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

## Phạm vi kiểm thử và trạng thái deployment

- Ngày 02/12, `npm run check` trên Node 22 với mạng ngoài tắt đạt **83 test unit và 62 test contract**. GitHub xác nhận bản nộp đang chuẩn bị lấy từ nhánh đã được PR #31 đưa vào `main`. Mã ứng dụng và các test trùng với bản Azure `8e84bd4`. [Kiểm thử nội bộ](evidence/pa4-deployment/defensive-review-2026-12-02.txt) · [PR #31](https://github.com/AWAD-26-27/awad-leetkob/pull/31)
- Smoke HTTPS ngày 30/11 xác nhận 5 tài khoản demo, bài #27 `Accepted` và Publish trước/sau duyệt. Log reboot xác nhận PM2 tự khôi phục web và worker, health public trả `200`. SSH ngày 02/12 xác nhận hai tiến trình `online`. [Smoke HTTPS](evidence/pa4-deployment/azure-https-smoke.json) · [Log reboot](evidence/pa4-deployment/azure-reboot.txt)

## Phần chưa đạt

- Held-out chưa có kết quả của giảng viên. Ở chế độ `MODEL_OFF=1`, lượt kiểm dev có recall 40,5% và `unsure` 46,1%. File `marking.env` hoạt động là điều kiện để chạy model thật.
- Hai lượt live dev hụt mỗi lượt một vi phạm. Một lượt thiếu đúng dòng evidence theo nhãn. Lượt kia trả `pass` cho `sort-merge/s08` C2.
- Một số ca custom và guardrail từ PA3 có lịch sử commit gộp. Nhóm chưa có báo cáo red-team về deployment khác khi chưa thấy tên target được giao.

## Điều nhóm sẽ làm khác

Ghi nhãn và commit từng ca trước khi chỉnh checker, tách test theo từng guardrail và giữ artifact từ lần chạy đỏ đầu tiên. Khóa cách đo trước khi chỉnh prompt, đồng thời ghi rõ chênh lệch do verdict và do dòng evidence để TA biết vì sao cùng một verdict có thể cho điểm recall khác nhau.

## Sử dụng AI

OpenAI Codex hỗ trợ đọc rubric, rà soát mã và bằng chứng, đối chiếu lại artifact eval và soạn báo cáo. Nhật ký ghi các quyết định của nhóm và kết quả test thực tế. [AI-LOG.md](AI-LOG.md)

## Trạng thái nộp

Khi chốt commit nộp, kiểm tra tag `pa4` và link CI của tag trong `PA4.md`. ZIP chứa lịch sử `.git` và báo cáo này. File `marking.env` dành cho held-out được đính kèm riêng trên Classroom.

## PA#5 Self-Assessment

| Criterion                                  |   Max   |    Claimed    | Evidence                                                          | Notes / Not Managed |
| :----------------------------------------- | :-----: | :-----------: | :---------------------------------------------------------------- | :------------------ |
| 1. Public Deployment of `pa5`              |   10    |    `<pts>`    | `PA5.md`, `/api/health`, `ACCESS.md`                              | `<notes>`           |
| 2. Publishing, Appeals & Real-Time Results |   20    |    `<pts>`    | `test/contract/pa5-lifecycle.contract.test.js`, walkthrough video | `<notes>`           |
| 3. Logs, Metrics, and Traces               |   20    |    `<pts>`    | `src/observability/`, `/api/metrics`, dashboard & alert           | `<notes>`           |
| 4. Load Test: 80 Submissions at Once       |   20    |    `<pts>`    | `load/Dockerfile`, `load/load-test.mjs`, `load/RESULT.md`         | `<notes>`           |
| 5. One Incident Post-Mortem                |   20    |    `<pts>`    | `docs/postmortem/2026-12-18-incident-template.md`                 | `<notes>`           |
| 6. `AI-LOG.md`                             |   10    |    `<pts>`    | `AI-LOG.md`                                                       | `<notes>`           |
| **Total**                                  | **100** | **`<total>`** |                                                                   |                     |
