# Bảo vệ thông tin xác thực, an toàn và quản trị rủi ro

Tài liệu chi tiết cho **Bước 1 — Mục 5, 7 & 8** (đã hiệu chỉnh theo QA-01, QA-02, QA-05).

## 1. Bảo vệ thông tin xác thực trên Windows

### 1.1. Danh sách thông tin bí mật cần bảo vệ
- `Bot Token`
- `API ID`
- `API Hash`
- `Group Chat ID`

### 1.2. Kiến trúc lưu trữ an toàn (không yêu cầu quyền Administrator)
- **Nguyên tắc:** Không lưu dữ liệu dạng plaintext trong SQLite, tệp `.json`, `.env` phân phối, biến môi trường toàn cục, log hoặc mã nguồn.
- **Phương án chính — Windows Credential Manager (`WinCred`):**
  - Java Backend dùng **JNA (`net.java.dev.jna:jna-platform`)** gọi `Advapi32` (`CredWriteW`, `CredReadW`, `CredDeleteW`) dưới quyền tài khoản Windows thông thường (Standard User, không cần UAC/Administrator), lưu từng khóa với prefix `TelegramAutoBackup/*`.
- **Phương án bổ trợ/Fallback — Windows DPAPI (`CryptProtectData`):**
  - Nếu máy người dùng có Group Policy hạn chế Credential Manager hoặc dữ liệu vượt giới hạn blob, dùng `Crypt32Util.cryptProtectData()` (scope `CurrentUser`, không cần Admin) mã hóa lưu vào `%LOCALAPPDATA%\TelegramAutoBackup\secrets.dat`.
- **Che thông tin trên giao diện và lọc dữ liệu nhạy cảm khỏi nhật ký:**
  - Giao diện chỉ nhận input mới hoặc hiển thị trạng thái đã cấu hình dạng che giấu (`****89AB`).
  - Bộ lọc Log Redaction trong Java và Electron che mọi chuỗi khớp token (`\d{8,12}:[A-Za-z0-9_-]{30,}`), `api_hash`, `bot_token` bằng `[REDACTED]` trước khi ghi xuống `operation_logs`, file log hoặc `stderr`.

### 1.3. Giới hạn của `.gitignore` và quy trình kiểm tra trước khi commit/push
> **Lưu ý quan trọng:** `.gitignore` **KHÔNG** bảo vệ tuyệt đối mọi bí mật. `.gitignore` không chặn được tệp đã từng `git add` trước đó, không ngăn được bí mật viết nhầm trực tiếp vào source code/test, và không xóa được bí mật đã lọt vào lịch sử Git.

**Quy trình bắt buộc trước mỗi lần `git commit` và `git push`:**
1. Chạy `git status` kiểm tra không có tệp `.db`, `tdlib-db/`, `secrets.dat`, `*.session`, `.env`, `logs/` xuất hiện trong danh sách untracked/staged.
2. Chạy `git diff --cached` rà soát từng dòng thay đổi để bảo đảm không có token, `api_id`, `api_hash`, `chat_id` hay đường dẫn dữ liệu cá nhân thật trong mã nguồn, cấu hình test hoặc tài liệu.
3. Khuyến nghị cài đặt secret scanner cục bộ (`gitleaks` / pre-commit hook) chặn chuỗi dạng Bot Token và high-entropy secret trước khi commit.
4. **Quy trình ứng phó nếu lỡ lộ bí mật:** Thu hồi (`Revoke`) Bot Token ngay lập tức qua `@BotFather` và đổi API/Group test; xóa dữ liệu nhạy cảm khỏi lịch sử Git bằng `git filter-repo` trước khi tiếp tục dùng repository.

### 1.4. Tôn trọng phần mềm diệt virus và Windows Security
- Tuyệt đối không thêm mã vô hiệu hóa hay loại trừ Windows Defender, không dùng kỹ thuật đóng gói/obfuscation đáng ngờ. Khuyến nghị Code Signing khi phát hành.

## 2. Xử lý tệp lớn, hàng đợi, retry, FloodWait và Crash Reconciliation

### 2.1. Giới hạn tính nguyên tử và kịch bản Crash Window
- **Sự thật kiến trúc:** Không tồn tại giao dịch phân tán (2-Phase Commit) xuyên qua Telegram Cloud và SQLite cục bộ. Một `SQLite Transaction` chỉ bảo đảm tính nguyên tử bên trong file DB cục bộ.
- **Kịch bản crash có thể xảy ra:**
  1. Java đang upload file lên Telegram Group và quá trình truyền tải hoàn tất phía Telegram (tin nhắn + file đã tồn tại trên Group).
  2. Máy tính mất điện hoặc tiến trình Java bị ngắt đột ngột **trước khi** Java nhận xong phản hồi `message_id` hoặc **trước khi** SQLite `COMMIT`.
  3. **Hệ quả:** File đã nằm trên Telegram Group nhưng SQLite vẫn ghi nhận item ở trạng thái `UPLOADING` / `UPLOAD_UNCONFIRMED` và chưa có bản ghi trong `telegram_message_references`.
