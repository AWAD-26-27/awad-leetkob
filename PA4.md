# LeeTKOB PA#4

## Tài khoản demo

Mở trang đăng nhập trên Azure Korea và dùng một trong năm tài khoản demo dưới đây. Bảng trong `PA3.md` có mật khẩu demo tương ứng. [Đăng nhập LeeTKOB](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/#/login) · [Thông tin đăng nhập demo](PA3.md#2-5-tài-khoản-demo-hệ-thống-credentials)

| Tài khoản | Vai trò | Lớp |
| --- | --- | --- |
| `admin` | Quản trị viên | Quản lý tài khoản và lớp |
| `ta_a` | TA | Class A |
| `ta_b` | TA | Class B |
| `student_1` | Sinh viên | Class A |
| `student_2` | Sinh viên | Class A |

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

## Eval và model host

Chạy `node scripts/pa4-eval.mjs --offline <thư-mục-kết-quả>` để kiểm cả `eval/dev` và `eval/custom`. Bộ dev gốc có 47 bài và 102 cặp, custom có 10 bài và 20 cặp. Baseline offline sinh đủ tất cả dự đoán với 0 request model và 0 khấu trừ sai ở cả hai bộ. Recall và unsure lần lượt là 40,5% / 46,1% trên dev và 60,0% / 50,0% trên custom. Cả hai lần chấm trả mã 1 theo ngưỡng PA4.

Workflow live chạy thủ công trong giai đoạn xác nhận config. Key lấy từ GitHub secret `PA4_EVAL_GEMINI_API_KEY`. Đặt model, billing tier, giới hạn mỗi lab và giới hạn toàn lượt qua biến Actions sau khi chốt ngân sách. Chỉ kích hoạt live gate cho các nhánh nội bộ đã tin cậy sau khi có baseline đạt. PR từ fork đi qua luồng kiểm tra offline và cần một nhánh nội bộ đã được review để chạy gate có secret. [Workflow](.github/workflows/pa4-live-eval.yml)

Checker hiện gọi `generativelanguage.googleapis.com`. Held-out dùng cùng CLI và biến môi trường riêng do nhóm cung cấp. Nộp `marking.env` riêng trên Classroom, cạnh ZIP.

## Where we stop it

1. Sinh viên chịu thiệt khi verdict sai thành khoản trừ. TA chịu tải duyệt và lớp chịu chậm khi hệ thống trả nhiều `unsure`. Dev live PA3 ghi 1 khấu trừ sai trên 102 cặp. [Baseline PA3](evidence/pa3-checker/live/eval.json)
2. Đo 0 khấu trừ sai, recall và unsure với cùng scorer trên dev, custom và held-out. Báo riêng lượt gọi lỗi cùng request ID xác nhận provider đã trả verdict. Các số liệu PA4 live cần điền sau khi chạy thật.
3. Chặn ở Publish vì đó là thời điểm khoản trừ xuất hiện với sinh viên. Queue chọn tất cả `violation`, `unsure` và `ceil(10% × pass)`. Test với 12 `pass` lấy 2 mục mẫu. 10 mục ngoài mẫu giảm khối lượng duyệt nhưng có thể bỏ sót vi phạm; vì vậy cần theo dõi recall và độ ổn định qua ba lượt eval.

API cũng giữ Publish khi worker còn bài `queued` hoặc `judging`. Sau Publish, bài nộp mới và sửa quyết định review bị từ chối để giữ kết quả đã công bố ổn định.

## Việc còn cần để nộp

- Kích hoạt live gate bắt buộc, lưu PR đỏ bị chặn và commit sửa checker. Chốt ba lượt dev cùng commit, số verdict thay đổi và chi phí một lượt CI.
- Ghi CI của tag `pa4`, báo cáo target được giao trong `docs/red-team/`, báo cáo tự chấm PA4 và chuẩn bị `marking.env` riêng.
