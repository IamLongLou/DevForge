# Lộ trình phát triển và tiêu chí nghiệm thu

## Giai đoạn 0 (Bước 1, 2 và hiệu chỉnh QA): Phân tích, kiến trúc và chuẩn bị Spike — **ĐÃ HOÀN THÀNH**
- **Phạm vi:** Chốt kiến trúc 3 tầng, chuẩn hóa workspace, thiết kế SQLite + Crash Reconciliation, JSON-RPC stdin/stdout, phân biệt 3 cơ chế Telegram Bot, ADR, `.gitignore` + quy trình kiểm tra commit, cấu hình Maven tối thiểu `backend/java/pom.xml` và kế hoạch Technical Spike (`docs/development/technical-spike-plan.md`).
- **Tiêu chí nghiệm thu:** Hoàn tất `docs/reports/QA_CORRECTIONS.md`, nhất quán toàn bộ tài liệu gốc và `docs/`.

## Giai đoạn 1 (Bước 3): Technical Spike và kiểm chứng nền tảng (trên Windows x64)
- **Phạm vi (chi tiết tại `docs/development/technical-spike-plan.md`):**
  - **A. Java 21 + Maven:** Xác minh `mvn test` với JUnit 5, SQLite JDBC, Jackson, JNA; nghiên cứu tọa độ Maven và native Windows x64 chính xác của TDLight Java.
  - **B. TDLight Java:** POC Bot Auth (secrets nạp cục bộ, không gửi qua chat/source), upload/download file `> 50 MB`, đo giới hạn kích thước thực tế (bao gồm thử nghiệm tới ngưỡng lớn), verify SHA-256, kiểm thử `getChatHistory` cho Reconciliation.
  - **C. Electron ↔ Java IPC:** POC spawn Java, JSON-RPC 2.0 `stdin/stdout` (`system.ready`, `system.ping`, `system.shutdown`), timeout và graceful shutdown.
  - **D. Windows Security:** POC Windows Credential Manager / DPAPI qua JNA dưới quyền Standard User (không cần Admin).
- **Tiêu chí nghiệm thu:** Hoàn thành SPK-01..SPK-06 trong `docs/reports/TEST_REPORT.md`, chốt `ADR-004` (hoặc chuyển phương án dự phòng nếu TDLight lỗi).

## Giai đoạn 2 (Bước 4): Java Core Engine (lưu trữ, quét tệp, quản lý phiên bản, bảo mật)
- **Phạm vi:** SQLite schema/migrations (WAL), `WatchRoot`, `ExclusionRule`, `FileScanner` (mọi ổ đĩa, long path), `Sha256Service` streaming, `VersioningService` (`LastWriteTime` + hậu tố cùng ngày), `CredentialService` (WinCred/DPAPI), `SecretRedactor`, JUnit 5 tests.
- **Tiêu chí nghiệm thu:** 100% unit tests JUnit 5 pass cho hashing, deduplication, versioning, exclusions và redaction.

## Giai đoạn 3 (Bước 5): Hàng đợi sao lưu, FloodWait, đối soát và bộ máy khôi phục
- **Phạm vi:** `UploadQueueWorker`, `RateLimiter`, `RetryPolicy`, `FloodWaitController`, `CrashRecoveryService` (đối soát `UPLOADING`/`UPLOAD_UNCONFIRMED` qua `correlation_id`), `RestoreOrchestrator` (`.tmp` + verify `SHA-256` + xác nhận chống ghi đè), `SchedulerService`.
- **Tiêu chí nghiệm thu:** Pass test mô phỏng crash giữa upload (reconcile không upload trùng hoặc re-queue an toàn), `FloodWait` và Restore integrity/conflict.

## Giai đoạn 4 (Bước 6): Electron Desktop Shell và tích hợp IPC
- **Phạm vi:** Electron Main & Preload TypeScript (`apps/desktop/electron/`), System Tray, Windows Notifications, Native dialogs, JSON-RPC bridge hoàn chỉnh.
- **Tiêu chí nghiệm thu:** Đóng cửa sổ thu nhỏ xuống Tray; thoát từ Tray shutdown Java sạch sẽ; IPC typed API ổn định.

## Giai đoạn 5 (Bước 7): Giao diện React (`apps/desktop/renderer/` — tám trang)
- **Phạm vi:** Xây dựng duy nhất tại `apps/desktop/renderer/src/` bằng React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Lucide Icons; 8 trang đầy đủ, Light/Dark mode.
- **Tiêu chí nghiệm thu:** 8 trang vận hành với dữ liệu thật qua Electron IPC; không có bộ UI trùng lặp ở `/src/` và không chứa dependency AI Studio.

## Giai đoạn 6 (Bước 8): Kiểm thử tích hợp, đóng gói Windows và phát hành nội bộ
- **Phạm vi:** Test E2E trên Windows 10/11 sạch, `jlink` Custom JRE + Electron Builder (`apps/desktop/package.json` sạch dependency), hoàn tất `docs/reports/TEST_REPORT.md`.
- **Tiêu chí nghiệm thu:** Cài đặt và chạy độc lập trên máy không cài sẵn Java/Node, pass toàn bộ suite kiểm thử.
