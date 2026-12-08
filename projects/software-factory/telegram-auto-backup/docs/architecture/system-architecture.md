# Kiến trúc tổng thể hệ thống

Tài liệu chi tiết cho **Bước 1 — Mục 1 & 2** (đã hiệu chỉnh theo `docs/reports/QA_CORRECTIONS.md`). Xem sơ đồ trực quan tại `system-architecture.mmd`.

## 1. Tổng quan kiến trúc và chuẩn hóa Workspace
**Telegram Auto Backup – Desktop Edition** sử dụng mô hình kiến trúc desktop đa tiến trình (**Multi-process Desktop Architecture**) gồm ba tầng tách biệt:
1. **Tầng trình bày (Presentation Layer) (`apps/desktop/renderer/`):** Nguồn mã React UI duy nhất. Không chứa business logic hay quyền truy cập tệp/mạng trực tiếp. Root `/src/` chỉ là template mặc định của Google AI Studio Build và không phát triển bản UI song song.
2. **Tầng vỏ ứng dụng desktop (Desktop Shell Layer) (`apps/desktop/electron/`):** Cửa sổ desktop gọn gàng, System Tray, Windows Notifications, native folder dialogs và quản lý tiến trình Java Backend.
3. **Tầng bộ máy lõi (Core Engine Layer) (`backend/java/`):** Tiến trình Java 21 độc lập thực thi toàn bộ nghiệp vụ, SQLite, bảo mật Windows và Telegram MTProto.

> **Tách biệt dependency AI Studio:** `@google/genai`, `express`, `dotenv`, `GEMINI_API_KEY`, `APP_URL` không thuộc về sản phẩm desktop và bị loại hoàn toàn khỏi `apps/desktop/`.

## 2. Chi tiết tám thành phần kiến trúc
1. **React Renderer (`apps/desktop/renderer/`):** 8 trang giao diện (`Dashboard`, `Backup`, `Task Manager`, `History`, `Restore`, `Telegram Configuration`, `Settings`, `Logs`), Light/Dark mode, chỉ giao tiếp qua `window.backupApi`.
2. **Electron Preload (`apps/desktop/electron/preload/`):** `contextBridge` API hẹp, `contextIsolation: true`, `nodeIntegration: false`.
3. **Electron Main (`apps/desktop/electron/main/`):** Quản lý cửa sổ không full-screen, System Tray, Windows Notifications, spawn Java `--ipc=stdio`, truyền nhận JSON-RPC 2.0 (NDJSON trên `stdin`/`stdout`) và graceful shutdown.
4. **Java 21 Backend (`backend/java/`):** Maven, SQLite JDBC, Jackson, JNA, JUnit 5.
5. **Telegram MTProto Client:** Ưu tiên **TDLight Java** (chờ kiểm chứng thực tế trên Windows x64 + Java 21 ở Spike Giai đoạn 1; chưa xác minh giới hạn 2 GB). Chỉ dùng **Bot Authentication** (`Bot Token`, `API ID`, `API Hash`, `Group Chat ID`).
6. **SQLite Database:** Chế độ `WAL`, `foreign_keys = ON`, `busy_timeout = 5000ms`, lưu tại `%LOCALAPPDATA%\TelegramAutoBackup\data\backup.db`.
7. **Hệ thống quản lý file:** Quét đệ quy mọi ổ đĩa, hỗ trợ đường dẫn dài Windows, áp dụng `exclusion_rules`, giữ nguyên tệp gốc.
8. **Hệ thống sao lưu & khôi phục:**
   - **Sao lưu:** `SHA-256` streaming, deduplication, versioning theo `LastWriteTime` + hậu tố cùng ngày; gắn `correlation_id` và trạng thái `UPLOAD_UNCONFIRMED` phục vụ **Crash Reconciliation** (vì không có transaction nguyên tử xuyên Telegram và SQLite).
   - **Khôi phục:** Tải về `.tmp`, đối chiếu `SHA-256`, xác nhận người dùng trước khi ghi đè.
