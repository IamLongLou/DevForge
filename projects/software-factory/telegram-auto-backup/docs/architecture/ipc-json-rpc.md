# Đặc tả giao tiếp Electron ↔ Java bằng JSON-RPC 2.0 (stdin/stdout)

Tài liệu chi tiết cho **Bước 1 — Mục 3**. Xem sơ đồ tuần tự tại `electron-java-ipc.mmd`.

## 1. Quy ước truyền tải (Đóng khung và mã hóa)
- **Giao thức:** JSON-RPC 2.0.
- **Định dạng đường truyền:** **NDJSON** (Newline-Delimited JSON) — mỗi thông điệp là đúng **1 dòng JSON** kết thúc bằng `\n`, mã hóa **UTF-8**.
- **Tách luồng bắt buộc:**
  - `stdin` (Electron → Java): chỉ chứa Request (hoặc Response nếu Java hỏi ngược, hoặc Notification từ Electron).
  - `stdout` (Java → Electron): **CHỈ** chứa các thông điệp JSON-RPC hợp lệ. Tuyệt đối cấm `System.out.println` debug từ bất kỳ thư viện nào (Java cấu hình Logback/SLF4J chỉ ghi ra `stderr` hoặc rolling file; thậm chí redirect `System.out` gốc vào một `PrintStream` riêng cho JSON-RPC writer để tránh thư viện bên thứ 3 làm hỏng luồng NDJSON).
  - `stderr` (Java → Electron): dùng cho startup crash dump hoặc diagnostic log đã redact secret.

## 2. Cấu trúc thông điệp

### 2.1. Yêu cầu (Electron → Java)
```json
{
  "jsonrpc": "2.0",
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "method": "backup.start",
  "params": {
    "watchRootIds": [1, 2],
    "triggerType": "MANUAL"
  }
}
```
- **Request ID:** Chuỗi UUID v4 (hoặc monotonic string dạng `req-0001`). Electron lưu bảng `Map<id, { resolve, reject, timer }>` để khớp Response bất đồng bộ không phụ thuộc thứ tự trả về.

### 2.2. Phản hồi thành công (Java → Electron)
```json
{
  "jsonrpc": "2.0",
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "result": {
    "jobId": 42,
    "status": "RUNNING"
  }
}
```

### 2.3. Phản hồi lỗi (Java → Electron)
```json
{
  "jsonrpc": "2.0",
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "error": {
    "code": -32002,
    "message": "Xác thực Telegram Bot thất bại",
    "data": {
      "domainCode": "TELEGRAM_AUTH_INVALID",
      "retryable": false
    }
  }
}
```

### 2.4. Sự kiện / Thông báo (Java → Electron, KHÔNG có `id`)
Dùng để đẩy trạng thái thời gian thực mà không cần polling:
- `system.ready`: Java đã khởi tạo DB, khôi phục trạng thái crash và sẵn sàng nhận lệnh.
- `task.stateChanged`: thay đổi trạng thái `BackupJob` hoặc `RestoreJob` (`RUNNING`, `PAUSED`, `COMPLETED`, `FAILED`, `INTERRUPTED`).
- `task.progress`: tiến độ xử lý từng file và toàn job.
- `telegram.floodWait`: Telegram yêu cầu chờ `waitSeconds`.
- `restore.conflictPrompt`: thông báo có file trùng tại thư mục đích cần xác nhận từ người dùng (`overwrite`, `rename`, `skip`).
- `log.entry`: đẩy bản ghi log mới nhất lên trang Logs.

### 2.5. Ví dụ sự kiện tiến độ
```json
{
  "jsonrpc": "2.0",
  "method": "task.progress",
  "params": {
    "jobType": "BACKUP",
    "jobId": 42,
    "itemId": 318,
    "fileName": "archive_2026.zip",
    "relativePath": "Projects/archive_2026.zip",
    "phase": "UPLOADING",
    "bytesTransferred": 157286400,
    "totalBytes": 524288000,
    "percentage": 30.0,
    "speedBytesPerSec": 5242880,
    "etaSeconds": 70,
    "completedItems": 12,
    "totalItems": 40
  }
}
```
*Lưu ý hiệu năng:* Java Backend throttle Progress Event tối đa `4–5 lần/giây` (mỗi 200–250ms) hoặc khi chuyển file mới để tránh làm nghẽn Electron IPC và React render.

