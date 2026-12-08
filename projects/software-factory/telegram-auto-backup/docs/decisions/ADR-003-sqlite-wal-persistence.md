# ADR-003: Dùng SQLite (WAL Mode) làm cơ sở dữ liệu cục bộ

- **Trạng thái:** ĐỀ XUẤT (chờ Product Owner phê duyệt)
- **Ngày:** 2026-11-29 (cập nhật hiệu chỉnh QA-01)

## Bối cảnh

Ứng dụng desktop chạy cục bộ trên Windows, cần lưu danh mục tệp, lịch sử phiên bản SHA-256, tham chiếu message Telegram, hàng đợi upload bền vững và nhật ký hoạt động; đồng thời phải chịu được tình huống tắt đột ngột.

## Quyết định được đề xuất

Sử dụng SQLite kết nối từ Java 21 (qua `sqlite-jdbc`) với cấu hình bắt buộc:

- `PRAGMA journal_mode = WAL;`
- `PRAGMA synchronous = NORMAL;`
- `PRAGMA foreign_keys = ON;`
- `PRAGMA busy_timeout = 5000;`

## Giới hạn nguyên tử và cơ chế đối soát

- **Khẳng định chính xác:** Giao dịch SQLite chỉ bảo đảm tính nguyên tử bên trong SQLite (đảm bảo `file_versions`, `telegram_message_references` và `backup_items` được ghi nhất quán cùng lúc sau khi đã nhận phản hồi từ Telegram). SQLite không cung cấp giao dịch phân tán xuyên qua Telegram Cloud.
- Nếu ứng dụng bị ngắt giữa lúc Telegram đã nhận tệp thành công và trước khi SQLite `COMMIT`, hệ thống dựa vào `correlation_id` và trạng thái `UPLOAD_UNCONFIRMED` để chạy pha Crash Reconciliation (`getChatHistory` khi khởi động lại), nhằm khôi phục bản ghi DB và tránh upload trùng.

## Hệ quả

- **Tích cực:** Không cần cài DBMS ngoài; giao dịch ACID cục bộ; hỗ trợ đọc đồng thời trong khi đang upload.
- **Đánh đổi:** Chỉ tiến trình Java Backend được quyền mở ghi tệp SQLite; cần module `CrashRecoveryService` đối soát trạng thái chưa xác nhận sau khi tắt đột ngột.
