# Mục lục quyết định kỹ thuật — ADR

Tệp này là mục lục các quyết định kiến trúc của project. Mỗi ADR vẫn được giữ thành một hồ sơ lịch sử riêng; không gộp toàn bộ nội dung chi tiết vào một tệp lớn.

| ADR | Quyết định | Trạng thái hiện tại | Hồ sơ chi tiết |
|---|---|---|---|
| ADR-001 | Kiến trúc ba tầng: React Renderer, Electron Shell, Java 21 Core | Đề xuất / chờ Product Owner phê duyệt | ADR-001-three-tier-architecture.md |
| ADR-002 | JSON-RPC 2.0 NDJSON qua stdin/stdout giữa Electron và Java | Đề xuất / chờ phê duyệt | ADR-002-json-rpc-stdin-stdout.md |
| ADR-003 | SQLite WAL với correlation_id và UPLOAD_UNCONFIRMED reconciliation | Đề xuất, đã hiệu chỉnh sau QA | ADR-003-sqlite-wal-persistence.md |
| ADR-004 | TDLight Java là ứng viên MTProto ưu tiên; artifact native và giới hạn tệp chưa xác minh | Chờ xác minh | ADR-004-tdlight-java-mtproto.md |
| ADR-005 | Windows Credential Manager / DPAPI qua JNA, không cần quyền Administrator trong vận hành thông thường | Đề xuất, cần Spike | ADR-005-windows-credential-protection.md |
| ADR-006 | Quản lý phiên bản bất biến bằng SHA-256 và LastWriteTime | Đề xuất / chờ phê duyệt | ADR-006-sha256-immutable-versioning.md |

## Ràng buộc bổ sung của project

- Nguồn UI production chuẩn là `apps/desktop/renderer/src/`. `src/` ở root project chỉ là scaffold AI Studio Build.
- Dependency và biến môi trường mặc định của AI Studio (`@google/genai`, `express`, `dotenv`, `GEMINI_API_KEY`, `APP_URL`) không được đưa vào ứng dụng desktop đã đóng gói.
- Lựa chọn kỹ thuật và giả định phụ thuộc kiểm thử phải được gắn nhãn rõ là đề xuất, chờ phê duyệt hoặc chưa xác minh.
- Kế hoạch Technical Spike nằm tại `../development/technical-spike-plan.md`.
