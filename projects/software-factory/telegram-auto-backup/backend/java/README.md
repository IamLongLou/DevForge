# Java 21 Core Backend (`backend/java`)

> **Trạng thái:** Đã khởi tạo cấu trúc ở Bước 2. Mã nguồn và `pom.xml` dự kiến được bắt đầu trong Giai đoạn 1 (Technical Spike).

## Ngăn xếp công nghệ bắt buộc

- **Java 21** + **Maven**
- **SQLite** (WAL mode)
- **JUnit 5**
- **TDLight Java** (ứng viên MTProto ưu tiên — chờ Spike kiểm chứng ở Giai đoạn 1)
- **JNA** (Windows Credential Manager / DPAPI)

## Trách nhiệm nghiệp vụ

1. Giao tiếp với Electron qua JSON-RPC 2.0 (NDJSON trên `stdin`/`stdout`).
2. Quét thư mục trên nhiều ổ đĩa, áp dụng quy tắc loại trừ, tính SHA-256 streaming và đọc `LastWriteTime`.
3. Quản lý phiên bản bất biến theo nội dung và ngày sửa đổi.
4. Điều phối hàng đợi upload, rate limiter, retry có kiểm soát, tôn trọng `FloodWait` và crash recovery.
5. Giao tiếp Telegram MTProto bằng Bot Authentication (`Bot Token`, `API ID`, `API Hash`, `Group Chat ID`).
6. Khôi phục dữ liệu kèm kiểm tra SHA-256 và bảo vệ chống ghi đè khi chưa xác nhận.
7. Bảo vệ bí mật qua Windows Credential Manager / DPAPI và redact secret khỏi toàn bộ log.
