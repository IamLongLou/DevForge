# ADR-004: Chọn TDLight Java (MTProto) làm thư viện Telegram ưu tiên — chờ Spike

- **Trạng thái:** CHỜ XÁC MINH (đợi Technical Spike ở Giai đoạn 1)
- **Ngày:** 2026-11-29 (cập nhật hiệu chỉnh QA-02)

## Bối cảnh

Telegram HTTP Bot API mặc định (`api.telegram.org`) chỉ hỗ trợ upload tối đa 50 MB và download 20 MB, không đáp ứng nhu cầu sao lưu tệp lớn. Hệ thống chỉ dùng Bot Authentication (`Bot Token`, `API ID`, `API Hash`, `Group Chat ID`) và chạy trong Java 21 Backend trên Windows.

## Quyết định được đề xuất

Chọn **TDLight Java** (`it.tdlight:tdlight-java`) làm ứng viên MTProto ưu tiên số 1. Tuy nhiên, chưa chốt vĩnh viễn và chưa khóa version/native classifier cho đến khi hoàn thành Spike kiểm thử thực tế trên Windows x64 + Java 21:

- Xác minh tải native DLL trên Windows x64 và các phụ thuộc VC++ Redistributable.
- Xác minh Bot Authentication không cần số điện thoại/OTP.
- **Đo thực tế giới hạn kích thước tệp** (kiểm thử trên 50 MB, 500 MB và ngưỡng gần 2.000 MB). Không coi 2 GB là giới hạn đã xác minh trước khi test.
- Xác minh quyền `getChatHistory` phục vụ Crash Reconciliation.

Phương án dự phòng nếu TDLight Java thất bại ở Spike: `Telegram Bot API Local Server` (theo tài liệu chính thức hỗ trợ tới 2.000 MB qua HTTP local) kết hợp Java HTTP client.

## Hệ quả

- **Tích cực:** Có khả năng xử lý tệp lớn trực tiếp trong tiến trình Java thông qua TDLib C++ với event tiến độ byte-level (`UpdateFile`).
- **Đánh đổi:** Phụ thuộc native binary Windows; mọi khẳng định về ngưỡng kích thước tối đa đều phải chờ số liệu Spike trong `docs/reports/TEST_REPORT.md`.
