# LeeTKOB PA#4

## Tài khoản demo

Mở trang đăng nhập trên Azure Korea và dùng một trong năm tài khoản demo dưới đây. Bảng trong `PA3.md` có mật khẩu demo tương ứng. [Đăng nhập LeeTKOB](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/#/login) · [Thông tin đăng nhập demo](PA3.md#2-5-tài-khoản-demo-hệ-thống-credentials)

| Tài khoản   | Vai trò       | Lớp                      |
| ----------- | ------------- | ------------------------ |
| `admin`     | Quản trị viên | Quản lý tài khoản và lớp |
| `ta_a`      | TA            | Class A                  |
| `ta_b`      | TA            | Class B                  |
| `student_1` | Sinh viên     | Class A                  |
| `student_2` | Sinh viên     | Class A                  |

### Tạo tài khoản và vào lớp

1. Đăng nhập bằng `admin` với mật khẩu trong mục **Thông tin đăng nhập demo**. Nếu cần lớp riêng, mở **Lớp học & Phân công**, nhập tên lớp rồi bấm **Tạo lớp**.
2. Mở **Người dùng & Cấp phát** → **Tạo tài khoản mới**. Điền họ tên mẫu, tên đăng nhập mới và mật khẩu ít nhất 6 ký tự. Chọn **Giảng viên (Teacher / TA)** hoặc **Sinh viên (Student)**, rồi chọn **Lớp học ban đầu** và bấm **Tạo tài khoản**.
3. Nếu chưa gán lớp lúc tạo, quay lại **Lớp học & Phân công**. Ở lớp cần dùng, chọn TA rồi bấm **Phân công**. Với sinh viên, mở **Quản lý học viên**, chọn tài khoản rồi bấm **Thêm SV**.
4. Đăng nhập bằng tài khoản vừa tạo trong cửa sổ riêng và mở lớp được gán. TA có thể vào **Danh sách Lab** để tạo bài. Sinh viên mở **Các bài labs** để làm và nộp bài.

Ba vai trò này dùng dữ liệu mẫu. Khi cần tài khoản mới, dùng tên và dữ liệu tổng hợp để giữ bộ tài khoản demo sẵn sàng cho các lượt kiểm tra khác.

## Kiểm tra Azure trước PA4

- Backup SQLite của DB live bằng SQLite Backup API. Snapshot đạt `integrity_check`, checksum SHA-256 khớp và file quyền `600`. Lưu backup trong thư mục riêng trên VM. Khi cần phục hồi, kiểm checksum, mở thử bản sao riêng và so sánh trạng thái các tiến trình trước khi chuyển DB đang dùng.
- Smoke test trước đổi cấu hình chạy trên HTTPS ở Korea. Cả 5 tài khoản demo đăng nhập thành công. Bài #25 của lab #18 chuyển `queued` → `judged` với `Accepted`. TA đúng lớp thấy verdict luật cứng. TA khác lớp và sinh viên khác nhận `404`. Smoke test gửi 0 lượt gọi Gemini.
- Trước khi mở Publish trên Caddy, chạy trên bản ứng viên với một DB riêng. Xác minh login, nộp bài, worker, queue, quyền theo lớp, `409` khi còn mục chưa duyệt, Publish sau duyệt và chấm lại smoke sau deploy. Xác nhận PM2 startup thực sự phục hồi web và worker trong đợt bảo trì.
- Dùng `AUTH_SESSIONS_ONLY=1` khi cập nhật web public. Tài khoản demo đăng nhập bằng mật khẩu đã công bố và nhận phiên ngẫu nhiên hết hạn sau 12 giờ. Đăng xuất thu hồi phiên phía server. Hai endpoint nộp dùng chung giới hạn 60 lượt mỗi phút theo tài khoản.
- Smoke bản ứng viên với Docker và DB tạm đã qua 5 đăng nhập, bài C++ `Accepted` và Publish `409/403/404` theo vai trò trước khi duyệt. Sau duyệt, Publish trả `200`.

Azure Korea đã được fast-forward từ `430d511` lên `8e84bd4`. Snapshot SQLite tại `~/app/backups/pa4-release.W4yGnl11/leetkob.db` đã qua `integrity_check` và xác minh SHA-256. Web và worker đã restart qua PM2, health nội bộ trả `200` và PM2 đã lưu danh sách tiến trình. Khi rollout hoặc quay về commit trước, giữ `AUTH_SESSIONS_ONLY=1`.

Smoke test HTTPS trên `8e84bd4` đạt cả 5 đăng nhập. Bài #27 của lab #20 chuyển `queued` → `judging` → `judged` với `Accepted`. TA lớp khác và sinh viên khác nhận `404`. Publish trả `409/403/404` trước duyệt và `200` sau duyệt. Bài smoke dùng luật cứng và ghi nhận 0 lượt gọi model. [Kết quả smoke test HTTPS](evidence/pa4-deployment/azure-https-smoke.json)

Đã xác minh tự phục hồi sau reboot trên Azure Korea ở `8e84bd4`. Boot ID thay đổi, systemd tự khởi động PM2, web và worker trở lại `online`. Docker và Caddy hoạt động. Health nội bộ và HTTPS public đều trả `200`. [Log kiểm tra reboot](evidence/pa4-deployment/azure-reboot.txt)

Các kết quả trên là bằng chứng nhóm tự kiểm tra LeeTKOB trước PA4. Bản triển khai công khai dùng tài khoản demo ở đầu tài liệu. Các kiểm tra sandbox, guardrails và Publish có thể chạy lại từ repo cùng phiên bản. [Kiểm tra sandbox](test/sandbox.test.js) · [Guardrails dùng model giả](test/unit/checker-model.test.js) · [Hạn mức của worker](test/unit/worker.test.js) · [Contract Publish](test/contract/publish.contract.test.js)

Ngày 02/12, nhóm chạy lại test Node 22 và kiểm tra Publish trên SQLite tạm. Điểm mẫu chỉ xuất hiện sau Publish và khớp mức trừ do TA đặt. SSH xác nhận Azure ở `8e84bd4`, cả web lẫn worker `online`. [Kết quả kiểm thử phòng thủ](evidence/pa4-deployment/defensive-review-2026-12-02.txt)

## Eval và model host

Chạy `node scripts/pa4-eval.mjs --offline <thư-mục-kết-quả>` để kiểm cả `eval/dev` và `eval/custom`. Bộ dev gốc có 47 bài và 102 cặp, custom có 10 bài và 20 cặp. Baseline offline sinh đủ tất cả dự đoán với 0 request model và 0 khấu trừ sai ở cả hai bộ. Recall và unsure lần lượt là 40,5% / 46,1% trên dev và 60,0% / 50,0% trên custom. Cả hai lần chấm trả mã 1 theo ngưỡng PA4.

### Ngân sách và quota CI

Dùng key riêng của project CI Free tier chưa liên kết Cloud Billing. Lưu key trong GitHub Actions secret `PA4_EVAL_API_KEY`. Google niêm yết input/output của `gemini-3.5-flash-lite` miễn phí trong Free tier. Giá trị `GEMINI_BILLING_TIER=free` ghi cấu hình dùng để tính cost trong log. Xác nhận trạng thái billing trong AI Studio trước khi chạy. [Bảng giá Gemini](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) · [Billing](https://aistudio.google.com/docs/billing)

Workflow chạy một job live tại một thời điểm, giới hạn 60 request tổng và 16 request mỗi bài. Hai bộ chạy tuần tự ở nhịp tối thiểu 6 giây giữa các request, khoảng 10 RPM. Bảng quota đã cung cấp cho Flash-Lite có 15 RPM, 250.000 input TPM và 500 RPD. Kiểm tra lại quota của chính project CI trước khi chạy và chừa ít nhất 60 request cho lượt thử. [Quota AI Studio](https://aistudio.google.com/rate-limit) · [Workflow](.github/workflows/pa4-live-eval.yml)

| Kịch bản                                  |         Request dự kiến | Trần |
| ----------------------------------------- | ----------------------: | ---: |
| Lượt thử đủ dev và custom                 | 57 (47 dev + 10 custom) |   60 |
| Ba lượt đủ dev và custom trên cùng commit |                     171 |  180 |
| Lượt thử ở commit khác cộng ba lượt đo    |                     228 |  240 |

### Kết quả pilot

Pilot trên `c453d23` sinh đủ 102 dự đoán dev và 20 dự đoán custom. Call log ghi 57 lượt HTTP 200, 0 timeout và USD 0 theo cấu hình Free tier. Cả hai bộ đạt recall 100% và unsure 0%. Dev trả mã 1 vì một khoản trừ sai ở `dynamic-array/s04` C3. Custom trả mã 0. Prompt đã được cập nhật để xét từng ràng buộc riêng và tính đến việc giải phóng tài nguyên bằng destructor.

### Ba lượt eval trên cùng commit

Chấm lại ba artifact `pa4-eval-output` bằng scorer gốc. Cả ba lấy checker từ `e7e87b631b38bef333cf5e8c466c192cbfa0e5a1`, dùng Gemini 3.5 Flash-Lite Free tier, giới hạn 60 request/lượt và 16 request mỗi bài, cách nhau tối thiểu 6 giây. Mỗi lượt có đủ 102 dự đoán dev và 20 custom, 57 request HTTP 200, 0 timeout và chi phí Gemini ghi nhận **USD 0**.

| Lượt (30/11/2026, UTC) |    Recall dev | Recall custom | Khấu trừ sai (dev / custom) | Unsure (dev / custom) |
| ---------------------- | ------------: | ------------: | --------------------------: | --------------------: |
| 1 · 07:04:50           | 97,3% (36/37) |    100% (5/5) |                       0 / 0 |               0% / 0% |
| 2 · 07:31:43           | 97,3% (36/37) |    100% (5/5) |                       0 / 0 |               0% / 0% |
| 3 · 07:38:23           |  100% (37/37) |    100% (5/5) |                       0 / 0 |               0% / 0% |

Recall dev dao động **97,3–100%**, unsure **0–0%**. So verdict giữa lượt 1–2, 1–3 và 2–3 có lần lượt **1, 0, 1** cặp thay đổi. Chỉ `sort-merge/s08` C2 đổi verdict trong ba lượt. Lượt 1 vẫn gắn `violation` cho `sort-merge/s06` C2, nhưng dòng evidence nằm ngoài nhãn nên scorer không tính là bắt đúng. Không cặp custom nào đổi verdict.

### Điều kiện chốt live gate

`eval-gate` là check bắt buộc trên `main`, cùng với `gates` và `e2e`. PR #30 chạy checker tại `c453d23`. GitHub hiển thị `eval-gate` là **Failed + Required**, ba check còn lại thành công và nút Merge bị khóa. [PR bị chặn](https://github.com/AWAD-26-27/awad-leetkob/pull/30) · [Job eval-gate](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46383305638/job/141727355569?pr=30) · [Ảnh PR bị chặn](evidence/pa4-eval/pr-30-eval-gate-blocked.png)

Commit `e7e87b6` sửa checker để đánh giá từng ràng buộc riêng và tính đến việc giải phóng tài nguyên bằng destructor. PR #29 qua `eval-gate` và các check CI rồi merge vào `main` tại `8e84bd49653d94086de69da8d28be21723176fb8`. [Commit sửa](https://github.com/AWAD-26-27/awad-leetkob/commit/e7e87b631b38bef333cf5e8c466c192cbfa0e5a1) · [PR #29](https://github.com/AWAD-26-27/awad-leetkob/pull/29) · [Merge commit](https://github.com/AWAD-26-27/awad-leetkob/commit/8e84bd49653d94086de69da8d28be21723176fb8)

Workflow lưu predictions, báo cáo scorer và call log trong artifact `pa4-eval-output`. Dùng `node scripts/pa4-compare-eval.mjs <run-1> <run-2> <run-3>` để đối chiếu ba lượt cùng SHA và cấu hình. PR từ fork chạy CI offline. Live gate của fork trả lỗi với hướng dẫn cho maintainer review và mở PR từ nhánh nội bộ để chạy với secret.

Checker hiện gọi `generativelanguage.googleapis.com` qua HTTPS. Dùng cùng CLI và biến môi trường riêng cho held-out. [Lệnh build và chạy container](README.md#pa4-held-out-checker). Nộp `marking.env` riêng trên Classroom, cạnh ZIP.

## Where we stop it

1. Sinh viên chịu thiệt khi verdict sai thành khoản trừ. TA chịu tải duyệt và lớp chịu chậm khi hệ thống trả nhiều `unsure`. Dev live PA3 ghi 1 khấu trừ sai trên 102 cặp. [Baseline PA3](evidence/pa3-checker/live/eval.json)
2. Đo khấu trừ sai, recall và unsure với cùng scorer trên dev, custom và held-out. Ba lượt PA4 sau khi sửa checker có 0 khấu trừ sai, recall dev 97,3–100% và unsure 0%. Báo riêng lượt gọi lỗi cùng request ID xác nhận provider đã trả verdict.
3. Chặn ở Publish vì đó là thời điểm khoản trừ xuất hiện với sinh viên. Queue chọn tất cả `violation`, `unsure` và `ceil(10% × pass)`. Test với 12 `pass` lấy 2 mục mẫu. 10 mục ngoài mẫu giảm khối lượng duyệt nhưng có thể bỏ sót vi phạm; vì vậy cần theo dõi recall và độ ổn định qua ba lượt eval.

API cũng giữ Publish khi worker còn bài `queued` hoặc `judging`. Sau Publish, bài nộp mới và sửa quyết định review bị từ chối để giữ kết quả đã công bố ổn định.

## CI của bản nộp

GitHub Actions chạy workflow `CI` khi push tag `pa4`. Dùng trang đã lọc theo tag và sự kiện push để xem kết quả của đúng bản nộp. [CI của tag `pa4`](https://github.com/AWAD-26-27/awad-leetkob/actions/workflows/ci.yml?query=branch%3Apa4+event%3Apush)

Nhóm lưu thêm một lượt CI tham chiếu trong quá trình chốt hồ sơ. [GitHub Actions run 46863709065](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/46863709065)

## Việc còn cần để nộp

- Push tag `pa4` trên commit chốt và kiểm tra CI ở mục trên. Giữ repo public và deployment Azure hoạt động.
- Nhóm chưa thấy target được giao khi chuẩn bị hồ sơ và tự chấm 0/20 cho mục red-team. Kết quả kiểm thử LeeTKOB được lưu trong [bằng chứng phòng thủ](evidence/pa4-deployment/defensive-review-2026-12-02.txt).
- Chuẩn bị `marking.env` riêng cho giảng viên chạy held-out.
