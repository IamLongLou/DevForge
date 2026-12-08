# Module Electron Shell (`apps/desktop/electron`)

> **Trạng thái:** Đã khởi tạo cấu trúc ở Bước 2. Mã nguồn TypeScript dự kiến được triển khai trong Giai đoạn 1 (Spike IPC) và Giai đoạn 4.

## Phạm vi trách nhiệm

- **Main Process (`main/`):**
  - Quản lý cửa sổ desktop (`BrowserWindow` kích thước gọn, không tự động toàn màn hình).
  - Quản lý Windows System Tray và Windows Notifications.
  - Mở hộp thoại native để chọn thư mục.
  - Quản lý vòng đời tiến trình Java 21 Backend (`spawn`, `system.ready`, `system.ping`, `system.shutdown`).
  - Cầu nối JSON-RPC 2.0 (NDJSON) qua `stdin`/`stdout`; xem `docs/architecture/ipc-json-rpc.md`.
- **Preload (`preload/`):**
  - Expose `window.backupApi` qua `contextBridge`, với `contextIsolation: true` và `nodeIntegration: false`.

## Ràng buộc đóng gói và nghiệp vụ

- Không xử lý quét tệp, tính SHA-256, kết nối Telegram hoặc đọc/ghi SQLite trực tiếp trong Electron/Node.js.
- Không đưa dependency mẫu của AI Studio (`@google/genai`, `express`, `dotenv`) hoặc biến `GEMINI_API_KEY` / `APP_URL` vào `apps/desktop/package.json`.
