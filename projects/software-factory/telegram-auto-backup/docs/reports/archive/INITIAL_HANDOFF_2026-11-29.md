> HỒ SƠ BÀN GIAO LỊCH SỬ — Không sử dụng tệp này làm trạng thái hoặc chỉ dẫn hiện tại. Tên kho mã, trạng thái nhánh/yêu cầu kéo và đường dẫn bên dưới phản ánh lần bàn giao đầu tiên ngày 2026-11-29. Nguồn trạng thái hiện tại: `projects/telegram-auto-backup/PROJECT_STATE.md`.

# Hồ sơ bàn giao dự án (lịch sử)

## Trạng thái tại thời điểm bàn giao

- **Sản phẩm:** Telegram Auto Backup – Desktop Edition.
- **Kho mã tại thời điểm bàn giao:** IamLongLou/SaoLuuTelegram (tên kho mã cũ trước khi chuyển sang kho tổng Factory).
- **Nhánh ổn định:** main.
- **Kiến trúc mục tiêu:** React + TypeScript + khung ứng dụng Electron trên máy tính + phần xử lý nghiệp vụ Java 21 + SQLite.
- **Telegram:** TDLight Java là ứng viên MTProto; chưa được xác minh thực tế trên Windows x64 + Java 21.
- **Giai đoạn:** Hoàn tất tài liệu/kiến trúc ban đầu và các hiệu chỉnh đánh giá chất lượng; đang chuẩn bị thử nghiệm kỹ thuật chuyên sâu.
- **Hệ thống điều phối AI:** Đã thêm trên nhánh `chore/ai-coordination-system`; yêu cầu kéo ở trạng thái bản nháp số 1 đang chờ Chủ sở hữu sản phẩm xem xét, chưa hợp nhất.

## Những nội dung đã có theo tài liệu trong kho mã

- AI_CONTEXT.md, PROJECT_OVERVIEW.md, ARCHITECTURE.md, ROADMAP.md.
- CURRENT_STATUS.md, TECHNICAL_DECISIONS.md, NEXT_TASK.md, TEST_REPORT.md.
- QA_CORRECTIONS.md.
- Kế hoạch thử nghiệm kỹ thuật chuyên sâu tại docs/development/technical-spike-plan.md.
- Cấu hình Maven khởi đầu tại backend/java/pom.xml (tài liệu này chưa xác nhận đã build thực tế trên Windows).
- Bộ điều phối AI tại `ai-coordination/` (đang chờ hợp nhất yêu cầu kéo số 1).

## Công việc tiếp theo tại thời điểm bàn giao

1. Chủ sở hữu sản phẩm xem xét yêu cầu kéo ở trạng thái bản nháp số 1: https://github.com/IamLongLou/SaoLuuTelegram/pull/1.
2. Nếu nội dung đúng, hợp nhất yêu cầu kéo số 1; nếu chưa, yêu cầu chỉnh sửa trên nhánh riêng.
3. Sau khi hợp nhất, duyệt bắt đầu SPIKE-001 và chuẩn bị môi trường Windows/JDK 21/Maven.
4. Thực hiện từng thử nghiệm chuyên sâu, ghi bằng chứng vào TEST_REPORT.md và cập nhật ADR.
5. Chưa xây đủ giao diện 8 trang hoặc tải tệp lên Telegram thật trước khi các thử nghiệm liên quan được xác minh.

## Mẫu cập nhật bàn giao sau mỗi phiên

- Ngày / AI:
- Mã nhiệm vụ:
- Kho mã/nhánh:
- Mã commit nền:
- Commit mới:
- Tệp đã thêm/sửa:
- Lệnh kiểm thử đã chạy và kết quả:
- Phát hiện còn mở:
- Quyết định cần Chủ sở hữu sản phẩm:
- Nhiệm vụ tiếp theo:

## Bảo mật

Không ghi Bot Token, API Hash, phiên đăng nhập, mật khẩu, thông tin cá nhân hoặc đường dẫn máy cá nhân vào tài liệu bàn giao.
