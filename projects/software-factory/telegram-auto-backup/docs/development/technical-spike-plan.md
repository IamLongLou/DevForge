# Kế hoạch thực hiện Technical Spike (Giai đoạn 1)

Tài liệu này là kế hoạch thực thi chi tiết cho **Giai đoạn 1 (Technical Spike)** ngay sau khi người dùng phê duyệt Bước 1 & Bước 2 và các điều chỉnh trong `docs/reports/QA_CORRECTIONS.md`.

> **Nguyên tắc an toàn Spike:** Không dùng token thật trong repository; không yêu cầu người dùng dán `Bot Token` hoặc `API Hash` vào khung chat; mọi thông tin test chỉ đọc cục bộ trên máy Windows của người vận hành thông qua biến môi trường tạm thời hoặc file ngoài repository đã bị ignore.

---

## Phần A — Java 21 + Maven và nghiên cứu TDLight Java trên Windows x64

### Mục tiêu
Xác minh khả năng biên dịch, đóng gói và chạy Java 21 với các dependency lõi và xác định tọa độ Maven + native DLL chính xác của TDLight Java trên Windows x64.

### Việc cần thực hiện
1. Kiểm tra `backend/java/pom.xml` tối thiểu trên môi trường Windows x64 có JDK 21 & Maven:
   - Xác minh `mvn test` chạy thông suốt với **JUnit 5**, **SQLite JDBC**, **Jackson** và **JNA**.
2. Nghiên cứu dependency **TDLight Java** từ nguồn chính thức (Maven Central / repository chính thức của TDLight):
   - Xác định `groupId`, `artifactId`, BOM version đang được duy trì.
   - Xác định artifact native tương ứng cho **Windows x64** (`tdlight-natives-windows-amd64` hoặc classifier tương ứng theo phiên bản thực tế — **không đoán hoặc khóa cứng trước khi kiểm tra**).
   - Kiểm tra các DLL hệ thống phụ thuộc (như Microsoft Visual C++ Redistributable 2015–2022 x64, OpenSSL, zlib).
3. Kiểm tra tích hợp với `jlink` (Java 21) để chắc chắn danh sách module JDK cần thiết cho JNI + SQLite + JNA.

### Tiêu chí đạt Phần A
- `mvn test` thành công trên JDK 21 (Windows x64).
- Ghi nhận chính xác tọa độ Maven TDLight Java + native Windows x64 đã kiểm chứng vào `docs/reports/TEST_REPORT.md` và cập nhật `ADR-004`.

---

## Phần B — POC TDLight Java (Bot Auth, upload/download, SHA-256 và đo giới hạn)

### Mục tiêu
Kiểm chứng thực tế TDLight Java với **Bot Authentication** trên Windows x64 + Java 21 (không sử dụng SĐT/OTP) và đo giới hạn kích thước tệp thực tế.

### Các bước kiểm thử
1. **Nạp cấu hình test an toàn:** Đọc `TEST_BOT_TOKEN`, `TEST_API_ID`, `TEST_API_HASH`, `TEST_GROUP_CHAT_ID` từ biến môi trường cục bộ hoặc Windows Credential Manager test trên máy người dùng (tuyệt đối không hardcode vào mã nguồn, không in ra console/log).
2. **POC Bot Authentication:**
   - Khởi tạo `SimpleTelegramClient` với thư mục session tạm (`tmp/tdlib-spike/`, nằm trong `.gitignore`).
   - Xác thực bằng `AuthenticationSupplier.bot(botToken)`.
   - Kiểm tra truy cập `Group Chat ID` đích và kiểm tra xem Bot có đọc được lịch sử tin nhắn gần nhất (`getChatHistory`) để phục vụ cơ chế **Crash Reconciliation** hay không (ghi nhận ảnh hưởng của Group Privacy Mode).
