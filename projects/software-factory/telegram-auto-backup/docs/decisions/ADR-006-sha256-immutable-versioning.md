# ADR-006: Quản lý phiên bản bất biến bằng SHA-256 và LastWriteTime

- **Trạng thái:** ĐỀ XUẤT (chờ Product Owner phê duyệt)
- **Ngày:** 2026-11-29

## Bối cảnh

Người dùng yêu cầu: không upload lại tệp không thay đổi, giữ nguyên tệp gốc trên máy, tạo phiên bản mới khi nội dung thay đổi mà không ghi đè bản cũ, dùng `LastWriteTime` xác định ngày phiên bản, phân biệt nhiều phiên bản trong cùng ngày bằng hậu tố số và không tự động xóa phiên bản cũ.

## Quyết định được đề xuất

1. Nhận diện thay đổi bằng SHA-256 tính theo từng chunk 1 MB (không chỉ dựa vào timestamp vì timestamp có thể đổi giả hoặc giữ nguyên).
2. Chỉ upload khi tệp mới hoặc `sha256` khác với `latest_version_id` hiện tại của tệp đó.
3. Mỗi phiên bản mới nhận `version_date = YYYY-MM-DD` trích từ `LastWriteTime` của tệp nguồn, kèm `daily_sequence` tăng dần (`1, 2, 3...`), tạo nhãn `YYYY-MM-DD` (nếu `daily_sequence = 1`) hoặc `YYYY-MM-DD_v2`, `YYYY-MM-DD_v3`.
4. Cấm mọi thao tác tự động xóa bản sao lưu cũ trên cả SQLite và Telegram Group.

## Hệ quả

- **Tích cực:** Bảo toàn lịch sử phiên bản, tiết kiệm băng thông nhờ deduplication theo nội dung thực, tránh trùng tên phiên bản khi tệp sửa nhiều lần trong ngày.
- **Đánh đổi:** Dung lượng lưu trữ trên Telegram Group tăng theo số lần tệp thực sự thay đổi nội dung, phù hợp mục tiêu giữ toàn bộ lịch sử.
