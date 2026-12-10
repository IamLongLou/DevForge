# Junie MCP Broker (PoC)

MCP server nhỏ để nhiều phiên Junie trên **cùng một máy** cùng xem task, nhận việc, ghi tiến độ và nộp kết quả. Mỗi phiên khởi chạy một tiến trình `stdio` riêng; các tiến trình chia sẻ cùng SQLite tại `%LOCALAPPDATA%\DevForge\JunieMcpBroker\broker.sqlite` trên Windows (hoặc thư mục dữ liệu người dùng tương ứng trên macOS/Linux).

Broker không gửi prompt vào panel Junie đang mở, không đánh thức panel, không chạy shell/Git và không merge/publish thay người dùng. Các tiến trình Junie CLI worker chủ động nhận task từ SQLite; approval của broker là cổng quy trình chứ không phải ranh giới bảo mật chống lại tiến trình khác chạy cùng tài khoản.

Dispatcher tùy chọn bên dưới có thể tự khởi chạy **các tiến trình Junie CLI mới** cho task đã duyệt. Nó không điều khiển các panel Junie Lite đang mở trong RustRover.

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

Khởi động lại/kết nối lại Junie nếu cần, sau đó xác nhận server hiện hoạt động và có các tools `manager_create_plan`, `manager_approve_plan`, `manager_get_orchestration`, `manager_wait_for_updates`, các tool hỏi đáp manager/worker, cùng các tool task/heartbeat.

## Quy trình chỉ cần làm việc với manager

1. Bạn giao yêu cầu cho panel Junie tổng quản. Manager tạo kế hoạch và các task con bằng `manager_create_plan`; kế hoạch cùng task con ở trạng thái `proposed` nên worker chưa thể nhận.
2. Manager trình bày phạm vi và từng task cho bạn. Chỉ sau khi bạn đồng ý rõ ràng trong chat, manager gọi `manager_approve_plan`; lúc đó task con chuyển sang `approved` và dispatcher có thể giao cho worker CLI. Đây là quy ước workflow mà agent cần tuân theo, không phải xác thực người dùng ở tầng broker.
3. Worker báo tiến độ/kết quả và có thể hỏi manager qua broker. Manager dùng `manager_wait_for_updates`, trả lời qua tool manager, rồi gọi `manager_complete_orchestration` để lưu bản tổng hợp. Bạn không cần chuyển task hay chép phản hồi giữa các phiên.
4. Manager panel phải còn hoạt động và tiếp tục chờ qua MCP để tự phản hồi câu hỏi/tổng hợp; broker không đánh thức panel đang idle. Dashboard bên dưới cho phép xem trạng thái và kết quả ngay cả khi chưa có bản tổng hợp của manager.

Task thường có trạng thái `proposed → approved → claimed → in_progress → submitted → accepted`; Owner có thể chuyển `submitted → changes_requested`, để worker cập nhật và nộp lại. Với task con, `manager_approve_plan` mở toàn bộ task của kế hoạch sau khi bạn đồng ý kế hoạch. Chấp nhận kết quả không cấp quyền merge.

## Dashboard chỉ đọc

Từ thư mục broker, chạy:

```powershell
npm run dashboard
```

Mở địa chỉ được in ra (mặc định `http://127.0.0.1:4317`). Dashboard tự làm mới mỗi 5 giây, hiển thị trạng thái orchestration, workers, câu hỏi đang chờ, kết quả worker và bản tổng hợp manager đã lưu. Nó chỉ lắng nghe trên loopback và chỉ cung cấp `GET`; không thể duyệt task hay chạy lệnh. Có thể đổi cổng bằng `npm run dashboard -- --port 4321` hoặc biến `DEVFORGE_BROKER_DASHBOARD_PORT`.

## Tools

| Tool | Mục đích |
|---|---|
| `create_task` | Tạo task đề xuất; chưa được worker nhận trước khi Owner duyệt. |
| `manager_create_plan` | Tạo orchestration và task con ở trạng thái chờ duyệt. |
| `manager_approve_plan` | Mở task con cho worker sau khi manager nhận được sự đồng ý rõ ràng của bạn trong chat. |
| `manager_get_orchestration`, `manager_wait_for_updates` | Đọc trạng thái/kết quả hoặc chờ sự kiện mới. |
| `manager_list_questions`, `manager_mark_question_for_user`, `manager_answer_question` | Chuyển câu hỏi giữa worker, manager và bạn. |
| `manager_complete_orchestration` | Lưu bản tổng hợp cuối của manager để dashboard hiển thị. |
| `worker_ask_manager`, `worker_wait_for_answer` | Worker hỏi manager và chờ câu trả lời. |
| `list_tasks` | Liệt kê task, tùy chọn lọc theo trạng thái. |
| `get_task` | Đọc task cùng lịch sử tiến độ. |
| `claim_task` | Worker nhận một task đã duyệt; chỉ một worker nhận thành công. |
| `post_update` | Ghi tiến độ của worker được giao. |
| `submit_result` | Nộp tóm tắt và danh sách file để manager/Owner review; không merge/publish. |
| `worker_heartbeat` | Đăng ký/làm mới trạng thái hiện diện của worker (`worker_id`, tùy chọn `worker_name`). |
| `list_workers` | Liệt kê worker đã biết, `online` và thời điểm heartbeat gần nhất. |

