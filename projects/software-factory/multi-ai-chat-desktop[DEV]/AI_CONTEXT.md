# AI Context — MultiAIChat

**Phạm vi:** ràng buộc kỹ thuật và bảo mật riêng cho project. Bối cảnh và quy tắc chung của kho mã nguồn nằm tại [AI_CONTEXT.md](../../AI_CONTEXT.md).

## 1. Định danh và kiến trúc hiện có

MultiAIChat là ứng dụng desktop Tauri 2 với giao diện React/TypeScript và backend Rust. Các provider AI được hiển thị trong WebView riêng; adapter và workflow điều phối việc gửi prompt, thu nhận phản hồi và tổng hợp.

| Thành phần | Vị trí chuẩn | Trách nhiệm |
|---|---|---|
| UI và logic giao diện | `src/` | Màn hình, cài đặt, workflow và trạng thái phiên |
| Desktop shell | `src-tauri/` | Tauri commands, cửa sổ, lưu trữ và quyền truy cập cục bộ |
| Provider adapters | `adapters/` | Metadata và cấu hình selector/URL có giới hạn |
| Hợp đồng dùng chung | `shared/` | Kiểu và hằng số dùng chung giữa thành phần |
| Kiểm thử | `src/__tests__/` và các thư mục test liên quan | Unit và integration checks |

## 2. Hướng phát triển

Giữ MultiAIChat hiện tại làm công cụ chính. Phát triển tiếp khả năng nhập yêu cầu, chọn AI, giao nhiệm vụ riêng, thu thập phản hồi, tổng hợp tài liệu/artefact và bàn giao dự án sang local folder/GitHub để mở trong IntelliJ IDEA hoặc VS Code.

Không thay thế AI WebView/providers bằng API model mới; không tạo Builder, Factory Orchestrator hoặc IDE riêng. Tận dụng AI coding assistant có sẵn trong IDE cho phần triển khai code.

Các kết nối filesystem, GitHub write, IDE launch/control, terminal và build/run/test phải được PoC trước khi tuyên bố đã hỗ trợ.

## 3. Bảo mật và dữ liệu

- Không commit password, API key, token, cookie, profile WebView, transcript thật, debug bundle hoặc dữ liệu người dùng.
- Không bypass đăng nhập, paywall, tuổi, rate limit, quota hoặc biện pháp bảo vệ của provider.
- Chỉ dùng synthetic data trong kiểm thử; giữ credential và browser profile cục bộ.
- Adapter chỉ được phép thay đổi trong phạm vi schema/URL đã duyệt; không mở rộng domain hoặc quyền Tauri tùy tiện.
- Giữ nguyên `LICENSE` và `NOTICE.md`; rà soát provenance và nội dung công khai trước khi thêm code hoặc tài liệu mới.
- Không đưa handover, ghi chú điều phối riêng, plan nội bộ hoặc file môi trường lên repository công khai.
- Tauri Updater chỉ áp dụng cho bản cài NSIS, macOS và Linux; portable ZIP cập nhật thủ công. Bản đầu tiên có updater cần cài thủ công.
- Private updater key nằm trong `src-tauri/updater.key` (đã bị ignore) và GitHub Actions Secret `TAURI_SIGNING_PRIVATE_KEY`; không commit, in log, hoặc gửi key. Giữ bản sao lưu an toàn để còn ký được các bản tiếp theo.
- Endpoint updater dùng release manifest riêng `multi-ai-chat-desktop-updates`; chỉ release đã publish mới có thể đưa bản cập nhật đến người dùng.

## 4. Kiểm chứng

Các lệnh chuẩn nằm trong `package.json`: `pnpm test`, `pnpm lint`, `pnpm typecheck`, `node scripts/check-adapters.mjs` và `pnpm verify`. Chỉ ghi PASS khi lệnh đã thực sự chạy; phân biệt kết quả trước import với kết quả trên branch hiện tại.
