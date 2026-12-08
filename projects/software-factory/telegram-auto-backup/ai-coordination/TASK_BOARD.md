# Bảng công việc — Telegram Auto Backup

> Cập nhật: 2026-11-30. Đây là bảng điều phối thủ công riêng của project `telegram-auto-backup`.

## Trạng thái

- BACKLOG: chưa được giao.
- READY_FOR_APPROVAL: đã chuẩn bị, chờ Product Owner duyệt bắt đầu.
- IN_PROGRESS: đang thực hiện.
- REVIEW: chờ đánh giá độc lập.
- BLOCKED: bị chặn bởi phụ thuộc/quyết định.
- DONE: có bằng chứng nghiệm thu.

## Công việc hiện tại

| ID | Nhiệm vụ | Người phụ trách | Branch | Trạng thái | Điều kiện hoàn thành |
|---|---|---|---|---|---|
| DOC-001 | Thiết lập cơ chế phối hợp AI và bàn giao | Thiết lập ChatGPT/GitHub | main | DONE | Quy trình điều phối và handoff đã được tích hợp (PR #1, #2) |
| SPIKE-001 | Xác minh Java 21 + Maven + JUnit + SQLite + Jackson + JNA | Chưa phân công | Chưa tạo | READY_FOR_APPROVAL | Maven build/test thực tế trên Windows x64, lưu log và phiên bản môi trường |
| SPIKE-002 | POC TDLight Java Bot Authentication và giới hạn upload | Chưa phân công | Chưa tạo | BLOCKED | Có test credential cục bộ; xác minh Bot Auth, upload/download, hash và giới hạn thực tế |
| SPIKE-003 | POC Electron ↔ Java JSON-RPC trên stdin/stdout | Chưa phân công | Chưa tạo | BACKLOG | ready/ping/shutdown, timeout, stdout sạch và graceful shutdown |
| SPIKE-004 | POC Windows Credential Manager/DPAPI | Chưa phân công | Chưa tạo | BACKLOG | Chạy được dưới Standard User, không cần Administrator |

## Nhiệm vụ tiếp theo

SPIKE-001 đến SPIKE-004 chỉ được bắt đầu sau khi Product Owner phê duyệt Technical Spike. Xem PROJECT_STATE.md và docs/development/technical-spike-plan.md.


## Mẫu tạo task

| Trường | Giá trị |
|---|---|
| ID | TASK-XXX |
| Mục tiêu | ... |
| Người phụ trách | ... |
| Người đánh giá | ... |
| Branch | ... |
| Base commit | ... |
| Phạm vi file | ... |
| Ngoài phạm vi | ... |
| Tiêu chí chấp nhận | ... |
| Kế hoạch kiểm thử | ... |
| Trạng thái | BACKLOG |
