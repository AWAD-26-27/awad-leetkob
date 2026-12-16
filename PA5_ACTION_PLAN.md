# Kế hoạch thực hiện PA5 · 16–18/12/2026

**Mục tiêu nội bộ:** chốt, triển khai và đóng gói PA5 tối 18/12. Hạn Classroom là **22:00 ngày 23/12/2026**. Giữ deployment công khai chạy đúng tag `pa5` trong cửa sổ chấm **24–30/12, đến 22:00 ngày 30/12**. Các mốc dùng giờ Việt Nam (UTC+7).

Nhánh triển khai xuất phát từ `origin/main` đã đồng bộ (`47224eb`). Dùng lại worker SQLite, Docker sandbox, checker và Publish gate của PA4. Azure đã được Tú thiết lập. Tú phụ trách release trên Azure và giữ quyền truy cập SSH cùng secrets hiện có. [Hồ sơ PA4](PA4.md) · [FAQ sản phẩm](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md)

## Ba luồng song song

| Chủ trì | Phạm vi | Đầu ra cần có tối 17/12 |
| --- | --- | --- |
| **Huỳnh Mạnh Tường** | Vòng đời lab, verdict từng test, điểm đã công bố, phúc khảo | PR gồm API, UI, contract và E2E. Hai sinh viên thấy trạng thái cập nhật tự động. TA công bố điểm sau hạn và xử lý phúc khảo. Test bao phủ quyền, thời điểm và lịch sử sửa điểm. |
| **Phạm Quốc Nam Anh** | Logs, trace, dashboard, SLO/alert và post-mortem | PR observability. Một bài nộp có trace từ HTTP đến verdict. Dashboard sẵn sàng lấy số liệu trong lượt tải. Có bằng chứng một lần alert kích hoạt, quyền đọc và bản nháp post-mortem có link nguồn. |
| **Nguyễn Minh Tú** | Load test, release Azure, kiểm thử tích hợp và tổng hợp hồ sơ | PR có load script và Dockerfile, lab thử với 80 tài khoản, endpoint phiên bản, CI cho `pa5` và hướng dẫn deploy/rollback. Đã chạy thử harness trên baseline PA4. |

## Phương án đề xuất để bắt đầu tối 16/12

Ba luồng có thể triển khai theo các mặc định dưới đây. Nếu test cho thấy cần đổi hợp đồng dùng chung, ghi rõ thay đổi trong PR và báo người đang dùng hợp đồng đó.