3. **Upload & Download kiểm thử:**
   - Tạo file giả lập cục bộ kích thước tăng dần: `10 MB`, `60 MB` (vượt ngưỡng 50 MB HTTP Bot API), `500 MB`, và kiểm thử gần `2,000 MB` (2 GB) để **đo đạc thực tế giới hạn kích thước của Bot MTProto qua TDLight**.
   - Ghi nhận `message_id`, `file_id`, tốc độ và `UpdateFile` progress events.
   - Download lại file từ Telegram về thư mục tạm và tính **SHA-256** đối chiếu với file nguồn.
4. **Kiểm thử Shutdown JNI:** Đóng TDLight client và kiểm tra không xảy ra lỗi `EXCEPTION_ACCESS_VIOLATION`.

### Tiêu chí đạt Phần B
- Bot Auth thành công không cần SĐT/OTP.
- Upload & Download thành công file `> 50 MB` khớp `SHA-256` 100%.
- Xác định bằng số liệu thực tế giới hạn kích thước file tối đa của TDLight Bot và ghi vào `docs/reports/TEST_REPORT.md`.

---

## Phần C — POC Electron ↔ Java IPC (JSON-RPC 2.0 trên stdin/stdout)

### Mục tiêu
Chứng minh cầu nối Electron Main (TypeScript) điều khiển tiến trình Java 21 ổn định trên Windows, không vỡ framing và không rò rỉ tiến trình con.

### Các bước kiểm thử
1. Java console runner nhận `--ipc=stdio`, redirect `System.out` mặc định sang `System.err` để bảo vệ kênh JSON-RPC `stdout`.
2. Khi khởi động xong, Java xuất thông điệp NDJSON: `{"jsonrpc":"2.0","method":"system.ready","params":{"protocolVersion":"1.0"}}`.
3. Electron Main spawn tiến trình Java, chờ `system.ready` (timeout 15s), sau đó gửi:
   - `system.ping` -> xác minh Response đúng `id` trong `< 1s`.
   - Test request giả lập timeout -> xác minh Electron xử lý reject đúng hạn `30s`.
   - `system.shutdown` -> xác minh Java tự thoát mã `0` trong `< 5s`; kiểm thử trường hợp Java treo không trả lời -> Electron thực thi kill có kiểm soát.
4. Kiểm thử khi Electron bị tắt đột ngột (`stdin` EOF) -> Java tự phát hiện `readLine() == null` và tự thoát sạch.

### Tiêu chí đạt Phần C
- 100% pass các kịch bản handshake, ping, timeout, graceful shutdown và orphan-process prevention.

---

## Phần D — POC bảo mật Windows (Credential Manager và DPAPI)

### Mục tiêu
Xác minh lưu/đọc/xóa thông tin xác thực trên Windows 10/11 **không cần quyền Administrator** và **không làm lộ plaintext**.

### Các bước kiểm thử
1. Dùng Java JNA (`jna-platform`) chạy dưới tài khoản Windows Standard User (không elevate Admin):
   - Test **Windows Credential Manager** (`Advapi32.CredWrite` / `CredRead` / `CredDelete`) với target `TelegramAutoBackup/spike-test`.
   - Test **Windows DPAPI** (`Crypt32Util.cryptProtectData` / `cryptUnprotectData`, scope `CurrentUser`) mã hóa blob JSON và lưu ra file tạm.
2. Kiểm tra hành vi khi dữ liệu vượt giới hạn độ dài credential blob của `CredWriteW` (giới hạn `CRED_MAX_CREDENTIAL_BLOB_SIZE` ~ 2,560 bytes trên Windows — đủ lớn cho từng field riêng lẻ hoặc chọn DPAPI file cho blob tổng hợp).
3. Kiểm tra không có thông báo UAC prompt và không kích hoạt cảnh báo bất thường của Windows Security.

### Tiêu chí đạt Phần D
- Đọc/ghi/xóa thành công dưới user thường, không cần Administrator.
- Quyết định rõ phương án chính + fallback trong `ADR-005`.
