# Phân tích và đánh giá thư viện Telegram MTProto cho Java

Tài liệu chi tiết cho **Bước 1 — Mục 6** (đã hiệu chỉnh theo phát hiện QA-02).

## 1. Phân biệt ba cơ chế Telegram Bot và giới hạn kích thước tệp

| Cơ chế | Giao thức & Kiến trúc | Giới hạn upload / download | Trạng thái xác minh |
|---|---|---|---|
| **1. Telegram HTTP Bot API mặc định** (`api.telegram.org`) | REST/Multipart HTTPS tới server chuẩn của Telegram | Upload tối đa **50 MB**, download tối đa **20 MB** (giới hạn chính thức) | Đã biết rõ theo tài liệu Telegram — **Không đủ** cho nhu cầu sao lưu tệp lớn |
| **2. Telegram Bot API Local Server** (`telegram-bot-api` C++ binary) | Chạy daemon C++ cục bộ nối MTProto thay mặt Bot, Java gọi HTTP `127.0.0.1` | Theo tài liệu Bot API của Telegram: hỗ trợ upload lên tới **2,000 MB (2 GB)** qua local server | Phương án dự phòng — phức tạp vì Electron phải quản lý 2 tiến trình con (Java + C++ daemon) |
| **3. Telegram MTProto Bot qua TDLight Java** (`it.tdlight:tdlight-java`) | Java wrapper (JNI) bao bọc thư viện C++ **TDLib**, chạy trực tiếp trong tiến trình Java Backend | Theo kiến trúc TDLib/MTProto kỳ vọng hỗ trợ tệp lớn tới ~2 GB cho Bot, **NHƯNG giới hạn thực tế đối với Bot Authentication qua TDLight Java trên Windows x64 CHƯA ĐƯỢC XÁC MINH** | **Ứng viên ưu tiên #1 — Bắt buộc đo kiểm thực tế ở Spike Giai đoạn 1** |

> **Quy tắc nghiêm ngặt:** Không được coi "2 GB" là giới hạn đã xác minh của TDLight Java với Bot Authentication cho đến khi chạy thực tế trên Windows x64 + Java 21 và ghi nhận kết quả vào `docs/reports/TEST_REPORT.md`.

## 2. Đánh giá chi tiết các phương án ứng viên

### Ứng viên số 1 (ưu tiên): **TDLight Java**
- **Ưu điểm dự kiến:**
  - Hỗ trợ **Bot Authentication** (`Bot Token` + `API ID` + `API Hash`) không cần SĐT/OTP.
  - Tái sử dụng engine TDLib C++ xử lý kết nối MTProto, DC migration, upload/download đa phần và event tiến độ byte-level (`UpdateFile`).
  - Cho phép gọi lịch sử chat (`getChatHistory` — nếu Bot có quyền đọc lịch sử Group) phục vụ **Crash Reconciliation**.
- **Rủi ro và điểm CHƯA xác minh (bắt buộc kiểm thử ở Giai đoạn 1):**
  1. Tọa độ Maven + native classifier chính xác cho **Windows x64** (`amd64`) và tương thích JNI với **Java 21**.
  2. Phụ thuộc DLL hệ thống Windows (như Microsoft Visual C++ Redistributable x64, OpenSSL, zlib).
  3. Ngưỡng kích thước tệp tối đa thực tế khi upload/download qua Bot Auth (`> 50 MB`, `500 MB`, gần `2,000 MB`).
  4. Khả năng Bot đọc lịch sử tin nhắn trong Group để đối soát `correlation_id` sau crash.
  5. Tính ổn định khi đóng client (không crash native `EXCEPTION_ACCESS_VIOLATION`).

### Ứng viên số 2 (loại khỏi danh sách): **Pure-Java MTProto cũ (Kotlogram / TelegramApi)**
- Đã ngừng duy trì, lạc hậu về MTProto layer, rủi ro gãy kết nối và lỗi upload file lớn rất cao.

### Ứng viên số 3 (dự phòng): **Telegram Bot API Local Server + Java HTTP Client**
- Chỉ kích hoạt nếu TDLight Java thất bại ở Spike Giai đoạn 1 trên Windows x64 + Java 21.

## 3. Tiêu chí bắt buộc để kiểm chứng ở Giai đoạn 1 (Technical Spike)
1. Xác định chính xác dependency TDLight Java và native Windows x64 từ nguồn chính thức (chưa khóa version/classifier trước khi xác minh).
2. Xác thực Bot thành công bằng `Bot Token`, `API ID`, `API Hash` đọc từ môi trường test cục bộ (không hardcode, không gửi qua chat).
3. Kiểm thử upload và download các mức kích thước tăng dần (`> 50 MB`, `500 MB`, và kiểm tra ngưỡng gần `2 GB`) để **xác lập giới hạn thực tế đã kiểm chứng** và đối chiếu `SHA-256` khớp 100%.
4. Kiểm thử hành vi `getChatHistory` của Bot trong Group cho cơ chế Reconciliation.
5. Xác nhận tắt TDLight client sạch sẽ khi shutdown Java.
