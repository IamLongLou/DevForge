> Hồ sơ đánh giá chất lượng lịch sử. Các đường dẫn bên dưới phản ánh cấu trúc kho mã tại thời điểm đánh giá (2026-11-29); xem `MIGRATION_MAP.md` ở thư mục gốc để biết vị trí hiện tại.

# Báo cáo tiếp nhận và khắc phục phát hiện từ đánh giá độc lập

Tài liệu này ghi nhận đầy đủ các phát hiện từ đánh giá độc lập đối với kho mã **Telegram Auto Backup – Desktop Edition**, phương án chỉnh sửa kiến trúc/tài liệu đã thực hiện và trạng thái hiện tại.

---

## Tổng hợp sáu phát hiện và biện pháp khắc phục (Phần 1)

| Mã | Phát hiện đánh giá độc lập | Cách khắc phục đã thực hiện | Tài liệu đã cập nhật | Trạng thái |
|---|---|---|---|---|
| **QA-01** | Tuyên bố sai lệch rằng một giao dịch SQLite có thể bảo đảm tính nguyên tử xuyên qua cả Telegram và SQLite. Chưa mô tả trường hợp tải lên Telegram thành công nhưng máy tắt trước khi SQLite xác nhận giao dịch. | Loại bỏ hoàn toàn mọi khẳng định “nguyên tử xuyên Telegram + SQLite”. Bổ sung mô hình **đối soát hai giai đoạn theo mức nỗ lực tốt nhất**: gắn `correlation_id` + trạng thái `UPLOADING` / `UPLOAD_UNCONFIRMED`; mô tả rõ khoảng thời gian có thể xảy ra sự cố (tệp đã có trên Telegram nhưng cơ sở dữ liệu chưa ghi nhận) và quy trình đối soát `getChatHistory` khi khởi động lại để tránh tải lên trùng (kèm lưu ý giới hạn quyền đọc lịch sử của Bot trong Group). | `ARCHITECTURE.md`, `docs/architecture/backup-flow.mmd`, `docs/architecture/risks-and-security.md`, `docs/database/sqlite-schema.md`, `docs/database/database-erd.mmd`, `docs/decisions/ADR-003-sqlite-wal-persistence.md` | **Đã sửa** |
| **QA-02** | Coi 2 GB là giới hạn đã xác minh của TDLight Java với xác thực Bot. Chưa phân biệt rõ ba cơ chế Telegram API/MTProto. | Phân tách rõ: (1) Telegram HTTP Bot API mặc định (tải lên 50 MB / tải xuống 20 MB), (2) Bot API Local Server (theo tài liệu hỗ trợ tới 2.000 MB qua HTTP cục bộ), (3) TDLight Java MTProto Bot (mới chỉ là kỳ vọng lý thuyết theo TDLib, **chưa xác minh thực tế** trên Windows x64 + Java 21). Đưa kiểm thử ngưỡng trên 50 MB / 500 MB / gần 2 GB vào ma trận thử nghiệm chuyên sâu trong `TEST_REPORT.md`. | `docs/architecture/mtproto-evaluation.md`, `ARCHITECTURE.md`, `docs/architecture/backup-flow.mmd`, `docs/architecture/risks-and-security.md`, `docs/decisions/ADR-004-tdlight-java-mtproto.md`, `TECHNICAL_DECISIONS.md`, `TEST_REPORT.md` | **Đã sửa** |
| **QA-03** | Có nguy cơ trùng lặp cấu trúc giao diện giữa `/src/` (mẫu mặc định của Google AI Studio Build) và `/apps/desktop/renderer/` (kiến trúc mục tiêu). | Chốt một nguồn mã chuẩn duy nhất: toàn bộ mã giao diện sản phẩm sẽ nằm duy nhất tại `apps/desktop/renderer/src/`. Thư mục gốc `/src/` chỉ là mẫu tối thiểu phục vụ môi trường thử nghiệm AI Studio Build, không phát triển song song hai bộ giao diện; khi triển khai Giai đoạn 5 sẽ trỏ điểm vào xem trước (nếu dùng) về `apps/desktop/renderer/` thay vì nhân đôi tệp. | `ARCHITECTURE.md`, `docs/development/module-structure.md`, `apps/desktop/renderer/README.md`, `AI_CONTEXT.md` | **Đã sửa** |
| **QA-04** | Chưa tách bạch các thư viện phụ thuộc và biến môi trường mặc định của Google AI Studio (`@google/genai`, `express`, `dotenv`, `GEMINI_API_KEY`, `APP_URL`). | Khẳng định rõ sản phẩm máy tính **KHÔNG** sử dụng `@google/genai`, `express`, `dotenv`, `GEMINI_API_KEY` hay `APP_URL`; người dùng cuối **không cần khóa API Gemini**. Các mục ở `package.json` / `.env.example` thư mục gốc chỉ thuộc mẫu AI Studio Build và bị cấm đưa vào `apps/desktop/package.json` khi đóng gói bằng Electron Builder. | `PROJECT_OVERVIEW.md`, `AI_CONTEXT.md`, `TECHNICAL_DECISIONS.md`, `docs/development/module-structure.md`, `apps/desktop/electron/README.md`, `apps/desktop/renderer/README.md` | **Đã sửa** |
| **QA-05** | `.gitignore` và tài liệu bảo mật có thể tạo cảm giác an toàn tuyệt đối chỉ nhờ `.gitignore`. | Bổ sung khóa/chứng chỉ (`*.pfx`, `*.p12`, `*.pem`, `*.key`, `*secret*`, `tdlib-logs/`) vào `.gitignore`. Nêu rõ `.gitignore` **không** bảo vệ tệp đã lỡ `git add`, thông tin bí mật ghi cứng trong mã nguồn hay lịch sử commit. Bổ sung **quy trình kiểm tra trước khi commit và đẩy mã lên kho** và quy trình thu hồi token ngay với `@BotFather` nếu phát hiện rò rỉ. | `.gitignore`, `docs/architecture/risks-and-security.md`, `README.md`, `AI_CONTEXT.md` | **Đã sửa** |
| **QA-06** | Cần đồng bộ nhất quán toàn bộ ngữ cảnh dự án, ADR và sơ đồ Mermaid sau các chỉnh sửa trên. | Rà soát và cập nhật đồng bộ `AI_CONTEXT.md`, `PROJECT_OVERVIEW.md`, `ARCHITECTURE.md`, `ROADMAP.md`, `CURRENT_STATUS.md`, `TECHNICAL_DECISIONS.md`, `NEXT_TASK.md`, `TEST_REPORT.md`, các ADR và sơ đồ Mermaid. | Toàn bộ tài liệu gốc và thư mục `docs/` | **Đã sửa** |