- **Cơ chế Reconciliation & Tránh upload trùng:**
  1. Trước khi upload, item được gán cố định một `correlation_id` (UUID) trong `backup_items` và chuyển trạng thái `UPLOADING`.
  2. Khi gửi lên Telegram Group, Java đính kèm dấu vết đối soát an toàn trong caption (chỉ gồm `correlation_id` và tiền tố SHA-256, không chứa bí mật).
  3. Ngay khi bắt đầu đẩy hoặc nhận tín hiệu đã gửi đi nhưng chưa commit xong, trạng thái là `UPLOAD_UNCONFIRMED`.
  4. Khi khởi động lại sau crash (`CrashRecoveryService`), Java tìm các item kẹt ở `UPLOADING` / `UPLOAD_UNCONFIRMED`:
     - Truy vấn lịch sử tin nhắn gần đây trên Group (`getChatHistory`) trong khoảng thời gian quanh `started_at` của job để tìm `correlation_id`.
     - **Nếu tìm thấy trên Telegram:** Đọc `message_id` / `file_id`, cập nhật `file_versions` + `telegram_message_references` và đánh dấu `UPLOADED` -> **tránh upload trùng lặp**.
     - **Nếu không tìm thấy trên Telegram:** Chuyển lại `QUEUED` để upload lại từ đầu.
     - **Lưu ý phụ thuộc:** Cơ chế đối soát `getChatHistory` phụ thuộc vào việc Bot có quyền đọc lịch sử tin nhắn trong Group (Privacy Mode / quyền Group Admin). Trường hợp Bot bị chặn đọc lịch sử, hệ thống ghi cảnh báo và fallback về `QUEUED` để ưu tiên không mất bản sao lưu.

### 2.2. Streaming SHA-256, Rate Limiter, Retry và FloodWait
- **Streaming SHA-256:** Đọc từng chunk `1 MB`, không nạp toàn bộ file vào heap.
- **Queue & Rate Limiter:** Hàng đợi SQLite + Token Bucket + mặc định 1–2 worker đồng thời.
- **Retry:** Exponential Backoff + Jitter cho lỗi mạng tạm thời; dừng retry với lỗi vĩnh viễn (`FileNotFound`, `AccessDenied`).
- **FloodWait:** Bắt `FLOOD_WAIT_X` -> tạm dừng toàn bộ queue ít nhất `X + 2` giây -> phát `telegram.floodWait` lên UI.

## 3. Ma trận rủi ro kỹ thuật và biện pháp giảm thiểu

| ID | Rủi ro | Mức độ | Biện pháp giảm thiểu |
|---|---|---|---|
| **R-01** | TDLight Java JNI lỗi trên Java 21 / Windows x64 hoặc thiếu VC++ Redist | **Cao** | Bắt buộc kiểm chứng ở Spike Giai đoạn 1; dự phòng `telegram-bot-api` local server. |
| **R-02** | Giới hạn kích thước file thực tế của TDLight Bot MTProto chưa được xác minh (kỳ vọng ~2 GB nhưng có thể khác) | **Cao** | Đo kiểm thực tế các ngưỡng `> 50 MB`, `500 MB`, gần `2 GB` ở Spike Giai đoạn 1; áp dụng ngưỡng đã xác minh vào Validator trước khi chạy Backup. |
| **R-03** | Crash giữa lúc Telegram đã nhận file nhưng SQLite chưa commit | **Cao** | Dùng `correlation_id`, trạng thái `UPLOAD_UNCONFIRMED` và `CrashRecoveryService` đối soát `getChatHistory` tránh upload trùng. |
| **R-04** | Bot không đọc được lịch sử Group (Privacy Mode) làm giảm hiệu quả Reconciliation | **Trung bình** | Kiểm tra quyền Group khi cấu hình Telegram (`telegram.testConnection`) và kiểm chứng trong Spike; fallback an toàn về re-queue. |
| **R-05** | File đang bị khóa bởi ứng dụng Windows khác (`Word`, `Outlook`, `DB`) | **Trung bình** | Retry ngắn hoặc đánh dấu `FAILED_FILE_LOCKED`, không chặn cả job. |
| **R-06** | File bị thay đổi giữa lúc đang hash và lúc upload (TOCTOU) | **Trung bình** | Kiểm tra lại `size` & `LastWriteTime` trước/sau upload; nếu đổi -> tính lại version mới. |
| **R-07** | Đường dẫn Windows `> 260` ký tự (`MAX_PATH`) | **Trung bình** | Dùng Java NIO `Path` và chuẩn hóa đường dẫn dài `\\?`. |
| **R-08** | Lộ bí mật do lỗi thao tác Git (dù đã có `.gitignore`) | **Cao** | Bắt buộc tuân thủ quy trình kiểm tra `git diff --cached` trước commit/push + Log Redaction. |
