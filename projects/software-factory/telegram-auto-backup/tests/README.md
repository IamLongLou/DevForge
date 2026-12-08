# Kế hoạch kiểm thử (`tests/`)

Thư mục này chứa các kịch bản kiểm thử tích hợp liên tầng (Electron ↔ Java IPC) và kiểm thử đầu cuối (E2E) trong Giai đoạn 3–6, bổ sung cho bộ kiểm thử đơn vị JUnit 5 tại `backend/java/src/test/java/`.

## Các nhóm kịch bản kiểm thử dự kiến

1. **Kiểm thử giao ước IPC:** kiểm tra định dạng NDJSON trên `stdin`/`stdout`, thời gian chờ, mã lỗi và tắt ứng dụng sạch sẽ.
2. **Kiểm thử đầu cuối sao lưu và quản lý phiên bản:** sao lưu lần đầu, bỏ qua tệp không đổi, tạo phiên bản mới khi nội dung thay đổi và xử lý nhiều phiên bản trong cùng ngày.
3. **Kiểm thử khôi phục sau sự cố:** ngắt đột ngột tiến trình Java khi đang tải lên và kiểm tra khả năng khôi phục hàng đợi từ SQLite.
4. **Kiểm thử tính toàn vẹn khi khôi phục:** kiểm tra đối chiếu SHA-256 trước khi commit và hộp thoại xác nhận ghi đè.
5. **Kiểm thử bảo mật và ẩn dữ liệu nhạy cảm:** xác nhận Bot Token hoặc API Hash không xuất hiện trong `operation_logs`, `stderr` hoặc tệp cơ sở dữ liệu dạng văn bản thuần.