## 3. Bảng mã lỗi và cách xử lý

| Code | Tên | Ý nghĩa & Cách xử lý |
|---|---|---|
| `-32700` | Parse Error | JSON gửi qua stdin không hợp lệ |
| `-32600` | Invalid Request | Thiếu trường chuẩn JSON-RPC 2.0 |
| `-32601` | Method Not Found | Tên `method` không tồn tại |
| `-32602` | Invalid Params | Tham số đầu vào không hợp lệ (ví dụ đường dẫn rỗng) |
| `-32603` | Internal Error | Lỗi không mong muốn ở backend (log stacktrace đã redact) |
| `-32001` | `TELEGRAM_FLOOD_WAIT` | Telegram trả về `FLOOD_WAIT_X` |
| `-32002` | `TELEGRAM_AUTH_FAILED` | Sai Bot Token / API ID / API Hash hoặc mất quyền Group |
| `-32003` | `FILE_ACCESS_ERROR` | Không đọc được file nguồn (thiếu quyền / đang bị lock) |
| `-32004` | `SHA256_MISMATCH` | File tải về khi Restore không khớp SHA-256 gốc |
| `-32005` | `RESTORE_CONFLICT` | File đích đã tồn tại và chưa được phép ghi đè |
| `-32006` | `FILE_TOO_LARGE` | File vượt giới hạn kích thước cho phép của Telegram Bot MTProto |
| `-32007` | `CREDENTIAL_STORE_ERROR` | Lỗi đọc/ghi Windows Credential Manager / DPAPI |

## 4. Chính sách thời gian chờ (Timeout)
- **Thời gian chờ bắt tay lúc khởi động:** Electron đợi `system.ready` tối đa `15,000 ms`. Nếu quá hạn, đóng process và báo lỗi khởi động backend lên UI.
- **RPC cho lệnh ngắn (CRUD, truy vấn DB, kiểm tra cấu hình):** Timeout `30,000 ms`.
- **RPC cho tác vụ dài (`backup.start`, `restore.start`):** Không chờ đến khi upload xong mới trả Response! RPC trả về `{ jobId, status: "RUNNING" }` trong `< 500 ms`; toàn bộ tiến trình sau đó truyền qua Notification.
- **Tín hiệu kiểm tra còn hoạt động (`system.ping`):** Electron gửi mỗi `30,000 ms` (timeout `5,000 ms`). Nếu mất phản hồi 2 lần liên tiếp (không phải do máy ngủ/hibernation), đánh dấu backend treo và khởi động lại an toàn.

## 5. Khởi động và đóng tiến trình Java
1. **Khởi động:**
   - Electron Main xác định đường dẫn JRE đóng gói (`resources/jre/bin/java.exe` ở production hoặc `JAVA_HOME` khi dev) và `backend.jar`.
   - Spawn với tham số `--ipc=stdio --data-dir="<LOCALAPPDATA>\TelegramAutoBackup"`.
   - Nghe sự kiện `system.ready` trên stdout trước khi cho phép Renderer gửi lệnh nghiệp vụ.
2. **Đóng tiến trình an toàn:**
   - Khi người dùng chọn **Thoát** từ System Tray (hoặc OS shutdown):
     1. Electron gửi `{"jsonrpc":"2.0","id":"shutdown-1","method":"system.shutdown","params":{"timeoutMs":5000}}`.
     2. Java dừng nhận job mới, thông báo worker kết thúc an toàn chunk/transaction hiện tại, đóng SQLite (WAL checkpoint) và TDLib client, trả về `{"ok":true}` rồi `System.exit(0)`.
     3. Nếu sau `6,000 ms` tiến trình Java chưa thoát, Electron gửi tín hiệu terminate (`child.kill()` / `taskkill /T /F` trên Windows đối với PID con) để tránh tiến trình mồ côi giữ lock file DB.
