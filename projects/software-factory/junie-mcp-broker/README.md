# Junie MCP Broker (PoC)

MCP server nhỏ để nhiều phiên Junie trên **cùng một máy** cùng xem task, nhận việc, ghi tiến độ và nộp kết quả. Mỗi phiên khởi chạy một tiến trình `stdio` riêng; các tiến trình chia sẻ cùng SQLite tại `%LOCALAPPDATA%\DevForge\JunieMcpBroker\broker.sqlite` trên Windows (hoặc thư mục dữ liệu người dùng tương ứng trên macOS/Linux).

Broker không gửi prompt, không đánh thức phiên đang chờ, không chạy lệnh Git và không merge/publish thay người dùng. Worker cần chủ động gọi `list_tasks` để xem việc đã được duyệt. Approval là cổng quy trình cho người vận hành trên máy cục bộ, không phải ranh giới bảo mật chống lại tiến trình khác chạy cùng tài khoản.

## Yêu cầu

- Node.js `22.13.0` trở lên có module tích hợp `node:sqlite`.
- Cùng một file database cho mọi phiên; mặc định các phiên trên cùng tài khoản Windows tự dùng chung đường dẫn AppData. Có thể đặt `DEVFORGE_BROKER_DB` trong cấu hình MCP nếu cần chỉ định đường dẫn rõ ràng.
- SQLite phải nằm trên ổ đĩa cục bộ, không dùng thư mục đồng bộ/network drive.

## Cấu hình trong Junie

Thêm cấu hình dưới `mcpServers` trong MCP settings. Dùng cùng cấu hình cho cả bốn phiên RustRover; nếu các cửa sổ dùng nhiều project/worktree, đặt server ở cấu hình MCP cấp user hoặc sao chép chính xác cấu hình này cho từng phiên.

```json
{
  "mcpServers": {
    "devforge-junie-broker": {
      "command": "node",
      "args": ["D:\\DevForge\\projects\\software-factory\\junie-mcp-broker\\broker.mjs"]
    }
  }
}
```

Khởi động lại/kết nối lại Junie nếu cần, sau đó xác nhận server hiện hoạt động và có các tools `create_task`, `list_tasks`, `get_task`, `claim_task`, `post_update`, `submit_result`.

## Quy trình có duyệt

1. Tổng quản dùng `create_task` để tạo task ở trạng thái `proposed`.
2. Owner xem đề xuất: `node D:\DevForge\projects\software-factory\junie-mcp-broker\broker.mjs owner list`.
3. Owner duyệt task cụ thể trong terminal tương tác: `node D:\DevForge\projects\software-factory\junie-mcp-broker\broker.mjs owner approve <task-id>`. CLI hiển thị đề xuất và yêu cầu gõ chính xác `APPROVE <task-id>`; lệnh không hoạt động khi stdin/stdout không phải terminal tương tác.
4. Worker chủ động gọi `list_tasks`, sau đó `claim_task` bằng ID riêng của worker; tiếp tục `post_update` và `submit_result`.
5. Owner kiểm tra kết quả bằng `owner show <task-id>`, rồi chọn `owner accept <task-id>` hoặc `owner request-changes <task-id> <lý do>`. Mỗi thao tác yêu cầu xác nhận tương tác riêng.

Trạng thái: `proposed → approved → claimed → in_progress → submitted → accepted`; Owner có thể chuyển `submitted → changes_requested`, để worker cập nhật và nộp lại. Không có tool MCP để approve/accept, và trạng thái `accepted` chỉ có nghĩa Owner chấp nhận kết quả công việc — không cấp quyền merge.

## Tools

| Tool | Mục đích |
|---|---|
| `create_task` | Tạo task đề xuất; chưa được worker nhận trước khi Owner duyệt. |
| `list_tasks` | Liệt kê task, tùy chọn lọc theo trạng thái. |
| `get_task` | Đọc task cùng lịch sử tiến độ. |
| `claim_task` | Worker nhận một task đã duyệt; chỉ một worker nhận thành công. |
| `post_update` | Ghi tiến độ của worker được giao. |
| `submit_result` | Nộp tóm tắt và danh sách file để Owner review; không merge/publish. |

## Chạy test

Từ thư mục này:

```powershell
npm test
```

Đây là PoC cục bộ: SQLite không đồng bộ giữa máy/tài khoản khác nhau; phiên không tự được đánh thức; owner CLI không thay thế phê duyệt merge theo governance của repository.