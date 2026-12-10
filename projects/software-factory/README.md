# Nhà máy phần mềm (Software Factory)

Phân hệ DevForge phục vụ nghiên cứu, phân tích, tái tạo, xây dựng và cải tiến phần mềm. MultiAIChat là workbench hiện có để phối hợp AI; không phải toàn bộ Software Factory.

## Sản phẩm hiện có

### MultiAIChat

Ứng dụng desktop đa AI: người dùng gửi yêu cầu một lần, chọn các dịch vụ AI tham gia và để ứng dụng điều phối việc gửi, thu thập, đối chiếu và tổng hợp phản hồi.

**Năng lực chính**
- Tích hợp các dịch vụ AI qua phiên web của người dùng, không yêu cầu API key.
- Điều phối nhiều AI theo các cấu hình: Free, Debate, Consult, Coding, Roundtable và Brainstorm.
- Quản lý hội thoại/phiên; hỗ trợ snapshot, checkpoint, replay, xuất Markdown và chẩn đoán.
- Có giao diện tiếng Việt/tiếng Anh và ứng dụng desktop đa nền tảng.

Danh mục hiện khai báo 13 dịch vụ: Meta AI, ChatGPT, Claude, Gemini, Grok, DeepSeek, Qwen, Microsoft Copilot, Kimi, Perplexity, Google AI Studio, NotebookLM và SciSpace. Mức độ tương thích không đồng đều; một số tích hợp mới vẫn cần kiểm tra đăng nhập, gửi và nhận phản hồi trực tiếp.

### Junie MCP Broker (PoC)

Công cụ MCP cục bộ thử nghiệm để nhiều phiên Junie trên cùng một máy chia sẻ task, tiến độ và kết quả qua SQLite. Worker chỉ nhận task sau khi Owner duyệt bằng CLI tương tác; broker không tự gửi prompt, đánh thức agent hoặc merge code. Xem [hướng dẫn broker](junie-mcp-broker/README.md).

## Luồng hoạt động

```mermaid
flowchart TD
    U[Người dùng nhập yêu cầu] --> S[Chọn AI và cấu hình làm việc]
    S --> W[Workflow Engine điều phối]
    W --> A[Provider adapters]
    A --> V[WebView phiên riêng của từng dịch vụ AI]
    V --> R[Thu thập phản hồi]
    R --> C[Đối chiếu và tổng hợp]
    C --> O[Kết quả trong workspace]
    O --> P[Quản lý phiên · Snapshot · Replay · Export]
```

## Kiến trúc

| Thành phần | Công nghệ / vị trí | Trách nhiệm |
|---|---|---|
| Giao diện và workflow | React, TypeScript — `src/` | Workspace, phiên, cấu hình và điều phối quy trình |
| Desktop backend | Tauri 2, Rust — `src-tauri/` | Vòng đời WebView, IPC, lưu trữ và tích hợp hệ điều hành |
| Provider adapters | `adapters/` | URL, selector và quy tắc tương tác theo từng dịch vụ |
| Hợp đồng dùng chung | `shared/` | Kiểu dữ liệu và hằng số dùng chung |
| Kiểm thử | Các thư mục test của dự án | Kiểm tra logic, adapter và hợp đồng |

```mermaid
flowchart TB
    UI["React / TypeScript<br/>Workspace + Workflow Engine"]
    CORE["Tauri 2 / Rust<br/>IPC + WebView lifecycle + Storage"]
    ADAPTER["Provider adapters<br/>Cấu hình tương tác theo dịch vụ"]
    WEB["Các AI Provider WebView<br/>Phiên web riêng của người dùng"]
    UI <--> CORE
    CORE <--> ADAPTER
    ADAPTER <--> WEB
```

## Ranh giới và hướng phát triển

- Nội dung yêu cầu được gửi đến dịch vụ AI do người dùng chọn; dữ liệu được xử lý theo chính sách của từng nhà cung cấp.
- Ứng dụng không vượt qua đăng nhập, paywall, quota, giới hạn tần suất hoặc cơ chế bảo mật của nhà cung cấp.
- Việc tự động hóa phụ thuộc giao diện web và adapter; thay đổi từ nhà cung cấp có thể làm tích hợp tạm thời không hoạt động.
- Định hướng tiếp theo của Software Factory là mở rộng luồng từ yêu cầu → phối hợp AI → tài liệu/artefact → bàn giao dự án → tiếp tục phát triển trong IDE.
- Bàn giao filesystem/GitHub, điều khiển IDE, terminal và build/run/test chỉ được xem là năng lực hỗ trợ sau khi có PoC và kiểm chứng; không mặc định là chức năng hiện có.

## Tài liệu sản phẩm

- [README và hướng dẫn sử dụng](multi-ai-chat-desktop[RELEASE]/README.md)
- [Trạng thái dự án](multi-ai-chat-desktop[RELEASE]/PROJECT_STATE.md)
- [Ngữ cảnh kỹ thuật và ràng buộc](multi-ai-chat-desktop[RELEASE]/AI_CONTEXT.md)
- [Kiến trúc kỹ thuật](multi-ai-chat-desktop[RELEASE]/docs/ARCHITECTURE.md)