| Điểm cần chốt | Phương án mặc định |
| --- | --- |
| **Deadline và bài tính điểm · Tường** | Lab PA5 tạo mới có `deadlineAt` theo RFC 3339, chuẩn hóa sang UTC. Chụp `createdAt` ở server khi nhận bài và chấp nhận khi `createdAt < deadlineAt`. Từ mốc đóng lab, lượt nộp trả `409 deadline-passed`. Trước mốc đó, Publish trả `409 deadline-not-reached`. Chọn bài hợp lệ mới nhất theo `createdAt`, rồi `id` nếu trùng timestamp, kể cả `WA`. Lab PA4 thiếu deadline giữ hành vi cũ để các lab đã tạo vẫn dùng được. |
| **Verdict và điểm · Tường** | Giữ polling **3 giây** và `id`, `status`, `judgeVerdict` hiện tại. `GET /api/submissions/{id}` thêm `createdAt`, `judgedAt` và `testVerdicts: [{ ordinal, verdict }]`. Khi biên dịch thành công, chấm từng test theo giới hạn sandbox; verdict chung vẫn lấy lỗi đầu tiên. Với `CE` hoặc lỗi hệ thống ngăn việc chạy tiếp, các test chưa chạy trả `SKIPPED`. Chỉ trả `publishedGrade: { score, deductions }` của bài được tính sau Publish. Mỗi khoản trừ có `deductionId` ổn định, nội dung ràng buộc, mức trừ, bằng chứng và lý do. |
| **Phúc khảo · Tường** | `POST /api/submissions/{id}/appeals` nhận `{ deductionId, reason }`. `GET /api/labs/{labId}/appeals` là hàng chờ của TA đúng lớp. `POST /api/appeals/{id}/decision` nhận `{ outcome, reason }` với `outcome` là `accepted` hoặc `rejected`; sinh viên đọc trạng thái và lý do từ khoản trừ. Một đơn mỗi khoản trừ, trong 7 ngày sau Publish. Trả `404` khi bài/đơn thuộc người hoặc lớp khác, `409` cho sai thời điểm hoặc trùng đơn. Khi chấp nhận, cập nhật điểm và ghi điểm trước/sau, người quyết định, thời gian và lý do trong cùng giao dịch. Demo bằng `sort-merge/s01` đúng và `s04` có hai khoản trừ, bác một đơn và chấp nhận đơn còn lại. |
| **Telemetry · Nam Anh** | Mỗi bài có `traceId` do server tạo, truyền từ HTTP qua job SQLite đến worker. Dùng `submissionId` để tra ngược. Web và worker phát JSONL, dashboard `/ops` đọc log và tổng hợp queue/model từ SQLite trên Azure hiện tại. Mỗi span có `spanId`, `parentSpanId`, tên bước và `durationMs`. Quyền đọc `/ops` dùng tài khoản chấm riêng qua HTTPS. Tái dùng `llm_call_logs` để lấy số lượt, latency, lỗi, timeout, token và chi phí. Giữ credentials, prompt và dữ liệu nhận dạng ngoài log và trace. |
| **SLO và alert · Nam Anh** | Mục tiêu **95% bài đã nhận có verdict trong 60 giây** từ `createdAt` đến `judgedAt`. Tính mỗi phút trên cửa sổ 15 phút cho các bài đã có ít nhất 60 giây để chấm. Bài còn chờ quá 60 giây hoặc kết thúc với `SystemError` tính là trượt. Alert khi dưới 95% trong hai lần đo liên tiếp và có dữ liệu. Trên staging, giữ worker tạm dừng đủ để ghi một lần alert rồi phục hồi worker và lưu log cùng thời gian. Post-mortem chọn pilot PA4 ngày 30/11 và PR #30. |
| **Load test · Tú** | Docker harness dùng `BASE_URL`, `LOAD_LAB_ID`, `LOAD_ACCOUNTS_JSON`. Dùng một lab `sort-merge` riêng với một luật cứng và một ràng buộc model, 80 tài khoản tổng hợp, mỗi người nộp `s01` đúng một lần. Đăng nhập trước khi đồng loạt gửi, giữ sandbox và hạn mức model hiện hành. `/api/login` hiện giới hạn 10 lượt/IP/phút; đề xuất giữ ngưỡng 10 **lượt thất bại**/IP/phút và đặt trần tổng 100 lượt/IP/phút để một container chuẩn bị được 80 phiên hợp lệ trong thời gian chấm. Ghi p50/p95 gửi→verdict ở client và latency `createdAt`→`judgedAt` ở server, cùng số nhận bài, verdict, lỗi, trùng, lúc queue rút hết và chi phí. |
| **Release · Tú** | Giữ Azure Korea, PM2, Caddy và SQLite. `GET /api/version` trả `{ commit }` từ `APP_COMMIT_SHA` đặt bằng `git rev-parse HEAD` lúc deploy. CI chạy khi push tag `pa5`. Backup SQLite trước migration, lưu SHA bản trước và diễn tập rollback trên DB thử. Tú giữ SSH/secrets, chuẩn bị tài khoản chấm và quyền đọc trong `ACCESS.md` được ignore, rồi tổng hợp hồ sơ. |

**Ranh giới sửa file.** Tường sở hữu thay đổi nghiệp vụ judge và cách lưu verdict trong worker. Nam Anh viết module telemetry và fixture độc lập; Tường nối các hook khi ghép `src/worker.js`. Tú sở hữu cấu hình release, route version và thay đổi limiter cho luồng tải; Tú ghép các đăng ký route ở `src/backend/app.js`. Mỗi người bàn giao link PR, test và mục `AI-LOG.md` của mình.

