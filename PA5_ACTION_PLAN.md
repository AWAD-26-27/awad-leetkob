# Kế hoạch thực hiện PA5 · 16–18/12/2026

**Mục tiêu nội bộ:** chốt, triển khai và đóng gói PA5 tối 18/12. Hạn Classroom là **22:00 ngày 23/12/2026**. Giữ deployment công khai chạy đúng tag `pa5` trong cửa sổ chấm **24–30/12, đến 22:00 ngày 30/12**. Các mốc dùng giờ Việt Nam (UTC+7).

Nhánh triển khai xuất phát từ `origin/main` đã đồng bộ (`47224eb`). Dùng lại worker SQLite, Docker sandbox, checker và Publish gate của PA4. Azure đã được Tú thiết lập. Tú phụ trách release trên Azure và giữ quyền truy cập SSH cùng secrets hiện có. [Hồ sơ PA4](PA4.md) · [FAQ sản phẩm](https://github.com/tkob-team/LeeTKOB-FAQ/blob/main/FAQ.md)

## Ba luồng song song

| Chủ trì | Phạm vi | Đầu ra cần có tối 17/12 |
| --- | --- | --- |
| **Huỳnh Mạnh Tường** | Vòng đời lab, verdict từng test, điểm đã công bố, phúc khảo | PR gồm API, UI, contract và E2E. Hai sinh viên thấy trạng thái cập nhật tự động. TA công bố điểm sau hạn và xử lý phúc khảo. Test bao phủ quyền, thời điểm và lịch sử sửa điểm. |
| **Phạm Quốc Nam Anh** | Logs, trace, dashboard, SLO/alert và post-mortem | PR observability. Một bài nộp có trace từ HTTP đến verdict. Dashboard sẵn sàng lấy số liệu trong lượt tải. Có bằng chứng một lần alert kích hoạt, quyền đọc và bản nháp post-mortem có link nguồn. |
| **Nguyễn Minh Tú** | Load test, release Azure, kiểm thử tích hợp và tổng hợp hồ sơ | PR có load script và Dockerfile, lab thử với 80 tài khoản, endpoint phiên bản, CI cho `pa5` và hướng dẫn deploy/rollback. Đã chạy thử harness trên baseline PA4. |

## Chốt tối 16/12 để ba luồng bắt đầu độc lập

| Điểm bàn giao | Quyết định và cách phối hợp |
| --- | --- |
| **Kết quả chấm và dữ liệu sinh viên** | Tường chốt hợp đồng API. Giữ `id`, `status` và `judgeVerdict` hiện tại, bổ sung verdict từng test theo thứ tự và biểu diễn rõ các test chưa chạy nếu có. API sinh viên giữ kín input/output. UI tiếp tục dùng polling. Nam Anh dựa vào ID và trạng thái hiện tại để viết telemetry với fixture. |
| **Mốc đo dùng chung** | Dùng `submissionId` để tra log, trace và kết quả tải. Tách thời gian từ lúc gửi request đến verdict ở client khỏi thời gian từ lúc server nhận bài đến khi lưu verdict. Cùng dùng `createdAt` và `judgedAt` cho số đo phía server. Báo riêng thời điểm API xác nhận nhận bài, verdict cuối và thời gian rút hết queue. |
| **Điểm giao giữa các PR** | Tường phụ trách nghiệp vụ labs/submissions/grades/appeals và chốt kiểu dữ liệu judge. Nam Anh phụ trách mã telemetry và dashboard. Tú phụ trách load harness, phiên bản và release config. Báo nhau trước khi sửa cùng migration, `src/worker.js` hoặc `src/backend/app.js`. Viết module và fixture riêng trước, sau đó giữ một lượt nối các điểm tích hợp đã thống nhất. |
| **Bằng chứng và tài khoản** | Mỗi người ghi phần `AI-LOG.md` của mình và bàn giao link PR, test, log, ảnh hoặc số liệu đã chạy. Dùng tài khoản tổng hợp. Tú chuẩn bị tài khoản chấm và quyền đọc observability trong `ACCESS.md`; file nằm trong ZIP và được ignore trong Git. |

## Mốc tích hợp và phát hành

| Mốc | Đầu ra để chuyển bước |
| --- | --- |
| **Tối 16/12** | Chốt API và điểm nối ở trên. Ba luồng làm trên các nhánh riêng. Tú thử luồng đăng nhập, nộp và poll bằng một nhóm tài khoản nhỏ. |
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
