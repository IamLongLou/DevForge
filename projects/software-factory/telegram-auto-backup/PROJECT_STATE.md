# Trạng thái project — Telegram Auto Backup

**Project ID:** telegram-auto-backup  
**Trạng thái nguồn gần nhất:** 2026-11-29 (kế thừa từ hồ sơ project trước đó)  
**Mốc hợp nhất repository:** 2026-11-30  
**Cổng hiện tại:** WAITING_FOR_PRODUCT_OWNER_APPROVAL

## 1. Trạng thái hiện tại

- Phân tích sản phẩm ban đầu và tài liệu kiến trúc (Bước 1 và 2) được ghi nhận là đã hoàn thành.
- Sáu phát hiện QA độc lập đã được xử lý; xem `docs/reports/QA_CORRECTIONS.md`.
- Cấu hình Maven ban đầu tồn tại tại `backend/java/pom.xml`, nhưng chưa có bằng chứng build thực tế trên Windows x64.
- Kế hoạch Technical Spike gồm bốn phần tồn tại tại `docs/development/technical-spike-plan.md`.
- Chưa hoàn thành triển khai ứng dụng production và giao diện đủ tám màn hình.
- Chưa có thao tác upload Telegram thật nào được cho phép hoặc xác minh.
- Số automated test thực tế đã chạy trên Windows x64: 0, theo TEST_REPORT.md gần nhất.

## 2. Công tác chuẩn bị đã hoàn thành

- Kiến trúc desktop ba tầng: React Renderer, Electron Shell và Java 21 Core.
- Mô hình SQLite WAL, quản lý phiên bản tệp và khái niệm Crash Reconciliation.
- Thiết kế JSON-RPC 2.0 NDJSON IPC qua stdin/stdout.
- Phân biệt Telegram HTTP Bot API, Bot API Local Server và MTProto/TDLight.
- Phương án Windows Credential Manager / DPAPI đã được tài liệu hóa.
- SHA-256 immutable versioning, xác minh khôi phục và ràng buộc xử lý secret đã được tài liệu hóa.
- Chuẩn bị QA corrections và kế hoạch thực hiện Technical Spike.

## 3. Chưa triển khai hoặc chưa xác minh

- Chưa có ứng dụng production hoàn chỉnh hoặc UI đủ tám màn hình.
- Chưa có kiểm thử tích hợp Maven/TDLight/JNA thực tế trên Windows x64.
- Native artifact TDLight cho Windows, Bot Authentication, quyền getChatHistory, giới hạn kích thước tệp và hành vi shutdown vẫn chưa được xác minh.
- Chưa upload/download Telegram thật.
- Đóng gói jlink và hành vi Electron Builder trên máy Windows sạch vẫn chưa được xác minh.

## 4. Task tiếp theo sau khi được duyệt

Task tiếp theo là Technical Spike bốn phần trên Windows x64, chỉ bắt đầu sau khi Product Owner chấp thuận rõ ràng:

A. **Java 21 + Maven:** chạy mvn test với JUnit 5, SQLite JDBC, Jackson và JNA; xác định chính xác artifact Maven/native Windows x64 của TDLight.

B. **TDLight Java POC:** chỉ dùng credential test cục bộ; kiểm tra Bot Authentication, upload/download trên 50 MB, đo giới hạn thực tế, xác minh SHA-256 và kiểm tra getChatHistory phục vụ Crash Reconciliation.

C. **Electron ↔ Java IPC POC:** khởi chạy Java với --ipc=stdio; kiểm tra system.ready, system.ping, timeout, system.shutdown và dọn dẹp khi stdin EOF.

D. **Windows Security POC:** kiểm tra Windows Credential Manager và DPAPI qua JNA dưới tài khoản Standard User.

Bằng chứng bắt buộc: cập nhật `docs/reports/TEST_REPORT.md`, ADR-004, ADR-005 và tệp PROJECT_STATE.md này bằng lệnh, môi trường và kết quả chính xác.

## 5. Quy tắc phê duyệt và thực thi

- Không bắt đầu Technical Spike trước khi Product Owner phê duyệt rõ ràng.
- Không đặt Bot Token, API Hash, session hoặc credential khác trong chat hay Git.
- Không tuyên bố test PASS nếu chưa có bằng chứng thực thi thực tế.
- Không upload tệp người dùng thật hoặc thực hiện thao tác Telegram thật nếu chưa được duyệt riêng.
- Theo dõi task của project tại `ai-coordination/TASK_BOARD.md`.
- Bản ghi bàn giao ban đầu được giữ tại `docs/reports/archive/INITIAL_HANDOFF_2026-11-29.md` chỉ để tra cứu lịch sử; không phải nguồn trạng thái hiện tại.
