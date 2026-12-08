# Telegram Auto Backup — Desktop Edition

**Mục tiêu:** ứng dụng Windows desktop cho người dùng không chuyên, sao lưu thư mục/tệp lên Telegram Group, giữ version bất biến và khôi phục có kiểm tra SHA-256.

Trạng thái thực tế: [PROJECT_STATE.md](PROJECT_STATE.md). Ràng buộc AI: [AI_CONTEXT.md](AI_CONTEXT.md). Kiến trúc: [ARCHITECTURE.md](ARCHITECTURE.md).

## Trải nghiệm

Không cần CLI/server trong sử dụng thường ngày. UI gồm 8 màn hình: Dashboard, Backup, Task Manager, History, Restore, Telegram Configuration, Settings, Logs; hỗ trợ System Tray, Windows Notifications và Light/Dark mode.

## Chức năng cốt lõi

- Quét nhiều thư mục/ổ đĩa, đệ quy và áp dụng exclusions.
- Full backup lần đầu; sau đó chỉ upload file mới/thay đổi, so sánh SHA-256.
- Version bất biến theo LastWriteTime, hỗ trợ nhiều version/ngày.
- Restore file/folder, xác minh SHA-256; không ghi đè khi chưa xác nhận.
- SQLite WAL lưu history, queue, version và log; Crash Reconciliation dùng correlation_id + UPLOAD_UNCONFIRMED.
- Rate limit, retry có kiểm soát, xử lý FloodWait; không tự xóa backup cũ.
- Telegram Bot Authentication; credential qua Windows Credential Manager/DPAPI. Không cần Gemini API key.

## Công nghệ mục tiêu

| Thành phần | Stack | Ranh giới |
|---|---|---|
| Renderer | React, TypeScript, Vite, Tailwind, shadcn/ui, Lucide | UI duy nhất tại `apps/desktop/renderer/` |
| Desktop shell | Electron Main/Preload, Electron Builder | Window, Tray, notifications, IPC, Java lifecycle |
| Core | Java 21, Maven, SQLite, JUnit 5, JNA | Business logic, Telegram, persistence, security |
| Telegram client | TDLight Java | Ứng viên MTProto; chờ Spike trên Windows x64 |

## Cấu trúc

- `apps/desktop/renderer/` — UI production duy nhất.
- `apps/desktop/electron/` — desktop shell/IPC.
- `backend/java/` — backend lõi.
- `docs/` — architecture, database, ADR, roadmap, reports.
- `ai-coordination/TASK_BOARD.md` — task board project.
- Root `src/`, `package.json`, `vite.config.ts`, `index.html`, `metadata.json` — scaffold AI Studio, không phải UI production thứ hai.

## Tài liệu theo nhu cầu

[AI_CONTEXT](AI_CONTEXT.md) · [PROJECT_STATE](PROJECT_STATE.md) · [Architecture](ARCHITECTURE.md) · [ADR Index](docs/decisions/README.md) · [Roadmap](docs/development/ROADMAP.md) · [Test Report](docs/reports/TEST_REPORT.md) · [Task Board](ai-coordination/TASK_BOARD.md).

## Cổng hiện tại

**WAITING_FOR_PRODUCT_OWNER_APPROVAL.** Technical Spike chưa chạy; xem [PROJECT_STATE](PROJECT_STATE.md). Không tuyên bố ứng dụng production đã hoàn thành.

## An toàn

- Chỉ Bot Authentication; không dùng personal login, số điện thoại hoặc OTP.
- Không commit Bot Token, API ID/Hash, credential, session, DB hoặc backup thật.
- Không khẳng định TDLight/Windows, getChatHistory hay giới hạn 2 GB trước khi test Windows x64 + Java 21.
- Không upload/download Telegram thật nếu PO chưa duyệt.