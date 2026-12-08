# AI Context — Telegram Auto Backup

**Phạm vi:** context kỹ thuật và ranh giới thực thi cho Agent làm trong project. Nguồn chung: [AI_CONTEXT.md](../../AI_CONTEXT.md). Trạng thái: [PROJECT_STATE.md](PROJECT_STATE.md). Quy trình điều phối và file map cấp kho mã nguồn không nằm trong bản xuất tinh gọn này.

## 1. Định danh

Telegram Auto Backup – Desktop Edition: ứng dụng Windows desktop, sao lưu thư mục/tệp lên Telegram Group bằng Bot Authentication, version bất biến SHA-256 và restore an toàn.

## 2. Ranh giới kiến trúc bắt buộc

| Thành phần | Vị trí chuẩn | Trách nhiệm | Không được làm |
|---|---|---|---|
| Java 21 Backend | `backend/java/` | Core nghiệp vụ, scanner, exclusions, LastWriteTime, SHA-256, SQLite WAL, versioning, queue, retry/FloodWait, Crash Reconciliation, MTProto, restore, credential security | Mở GUI hoặc log secret |
| Electron Main/Preload | `apps/desktop/electron/` | Window/Tray/notifications/dialog, Java lifecycle, JSON-RPC 2.0 NDJSON IPC | Quét/hash/upload, đọc SQLite, giữ token |
| React Renderer | `apps/desktop/renderer/` | UI production duy nhất; gọi `window.backupApi` | Node fs/child_process, secret, Telegram/SQLite trực tiếp |
| AI Studio scaffold | Root `src/`, manifest/config | Preview/build sandbox riêng | UI production thứ hai hoặc dependency/secret AI Studio trong desktop package |

Không phát triển UI song song ngoài `apps/desktop/renderer/`. Loại `@google/genai`, `express`, `dotenv`, `GEMINI_API_KEY`, `APP_URL` khỏi package desktop.

## 3. Product và security constraints

- Chỉ Telegram Bot Authentication: Bot Token, API ID, API Hash, Group Chat ID; không personal login/phone/OTP.
- Không commit/log token, API Hash, session, credential hoặc DB plaintext. Test credential lưu ngoài Git; không gửi qua chat.
- Không tự xóa backup Telegram hoặc ghi đè file restore khi chưa xác nhận.
- `.gitignore` không đủ bảo vệ secret; kiểm tra staged diff/secret scan trước commit.
- Không tuyên bố TDLight/Windows compatibility, getChatHistory permission hoặc hỗ trợ 2 GB trước khi kiểm thử trên Windows x64 + Java 21.

## 4. Tài liệu phải đọc

1. Root [AI_CONTEXT](../../AI_CONTEXT.md).
2. Project [README](README.md), [PROJECT_STATE](PROJECT_STATE.md).
3. Architecture/ADR/development/test liên quan đến task.

Task board: `ai-coordination/TASK_BOARD.md`. Path trong tài liệu project tính từ project root nếu không ghi rõ.

## 5. Workspace

UI production chỉ nằm ở `apps/desktop/renderer/`; root `src/` chỉ là scaffold AI Studio. Mọi task phải tuân single-writer, path scope và approval; không sửa ngoài workspace được giao.