Owner có thể xem danh sách từ terminal bằng `node D:\DevForge\projects\software-factory\junie-mcp-broker\broker.mjs owner workers`. Worker được xem là online nếu heartbeat trong 45 giây gần nhất; worker cũ vẫn hiện trong danh sách với `online: false`. Đây là trạng thái dựa trên heartbeat, không phải xác nhận kết nối mạng trực tiếp.

Các lệnh terminal của manager trong RustRover dùng cơ chế xác nhận sẵn có của Junie/IDE. Worker CLI là tiến trình riêng; trợ giúp Junie CLI ghi rõ terminal tools vẫn khả dụng ở chế độ non-interactive và không dùng xác nhận của RustRover. Dispatcher không thể hỏi bạn duyệt từng lệnh terminal, và worktree chỉ tách file chứ không giới hạn quyền hệ điều hành hay truy cập credential.

Để tránh khởi chạy nhầm, dispatcher từ chối chạy nếu thiếu `--workspace` cụ thể và cờ `--acknowledge-cli-terminal-access`. Cờ này chỉ xác nhận bạn đã hiểu ranh giới quyền, **không** tắt terminal tools, không tạo sandbox và không thay thế xác nhận từng lệnh. Chỉ bật worker tự động trong môi trường cách ly ở cấp hệ điều hành (ví dụ VM/tài khoản Windows giới hạn riêng); nếu cần xác nhận từng lệnh trong RustRover thì không dùng worker CLI.

## Dispatcher Junie CLI

Tài liệu JetBrains xác nhận Junie CLI hỗ trợ headless/piped input và Junie Lite có sẵn trong CLI khi đăng nhập bằng JetBrains account. Broker không gửi token hay thông tin đăng nhập; hãy cài CLI và xác thực riêng trước. Theo tài liệu hiện tại, Junie API-key authentication không bao gồm Junie Lite, và chưa có model ID Junie Lite ổn định được công bố công khai. Vì vậy dispatcher bắt buộc truyền model ID cụ thể bằng `--model` hoặc `JUNIE_MODEL`, không âm thầm rơi về model `Default`.

Tạo worktree riêng cho worker để tránh chỉnh sửa đồng thời cùng working tree (chạy một lần nếu chưa có):

```powershell
git worktree add -b junie-lite-worker-1 'D:\DevForge-worker-1' HEAD
```

Chỉ tiếp tục nếu worker được chạy trong môi trường OS cách ly như ghi ở phần quyền bên trên. Trong terminal dùng cho dispatcher, chọn model ID đã xác nhận bằng `junie --help` hoặc `/model`, rồi chỉ định rõ worktree riêng:

```powershell
$env:JUNIE_MODEL = 'MODEL_ID_DA_XAC_NHAN_TRONG_JUNIE_CLI'
npm --prefix 'D:\DevForge\projects\software-factory\junie-mcp-broker' run dispatch -- --worker-id JunieLite-cli-1 --workspace 'D:\DevForge-worker-1' --acknowledge-cli-terminal-access
```

Lệnh trên chạy tối đa một task rồi thoát. Dispatcher gửi heartbeat mỗi 15 giây trong lúc chạy task; nếu không có task nào thì không đăng ký online. Để giữ dispatcher chờ các task mới đã được Owner duyệt:

```powershell
npm --prefix 'D:\DevForge\projects\software-factory\junie-mcp-broker' run dispatch -- --worker-id JunieLite-cli-1 --workspace 'D:\DevForge-worker-1' --watch --acknowledge-cli-terminal-access
```

Có thể chỉ chạy một task bằng `--task-id <id>`, chọn executable bằng `--junie-cli <command>` hoặc `JUNIE_CLI`, và đặt thời gian chờ bằng `--timeout-ms`. CLI phải hỗ trợ `--model` và `--input-format text` như tài liệu Junie CLI. Prompt được gửi qua stdin; worker chỉ chạy task `approved`, hoặc task đã được Owner trả lại bằng `request-changes` cho cùng worker ID. Trên Windows, dispatcher gọi `.bat`/`.cmd` qua `cmd.exe` với `shell: false` để tránh cảnh báo Node `DEP0190`. Kết quả (kể cả lỗi chạy) được gửi về `submitted` để manager xem; dispatcher không approve, accept, merge hay publish. Với task manager plan, chỉ gọi `manager_approve_plan` sau khi bạn duyệt kế hoạch; task lẻ từ `create_task` vẫn do Owner duyệt bằng CLI tương tác.

Nếu worker lỗi, xem nội dung `owner show <task-id>`. Sau khi sửa cấu hình, Owner có thể `request-changes` task; dispatcher đang chạy với cùng worker ID sẽ thử lại. Nếu dùng `--watch`, dừng bằng `Ctrl+C`.

Tài liệu tham khảo: [Junie Lite](https://junie.jetbrains.com/docs/junie-lite.html), [Headless mode](https://junie.jetbrains.com/docs/junie-headless.html), [CLI reference](https://junie.jetbrains.com/docs/parameters.html).

## Chạy test

Từ thư mục này:

```powershell
npm test
```

Đây là PoC cục bộ: SQLite không đồng bộ giữa máy/tài khoản khác nhau; panel không tự được đánh thức; dashboard chỉ đọc; đồng ý kế hoạch trong chat là workflow gate chứ không thay thế kiểm soát quyền của Junie CLI, chính sách repository hoặc phê duyệt merge. Cờ terminal-access ở dispatcher cũng chỉ là bước xác nhận rủi ro, không phải sandbox hay cơ chế cấp/thu hồi quyền.