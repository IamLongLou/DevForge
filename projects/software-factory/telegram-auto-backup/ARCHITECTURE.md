# Kiến trúc Telegram Auto Backup — Desktop Edition

**Trạng thái:** Kiến trúc mục tiêu đã hiệu chỉnh QA; implementation/Windows Spike chưa xác minh đầy đủ. Chi tiết: `docs/architecture/`, `docs/database/`, [QA Corrections](docs/reports/QA_CORRECTIONS.md).

## 1. Ba tầng và Single Source of Truth

| Thành phần | Vị trí chuẩn | Công nghệ | Trách nhiệm | Ranh giới |
|---|---|---|---|---|
| React Renderer | `apps/desktop/renderer/` | React, TypeScript, Vite, Tailwind, shadcn/ui, Lucide | 8 UI screens, state, progress/logs, `window.backupApi` | Không Node fs/child_process, secret, Telegram/SQLite |
| Electron Preload | `apps/desktop/electron/preload/` | TypeScript, contextBridge, ipcRenderer | Typed API `invoke/onEvent` | Không business logic/token/Java stdout trực tiếp |
| Electron Main | `apps/desktop/electron/main/` | Electron, TypeScript, Electron Builder | Window, Tray, notifications, folder dialog, Java lifecycle, JSON-RPC bridge | Không scan/hash/upload/SQLite |
| Java Core | `backend/java/` | Java 21, Maven, SQLite JDBC, JNA, JUnit 5, TDLight (chờ Spike) | Nghiệp vụ, versioning, queue, Telegram, restore, persistence, credential security | Không GUI riêng hoặc log secret |

**UI production chỉ ở `apps/desktop/renderer/`.** Root `src/` chỉ là AI Studio scaffold, không tạo frontend thứ hai. Loại `@google/genai`, `express`, `dotenv`, `GEMINI_API_KEY`, `APP_URL` khỏi package desktop.

## 2. Java Backend — domain/modules

| Module | Trách nhiệm |
|---|---|
| `ipc` | JSON-RPC 2.0 NDJSON qua stdin/stdout; command router và event emitter |
| `config/security` | Settings; Bot Token/API ID/API Hash/Group ID qua Windows Credential Manager/DPAPI |
| `scanner` | Multi-drive recursive scan, long paths (`\\?\`), exclusions, LastWriteTime, SHA-256 streaming 1 MB |
| `versioning` | So SHA-256; SKIPPED hoặc tạo FileVersion theo LastWriteTime + sequence cùng ngày |
| `queue/backup` | BackupJob/Item trong SQLite, priority queue, concurrency, retry, Crash Reconciliation |
| `telegram` | MTProto Bot Auth, upload/download, FloodWait, history lookup sau crash |
| `restore` | Restore theo version qua `.tmp`, SHA-256 verify, xác nhận overwrite |
| `persistence` | SQLite WAL, busy_timeout, schema migration, DAO/repository |
| `logging` | operation_logs và rotating logs; redact secret |

## 3. Sơ đồ

~~~mermaid
flowchart TB
  UI["React Renderer"] <--> PRE["Electron Preload"]
  PRE <--> MAIN["Electron Main"]
  MAIN <-->|"JSON-RPC NDJSON"| RPC["Java 21 IPC"]
  RPC --> SCAN["Scanner + SHA-256"]
  SCAN --> VER["Versioning / Dedup"]
  RPC --> QUEUE["Backup Queue / Retry"]
  RPC --> RESTORE["Restore + Verify"]
  RPC --> SEC["Win Credential / DPAPI"]
  VER <--> DB[("SQLite WAL")]
  QUEUE <--> DB
  RESTORE <--> DB
  QUEUE <--> TG["Telegram MTProto Bot"]
  RESTORE <--> TG
  SEC --> TG
  SCAN <--> FS[("Windows Filesystem")]
  RESTORE <--> FS
~~~

Bản độc lập: `docs/architecture/system-architecture.mmd`.

## 4. Electron ↔ Java IPC

- **Transport:** UTF-8 NDJSON; mỗi dòng một JSON object + `\n`.
- **stdout:** chỉ JSON-RPC; **stderr:** diagnostics đã redact.
- **Startup:** Electron chạy Java `--ipc=stdio`, chờ `system.ready` tối đa 15 giây.
- **Shutdown:** gửi `system.shutdown` (5 giây) trước terminate fallback.

Contract chi tiết: [ipc-json-rpc.md](docs/architecture/ipc-json-rpc.md) và `docs/architecture/electron-java-ipc.mmd`.

## 5. Upload, limits và Crash Reconciliation

**Không có transaction nguyên tử xuyên Telegram và SQLite.** SQLite transaction chỉ bảo đảm atomicity nội bộ; crash có thể xảy ra sau khi Telegram nhận file nhưng trước khi DB commit.

- **Hashing:** SHA-256 streaming, chunk 1 MB; RAM không phụ thuộc kích thước file.
- **HTTP Bot API mặc định:** upload 50 MB, download 20 MB.
- **Bot API Local Server:** tài liệu chính thức nêu tối đa 2.000 MB qua HTTP local.
- **MTProto/TDLight Java:** kỳ vọng file lớn theo TDLib; giới hạn Bot Auth thực tế trên Windows x64 + Java 21 **chưa xác minh**, phải đo ở Spike.

**Reconciliation contract:**
1. Trước upload, lưu UUID `correlation_id` + `UPLOADING` trong SQLite; chuyển `UPLOAD_UNCONFIRMED` khi đã gửi/nhận trạng thái tạm.
2. Caption gắn marker `[TAB-ID:<correlation_id>|SHA256:<8-char-prefix>]`; không chứa secret/path nhạy cảm.
3. Upload thành công: một SQLite transaction cập nhật `file_versions`, `telegram_message_references`, `backup_items.status=UPLOADED`.
4. Sau crash, tìm `UPLOADING/UPLOAD_UNCONFIRMED` và đối soát lịch sử Group qua `getChatHistory` (nếu Bot có quyền):
   - Thấy correlation_id → phục hồi reference/version, đánh dấu UPLOADED; không upload trùng.
   - Không thấy → QUEUED để retry.
   - Không đọc được history → cảnh báo, QUEUED; quyền history phải xác minh trong Spike.

## 6. SQLite

Schema/columns/FK/index/ERD: [sqlite-schema.md](docs/database/sqlite-schema.md) và [database-erd.mmd](docs/database/database-erd.mmd).

7 bảng lõi: `files`, `file_versions`, `backup_jobs`, `backup_items`, `telegram_message_references`, `settings`, `operation_logs`. Bảng bổ trợ: `watch_roots`, `exclusion_rules`, `restore_jobs`, `restore_items`.

**Không tuyên bố MTProto/TDLight 2 GB, Bot history permission hoặc Windows compatibility đã đạt trước khi có test evidence.**