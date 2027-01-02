# PA6 · Bàn giao Azure và hồ sơ · Nguyễn Minh Tú

Ngày kiểm 28/12/2026 (ICT). Phạm vi [issue #47](https://github.com/AWAD-26-27/awad-leetkob/issues/47). Bản này ghi các lượt đã chạy và điều kiện chốt ứng viên.

## L00 · Yêu cầu hồ sơ và feedback

- [Assignment PA6](https://classroom.google.com/c/ODg2MTU1OTQ4NDc0/a/OTAzMzI3NzE3MjQw/details) và [Form](https://docs.google.com/forms/d/e/1FAIpQLSfcCWXHPk4RDlbgHvlnJNwjlwhbiCm2vqd0oUg3hkcB1G3dYw/viewform) cùng hạn **05/01/2027, 22:00 ICT**. Một thành viên nộp link commit trên Assignment và điền Form. Mốc nội bộ là 20:00. PDF và Form khớp **11 dòng F (60 điểm), 14 dòng W (40 điểm)**. MSSV theo thứ tự 23120101, 23120105, 23120111. Công bố tỷ lệ nhóm đã đồng ý, tổng 100%, và dùng permalink `blob/<commit>/SELF_ASSESSMENT_REPORT.pdf` trong Form.
- Rubric và mẫu PDF đã đối chiếu với Form. Điểm cá nhân dùng `min(100, điểm nhóm × min(1.2, n × phần trăm đóng góp / 100, trần vấn đáp))`. Chênh tối đa 5 điểm phần trăm so với chia đều được tính là chia đều. Trần A/B/C/D/E là 1,2 / 1 / 0,75 / 0,5 / 0. Bản SHA demo có thể mới hơn SHA hồ sơ nếu thông báo các dòng thay đổi đầu buổi.
- [Lịch nhóm](https://docs.google.com/spreadsheets/d/12rfIIA8FndEzRQupboZx9eMEFyUEZDOWvY5PplGLTjA/edit#gid=400&range=A14:E14) ngày 28/12 ghi 09:08 ngày 07/01, MSc. Trần Văn Quý, Meet `to be added`. Vào trước 08:53. Mỗi người dùng máy riêng, cùng SHA, mic/camera, thẻ sinh viên và chia sẻ toàn màn hình khi trình bày. Máy demo mở sẵn admin, hai TA khác lớp, hai sinh viên cùng lớp và `/ops`. Tạo lab và bài nộp demo ngay trong buổi thi. [Thông báo](https://classroom.google.com/c/ODg2MTU1OTQ4NDc0/p/OTAzMzk4OTM2MTUy).
- `PA5.md` tại `b66811a` trỏ đến [video gốc 2:18](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/walkthrough.mp4), đã kiểm HTTP 200 khi không đăng nhập. Form ghi YouTube public/unlisted. Cần URL YouTube của đúng video này hoặc xác nhận giảng viên chấp nhận GitHub Release trước khi nộp Form.

| Feedback | Bằng chứng xử lý | Việc cần kiểm trong PA6 |
| --- | --- | --- |
| PA3 có lỗi provider và hai kết quả ngữ nghĩa thành `unsure`; còn thiếu một dòng C1. | [Luồng PA3](../../PA3.md) và [live eval PA5](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/50515111198#artifacts). | F5–F7, F11. Ghi một lượt qua worker thật với request ID và evidence, đối chiếu đủ C1/C2 ở TA theo submission ID. |
| PA3 cần bằng chứng hành vi cho mạng/PID và thứ tự test/commit. | [PR #44](https://github.com/AWAD-26-27/awad-leetkob/pull/44) và [CI chính xác theo SHA main](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52221120075). | F4 và W1. Dùng thứ tự brief, test, review của thay đổi PA6 khi trình bày. |
| PA4 thiếu bốn ca guardrail và job bắt buộc từng có thể bị skip. | [PR #44](https://github.com/AWAD-26-27/awad-leetkob/pull/44/commits) có bốn commit test riêng. `eval-gate` luôn được tạo cho PR vào `main`. | F7, F10 và W2.1. Mở run đúng SHA và nêu checkout của artifact PR. |
| PA4 yêu cầu lượng hóa mẫu pass và nối các bằng chứng theo lượt. Held-out ghi 1 khấu trừ sai, 47,7% recall và 41% unsure. | [Giải thích mẫu pass và giới hạn](../pa5-feedback-evidence.md#review-effort-and-release-evidence) nêu 2/12 được duyệt và 10 mục ngoài mẫu. | F8, F11. Tách held-out của giảng viên khỏi dev/custom và nối verdict, lý do fallback, queue, Publish bằng cùng ID. |

## L10 · Hai môi trường và đường khôi phục

| Môi trường | Bản chạy | Phạm vi đã kiểm |
| --- | --- | --- |
| [PA5 Azure HTTPS](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/api/version) | `b66811a44e51c1a074670779dab2ed3a3964c60e` | `/api/health` 200, SQLite WAL. Một web và hai worker online. Đọc trạng thái lab chấm bằng SQLite read-only. |
| Staging riêng trên máy Tú `http://127.0.0.1:3086` | Main `9ddc4beec7cb6e8995118b87e0588bbcb95d62e8`, sau đó ứng viên tích hợp `7ae13bee7a40efd7632de880d6f76b14dabcd00c` | DB SQLite tổng hợp, hai lớp, năm vai kiểm bằng session, một password `/ops` riêng. Worker staging dùng Docker và `MODEL_OFF=1`. |

- Dùng `git fetch origin main` và worktree từ `origin/main`. Chuẩn bị bản SQLite backup Azure bằng API backup online. Đã xác nhận `integrity_check = ok`, checksum, SHA và image `sha256:519700c3de56cb0797ba1cfc42b684fc2e9b278a627be80cbb6385aaaedab4c3`. Giữ snapshot, cấu hình và thông tin truy cập ngoài Git; Tú cấp riêng cho nhóm.
- Key từ `marking.env` của PA4 khác key worker Azure theo phép đối chiếu kín. Metadata GitHub chỉ cho tên và thời điểm cập nhật secret, vì vậy vẫn cần đối chiếu ID key với người quản lý CI trước khi thu hồi theo [thông báo lớp](https://classroom.google.com/c/ODg2MTU1OTQ4NDc0/p/OTAzODkwNTQ5Njc0).
- Luồng release dùng [runbook Azure](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/AZURE.md). Khóa SHA đã review, giữ SHA/image trước đó, chờ queue rút rồi tạo snapshot mới ngay trước chuyển bản. Xác nhận backup và quyền cho từng vai, giữ SSH/cấu hình riêng. Khi cần rollback, ưu tiên trả về code/image trước đó và giữ DB nếu schema tương thích. Nếu phải dùng snapshot, bảo toàn DB hiện tại và đối chiếu các ghi nhận sau snapshot trước khi chuyển dữ liệu.

## L13 · Bảng ứng viên và quyết định release

[Minh chứng staging và rollback](../../evidence/pa6/tu-staging.json) cho `7ae13be`: 92 unit, 68 contract, 6 Playwright, 11 ca Docker/worker (9 sandbox, phục hồi worker và replay). Lab 3, bài 3 lặp lại kết quả phiên trước. Bản sao DB staging chạy lại với code `b66811a`, health 200 và trace của bài 3 vẫn mở được.

| Ref | Bằng chứng | Tình trạng |
| --- | --- | --- |
| `b66811a` | [CI PA5](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/50522119174), [Azure](https://leetkob-awad-26-kr.koreacentral.cloudapp.azure.com/api/version) | Tiếp tục phục vụ chấm PA5 đến hết 30/12 lúc 22:00. |
| `9ddc4be` | [CI đúng SHA](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52221120075) và [live eval dispatch đúng SHA](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/52316074099) | Staging lab 2, bài 2 `queued → Accepted` không reload, reload vẫn thấy, job `done` một lần. C1 `pass/hard_rule`, C2 `unsure/model_off`; Publish 409 rồi 200 và sinh viên thấy 10 điểm. `/ops` lần lượt 401, 405 và 200 theo quyền/phương thức, trace từ HTTP đến `save-verdict`. |
| Tường [#49](https://github.com/AWAD-26-27/awad-leetkob/pull/49), [#50](https://github.com/AWAD-26-27/awad-leetkob/pull/50), Nam Anh [#48](https://github.com/AWAD-26-27/awad-leetkob/pull/48) | PR #49 và #50 đã lên main. PR #48 mang replay và tài liệu; nhánh tích hợp riêng ghép #48 và giữ cả hai mục `AI-LOG.md`. | PR #48 đã xanh trên nền cũ. Ứng viên tích hợp cần check và artifact theo ref thực dùng. |

**Quyết định hiện tại của đợt chuẩn bị là chưa chuyển Azure sang PA6.** Trong cửa sổ chấm, chỉ chạy ứng viên trên staging. Sau khi hết cửa sổ, Tú hoặc người giữ quyền release phải duyệt bản SHA cụ thể, backup, model/quota, tài khoản và điều kiện rollback. Ghi người duyệt, giờ và URL trước khi tính W4.2. Sau chuyển bản, đối chiếu HTTPS, health, SHA, năm vai, worker chạy một bài mới và `/ops`; nếu sai SHA, health hay smoke thì dừng chuyển và khôi phục.

## W4.3 · Tự tạo VM Korea Central

Tú xác nhận đã trực tiếp tạo VM Azure ở Korea Central ngày **25/11/2026**. Tú giữ thao tác cấp tài nguyên trong tài khoản của mình để kiểm soát cấu hình và việc sử dụng **100 USD Azure credit** từ GitHub Student Developer Pack.

Ban đầu nhóm dùng East Asia vì cấu hình cần thiết khả dụng tại thời điểm đó. Khi lập kế hoạch duy trì deployment đến hết mốc chấm **30/12** và qua buổi vấn đáp, Tú rà các region có loại VM và lựa chọn ổ đĩa phù hợp để tối ưu chi phí. Tú đã hỏi AI về chi phí East Asia và Korea Central trong quá trình cân nhắc. Metadata của VM đang dùng xác nhận Korea Central, loại máy `Standard_B2ls_v2`, OS disk **30 GB `StandardSSD_LRS`** và không có data disk.

**Phạm vi `Tool: none` là thao tác trực tiếp tạo VM.** Sau khi tạo xong, lúc **18:06 ICT ngày 25/11**, Tú báo đã có VM Korea Central và yêu cầu Codex kết nối. Codex tiếp quản từ SSH, clone repo, cài runtime, triển khai web/worker và chạy kiểm chứng sandbox. [Log bàn giao PA3](https://github.com/AWAD-26-27/awad-leetkob/commit/a5503ad) · [Kết quả trên Korea Central](https://github.com/AWAD-26-27/awad-leetkob/blob/0b5621c712324a45cd239fd5337b536a0a7c1acd/PA3.md#L14-L22) · [Issue #61](https://github.com/AWAD-26-27/awad-leetkob/issues/61).

## L14 · Checklist trước khi nộp

1. Điền điểm F1–F11 và W1.1–W4.3 từ tổng duyệt. Chỉ ghi mức Full khi chạy được bằng backend thật và đúng vai theo rubric. Ghi rõ lượt nào là fixture hoặc live và phần nào sẽ trình bày.
2. Ba người chốt tỷ lệ dựa trên việc đã làm. So PDF với Form theo từng dòng, tổng 60 + 40 và tỷ lệ 100%. Kiểm bản render đủ bốn mục, bảng đọc được, đúng filename tại root.
3. Chốt URL demo công khai và SHA. Mở thử khi đăng xuất URL demo, video và permalink PDF. Một người nộp cả hai nơi và giữ xác nhận giờ nộp cho nhóm.

## L15 · Thứ tự tổng duyệt và phần Tú

| Phút | Người | Trình bày và bằng chứng |
| --- | --- | --- |
| 0–1 | Tú | Mở `/api/version` và `git log -1`. Nêu snapshot/rollback, CI đúng SHA và quyền quyết định release. |
| 1–6 | Tường | Admin và hai TA, tạo lab mới. Hai sinh viên nộp; kiểm polling, reload, quyền lớp khác, pending review, Publish, hai nhánh appeal. Dùng [kịch bản Tường](l15-rehearsal.md); ghi lab, hai bài, hai appeal và kết quả thực tế. |
| 6–8 | Nam Anh | Mở trace của bài vừa nộp. Cho thấy sandbox, hard rule, model và fallback, sau đó CLI/gate và SLO. Dùng [chỉ mục Nam Anh](../pa6-demo.md); ghi trace và provider request ID nếu lượt live thành công. |
| 8–12 | Nhóm | Tường trình bày thay đổi và review. Tú trình bày W2.1/W4.2. Nam Anh trình bày rule, lần CI đỏ và guardrail. Tú trình bày [W4.3](#w43--tự-tạo-vm-korea-central) và mốc bàn giao VM cho Codex. |

- Tú luyện ba commit [09d9539](https://github.com/AWAD-26-27/awad-leetkob/commit/09d9539) (gates đỏ/xanh PA2), [65acd70](https://github.com/AWAD-26-27/awad-leetkob/commit/65acd70) (live eval bắt buộc), [b66811a](https://github.com/AWAD-26-27/awad-leetkob/commit/b66811a) (tích hợp PA5, tag và deploy). PA2 có [CI đỏ](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/42751983807) và [CI xanh](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/42755020550), nhưng nguồn hiện có chỉ xác nhận lỗi đã tồn tại. W2.2 có chuỗi tốt hơn tại [#24](https://github.com/AWAD-26-27/awad-leetkob/pull/24), từ sửa autosave có Codex sang [lint format đỏ](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652212433), rồi [commit sửa](https://github.com/AWAD-26-27/awad-leetkob/commit/e941a94) và [CI xanh](https://github.com/AWAD-26-27/awad-leetkob/actions/runs/45652404260).
- Việc tổng duyệt nhóm vẫn theo hai mốc 03–04/01 và 06/01. Lượt staging ở trên đã kiểm một phần kỹ thuật trước buổi nhóm. L12 tạm hoãn vì chưa có hai lượt staging live cùng quota để so sánh; [số đo PA5](https://github.com/AWAD-26-27/awad-leetkob/releases/download/pa5/RESULT.md) vẫn là mốc lịch sử.
