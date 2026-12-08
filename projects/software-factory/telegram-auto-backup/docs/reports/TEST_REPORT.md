# Báo cáo và theo dõi kiểm thử

Tài liệu này theo dõi kết quả kiểm thử (thử nghiệm kỹ thuật chuyên sâu, JUnit 5, tích hợp, đánh giá bảo mật và kiểm thử đầu cuối) qua từng giai đoạn.

## 1. Tổng hợp trạng thái hiện tại

- **Giai đoạn hiện tại:** Hoàn tất Bước 1, Bước 2, hiệu chỉnh đánh giá chất lượng (`docs/reports/QA_CORRECTIONS.md`) và chuẩn bị kế hoạch thử nghiệm chuyên sâu (`docs/development/technical-spike-plan.md`).
- **Tổng số kiểm thử tự động đã chạy trên Windows x64:** `0` (chưa thực thi thử nghiệm chuyên sâu trên Windows thực tế; không tuyên bố TDLight chạy thành công trên Windows khi chưa kiểm thử).

## 2. Ma trận kiểm chứng kỹ thuật bắt buộc (chưa thực hiện — dự kiến từ Giai đoạn 1)

| Mã | Hạng mục kiểm chứng | Giai đoạn | Công cụ / Môi trường | Trạng thái | Ghi chú |
|---|---|---|---|---|---|
| **SPK-01** | Chạy `mvn test` trên Java 21 (Windows x64) + xác minh tọa độ và DLL gốc của TDLight Java | Giai đoạn 1 (A) | Maven, JDK 21, Windows x64 | **CHƯA KIỂM THỬ** | Chưa khóa phiên bản/bộ phân loại TDLight |
| **SPK-02** | Xác thực Bot + tải lên/tải xuống tệp `> 50 MB` + xác minh `SHA-256` đạt 100% + tắt ứng dụng không làm JNI gặp sự cố | Giai đoạn 1 (B) | TDLight Java + Bot/Nhóm kiểm thử cục bộ | **CHƯA KIỂM THỬ** | Chỉ nạp thông tin bí mật cục bộ, không lưu trong kho mã |
| **SPK-03** | **Đo giới hạn kích thước tệp thực tế của TDLight Bot MTProto** (`50 MB`, `500 MB`, gần `2 GB`) | Giai đoạn 1 (B) | TDLight Java + Windows x64 | **CHƯA KIỂM THỬ** | Bắt buộc để chốt ngưỡng phiên bản đầu tiên (không mặc định 2 GB) |
| **SPK-04** | Kiểm chứng quyền `getChatHistory` của Bot trong Nhóm đối với **đối soát sau sự cố** | Giai đoạn 1 (B) | TDLight Java + Nhóm kiểm thử | **CHƯA KIỂM THỬ** | Xác định ảnh hưởng của Chế độ riêng tư |
| **SPK-05** | Electron khởi chạy/tắt Java qua JSON-RPC bằng `stdin/stdout` (`system.ready`, `system.ping`, `system.shutdown`, hết thời gian chờ, EOF) | Giai đoạn 1 (C) | Electron + Node + Java 21 | **CHƯA KIỂM THỬ** | Kiểm tra không rò rỉ tiến trình mồ côi |
| **SPK-06** | Windows Credential Manager và DPAPI qua JNA dưới quyền **Người dùng tiêu chuẩn** (không phải Quản trị viên) | Giai đoạn 1 (D) | `jna-platform`, Java 21, Windows | **CHƯA KIỂM THỬ** | Kiểm tra cả giới hạn kích thước dữ liệu |
| **UT-01** | Quét tệp + quy tắc loại trừ + đường dẫn dài (trên `260` ký tự) | Giai đoạn 2 | JUnit 5 | **CHƯA TRIỂN KHAI** | Không phụ thuộc Telegram |
| **UT-02** | SHA-256 theo luồng dữ liệu và quản lý phiên bản bất biến theo `LastWriteTime` | Giai đoạn 2 | JUnit 5 | **CHƯA TRIỂN KHAI** | Kiểm thử nhiều phiên bản trong cùng ngày |
| **IT-01** | Đối soát sau sự cố: mô phỏng tắt máy sau khi tải lên hoàn tất nhưng trước khi SQLite xác nhận giao dịch (khớp `correlation_id`, không tải lên trùng) | Giai đoạn 3 | JUnit 5 + SQLite | **CHƯA TRIỂN KHAI** | Kiểm thử cả trường hợp tìm thấy và không tìm thấy tệp trên Telegram |
| **IT-02** | Mô phỏng FloodWait và bộ giới hạn tần suất | Giai đoạn 3 | JUnit 5 + Mock MTProto | **CHƯA TRIỂN KHAI** | Kiểm tra thời gian chờ tăng dần và đếm ngược |
| **IT-03** | Khôi phục với tính toàn vẹn SHA-256 và bảo vệ chống ghi đè ngoài ý muốn | Giai đoạn 3 | JUnit 5 | **CHƯA TRIỂN KHAI** | Kiểm thử mã băm không khớp và xung đột tệp |
| **SEC-01** | Ẩn dữ liệu nhạy cảm trong nhật ký + kiểm tra bí mật trước khi commit | Giai đoạn 2–6 | Kiểm thử tự động / kiểm tra Git diff | **CHƯA TRIỂN KHAI** | Kiểm tra `operation_logs` và `stderr` |