---

## Chuẩn bị thử nghiệm kỹ thuật chuyên sâu (Phần 2)

| Hạng mục | Nội dung đã chuẩn bị | Trạng thái |
|---|---|---|
| **A. Java 21 + Maven** | Tạo cấu hình tối thiểu `backend/java/pom.xml` với Java 21, JUnit 5, `sqlite-jdbc`, `jackson-databind`, `jna-platform`. Không khóa phiên bản hoặc bộ phân loại thư viện gốc của TDLight Java khi chưa kiểm chứng. | **Đã chuẩn bị** |
| **B. Kế hoạch thử nghiệm TDLight Java** | Lập kịch bản thử nghiệm nguyên mẫu xác thực Bot, tải lên/tải xuống kiểm thử (trên 50 MB và đo giới hạn thực tế), xác minh SHA-256, nạp thông tin bí mật từ biến môi trường cục bộ/đầu vào chuẩn khi kiểm thử (không gửi qua trò chuyện, không lưu trong mã nguồn) tại `docs/development/technical-spike-plan.md`. | **Đã chuẩn bị** |
| **C. Kế hoạch giao tiếp Electron ↔ Java qua IPC** | Lập kịch bản thử nghiệm nguyên mẫu khởi chạy tiến trình Java, JSON-RPC 2.0 NDJSON qua `stdin`/`stdout` (`system.ready`, `system.ping`, `system.shutdown`), kiểm thử hết thời gian chờ và tắt tiến trình có kiểm soát. | **Đã chuẩn bị** |
| **D. Kế hoạch thử nghiệm bảo mật Windows** | Lập kịch bản thử nghiệm nguyên mẫu Windows Credential Manager (`CredWriteW`/`CredReadW`) + phương án dự phòng DPAPI (`CryptProtectData`), không yêu cầu quyền Quản trị viên. | **Đã chuẩn bị** |

---

## Ranh giới tuân thủ (Phần 3)

- Chưa viết đầy đủ mã nguồn ứng dụng hoặc giao diện gồm 8 trang.
- Chưa chạy tải lên Telegram thật và không sử dụng token thật.
- Không tuyên bố TDLight Java tương thích hoặc đạt ngưỡng 2 GB trên Windows khi chưa chạy kiểm thử thực tế trên Windows x64.
- Đang dừng, chờ người dùng phê duyệt trước khi bắt đầu chạy thử nghiệm chuyên sâu thực tế.