## Mốc tích hợp và phát hành

| Mốc | Đầu ra để chuyển bước |
| --- | --- |
| **Tối 16/12** | Ba luồng bắt đầu trên các nhánh riêng theo hợp đồng mặc định ở trên. Tú thử luồng đăng nhập, nộp và poll bằng một nhóm tài khoản nhỏ. |
| **Tối 17/12** | Ghép bản ứng viên. Chạy walkthrough nghiệp vụ và lượt tải 80 bài đầu tiên khi dashboard đang thu số liệu. Lưu output, ảnh dashboard, SHA và điểm nghẽn quan sát được. Chốt các lỗi cần sửa sáng 18/12. |
| **Sáng và chiều 18/12** | Sửa lỗi chặn walkthrough và điểm nghẽn đã đo. Chạy lại các gate và load test. Lưu `load/RESULT.md` với SHA thực sự được đo, số liệu và link commit sửa. Nếu commit chốt có thay đổi mã thực thi hoặc cấu hình ảnh hưởng đến tải sau lượt đo, đo lại trên ứng viên đó. |
| **Tối 18/12** | Tú chốt tag `pa5`, push và deploy. Kiểm `/api/version` khớp SHA, chạy smoke bằng tài khoản chấm và quay walkthrough liên tục tối đa 10 phút sau khi tag. Kiểm ZIP và hồ sơ nộp. |

## Tiêu chí chốt

- [ ] Walkthrough có một lab với luật cứng và ràng buộc ngữ nghĩa, hai sinh viên, trạng thái tự cập nhật, Publish đúng điều kiện, điểm và khoản trừ đã công bố, phúc khảo trước Publish và của người khác bị từ chối, cả nhánh bác và chấp nhận. Mỗi khoản trừ chỉ có một lần phúc khảo. [FAQ-02](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-02) · [FAQ-08](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-08) · [FAQ-12–14](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md#faq-12)
- [ ] Giảng viên dùng tài khoản chỉ đọc để tra một `submissionId` qua log, trace và dashboard. Dashboard có request/errors, độ sâu và tuổi queue, thời gian chấm, model calls/latency/errors/timeouts, tỷ lệ `unsure` và chi phí so với hạn mức. Có SLO và bằng chứng alert thực sự kích hoạt.
- [ ] Harness gửi từ 80 tài khoản khác nhau vào một lab trong 10 giây bằng một container chỉ cần mạng và cấu hình qua biến môi trường. Mục tiêu 80/80 có verdict cuối trong 15 phút, không trùng, không `5xx`, Docker sandbox và hạn mức model hoạt động. Báo đúng kết quả nhận bài, verdict, lỗi, trùng, p50/p95, drain time và chi phí model.
- [ ] Có `docs/postmortem/<YYYY-MM-DD>-<slug>.md`, `PA5.md`, `load/RESULT.md`, cập nhật `AI-LOG.md` và `SELF_ASSESSMENT_REPORT.md` đủ sáu tiêu chí. `PA5.md` link URL HTTPS/version, deploy/rollback và cấu hình theo môi trường, FAQ, dashboard, SLO/alert, lệnh tải/kết quả, post-mortem và video.
- [ ] Tag `pa5` đã push, deployment hiển thị đúng SHA, video quay sau khi tag trên URL public. ZIP `23120101-23120105-23120111_<tổng-tự-chấm>.zip` chứa `.git` và `ACCESS.md`. Một thành viên nộp bằng tài khoản trường.

Nếu một mục chưa đạt vào tối 18/12, ghi kết quả thật và người xử lý trong hồ sơ. Ưu tiên walkthrough, dữ liệu đo tải, trace/alert và khả năng chấm. Hoãn chỉnh giao diện, đổi stack và tối ưu chưa có số đo.
