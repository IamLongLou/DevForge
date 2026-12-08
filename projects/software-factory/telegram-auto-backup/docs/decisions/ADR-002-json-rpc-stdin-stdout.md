# ADR-002: Giao tiếp Electron ↔ Java bằng JSON-RPC 2.0 (NDJSON) qua stdin/stdout

- **Trạng thái:** ĐỀ XUẤT (chờ Product Owner phê duyệt)
- **Ngày:** 2026-11-29

## Bối cảnh

Electron Main cần điều khiển tiến trình Java Backend và nhận tiến độ sao lưu/khôi phục theo thời gian thực trên Windows.

## Các lựa chọn đã cân nhắc

1. **HTTP/WebSocket Server nội bộ (localhost port):** mở TCP port cục bộ, có nguy cơ xung đột cổng, bị Windows Firewall hỏi quyền hoặc bị tiến trình khác trên máy gọi nhầm nếu không có token xác thực.
2. **JSON-RPC 2.0 (NDJSON) qua `stdin`/`stdout` (được chọn trong thiết kế):** tiến trình cha-con giao tiếp trực tiếp qua pipe chuẩn của hệ điều hành.

## Quyết định được đề xuất

Sử dụng JSON-RPC 2.0 dạng NDJSON (UTF-8, mỗi dòng một JSON) trên `stdin`/`stdout`. Tách riêng `stderr` cho diagnostic log. Tác vụ dài trả về `jobId` ngay và đẩy tiến độ qua Notification.

## Hệ quả

- **Tích cực:** Không mở port mạng, không kích hoạt cảnh báo Windows Firewall, tận dụng ranh giới tiến trình tự nhiên (chỉ Electron Main ghi vào `stdin` của Java), và Java tự phát hiện `stdin` EOF để thoát nếu Electron crash.
- **Đánh đổi:** Phải kiểm soát tuyệt đối để không thư viện nào in văn bản thông thường ra `System.out`. Có thể giữ tham chiếu `PrintStream` gốc cho JSON-RPC và chuyển `System.out` mặc định sang `System.err`.
