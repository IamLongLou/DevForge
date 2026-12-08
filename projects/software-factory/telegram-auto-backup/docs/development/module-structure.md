# Phân chia Domain, chuẩn hóa Workspace và danh sách công nghệ

Tài liệu chi tiết cho **Bước 1 — Mục 1** (đã cập nhật theo QA-03 & QA-04).

## 1. Quy tắc chuẩn hóa Workspace (Single Source of Truth)
- **Frontend duy nhất (`apps/desktop/renderer/`):** Toàn bộ mã nguồn UI sản phẩm (8 trang, `components/`, `ipc/`, `App.tsx`) đặt **duy nhất** tại `apps/desktop/renderer/src/`.
- **Xử lý thư mục `/src/` ở root (Google AI Studio Build template):**
  - `/src/`, root `package.json`, `vite.config.ts`, `.env.example` hiện tại là khung mặc định do Google AI Studio Build tạo ra để vận hành sandbox.
  - **Không** nhân đôi mã nguồn React ở cả `/src/` và `apps/desktop/renderer/src/`.
  - Khi bước vào Giai đoạn 5 (xây dựng giao diện), toàn bộ code thật được viết trong `apps/desktop/renderer/src/`; nếu giữ preview trên AI Studio thì `/src/` hoặc `vite.config.ts` ở root chỉ đóng vai trò alias/re-export trỏ tới `apps/desktop/renderer/src/`, tuyệt đối không duy trì 2 bản UI song song.
- **Tách biệt Dependency mặc định của AI Studio:**
  - `@google/genai`, `express`, `dotenv`, `GEMINI_API_KEY`, `APP_URL` **KHÔNG** thuộc sản phẩm **Telegram Auto Backup – Desktop Edition**.
  - Các thư viện và biến môi trường này **bị cấm đưa vào `apps/desktop/package.json`** và bộ cài Windows Electron Builder. Người dùng cuối không cần Gemini API Key.

## 2. Module Frontend (`apps/desktop/renderer/src/`)
- `app/` — Router/Navigation shell, ThemeProvider (Light/Dark Mode), ErrorBoundary.
- `ipc/` — Typed wrapper quanh `window.backupApi`, subscription cho real-time events (`task.progress`, `telegram.floodWait`, `restore.conflictPrompt`).
- `components/` — UI primitives (`shadcn/ui`), Layout (Sidebar gọn gàng, Header trạng thái kết nối), Progress cards, Data tables.
- `pages/` — 8 màn hình: `DashboardPage`, `BackupPage`, `TaskManagerPage`, `HistoryPage`, `RestorePage`, `TelegramConfigPage`, `SettingsPage`, `LogsPage`.

## 3. Module Electron Shell (`apps/desktop/electron/`)
- `main/app-lifecycle.ts`, `main/tray-manager.ts`, `main/notification-service.ts`, `main/java-process-manager.ts`, `main/json-rpc-bridge.ts`, `main/ipc-handlers.ts`
- `preload/index.ts` — `contextBridge.exposeInMainWorld('backupApi', ...)`

## 4. Module Java 21 Backend (`backend/java/src/main/java/com/telegramautobackup/`)
- `bootstrap/` — Entry point (`Main.java`), CLI flags (`--ipc=stdio`, `--data-dir`), shutdown hook.
- `ipc/` — `JsonRpcServer`, `RpcDispatcher`, DTOs, ErrorCode mapper.
- `persistence/` — `SqliteConnectionFactory` (WAL), `MigrationRunner`, DAOs.
- `security/` — `CredentialStore`, `WindowsCredentialManagerStore`, `WindowsDpapiFallbackStore`, `SecretRedactor`.
- `scanner/` — `FileScannerService`, `ExclusionMatcher`, `WindowsLongPathSupport`, `StreamingSha256Calculator`.
- `versioning/` — `VersioningService` (`LastWriteTime` + `daily_sequence`, deduplication).
- `backup/` — `BackupOrchestrator`, `CrashRecoveryService` (bao gồm `Reconciliation` cho `UPLOADING` / `UPLOAD_UNCONFIRMED`), `SchedulerService`.
- `queue/` — `UploadQueueWorker`, `TokenBucketRateLimiter`, `RetryPolicy`, `FloodWaitController`.
- `telegram/` — `TelegramGateway`, `TdLightTelegramGateway` (Pending Spike), `TelegramConfigValidator`.
- `restore/` — `RestoreOrchestrator`, `ConflictResolutionCoordinator`, `IntegrityVerifier`.
- `logging/` — `OperationLogService`, SLF4J/Logback redacting appender.

## 5. Danh sách công nghệ của sản phẩm desktop (không gồm template AI Studio)

| Tầng | Công nghệ | Lý do lựa chọn |
|---|---|---|
| UI | React + TypeScript + Vite | Type-safe, build nhanh, mượt trên Electron Chromium |
| Styling | Tailwind CSS + shadcn/ui + Lucide | Giao diện desktop hiện đại, Light/Dark mode đồng bộ |
| Shell | Electron + TypeScript + Electron Builder | Đóng gói Windows `.exe`/`.msi`, System Tray, Notifications chuẩn Windows |
| Core | Java 21 + Maven | Hiệu năng I/O và đa luồng ổn định cho quét file, băm SHA-256 và hàng đợi |
| Database | SQLite (WAL) | Nhẹ, nhúng cục bộ, ACID cho metadata & crash recovery state |
| Testing | JUnit 5 | Chuẩn unit/integration test cho logic lõi Java |
| MTProto | TDLight Java (Pending Spike) | Ứng viên ưu tiên dựa trên TDLib cho Bot Auth & tệp lớn |
| Security | Windows Credential Manager / DPAPI (JNA) | Bảo vệ bí mật gắn với user Windows, không cần quyền Admin |
