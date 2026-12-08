# Bộ kỹ năng Superpowers của dự án

Dự án sử dụng 15 kỹ năng từ `obra/superpowers`, được khóa phiên bản trong
`skills-lock.json` tại commit upstream `22f0b463e7a5e579904dd6211a520321035526f7`.
Các bản đã cài có chỉnh sửa cục bộ có chủ đích: loại bỏ những lệnh bắt buộc phụ thuộc
nhà cung cấp cụ thể và bổ sung phương án dự phòng nhận biết năng lực cho trợ lý miễn phí
và trợ lý đơn Agent, đặc biệt là Junie.

## Vị trí các Skill

- `.agents/skills` là nguồn dùng chung cho các trợ lý hỗ trợ quy ước Agent Skills.
- `.junie/skills` là bản đồng bộ để Junie có thể tự phát hiện 15 Skill đó.
- `ui-ux` được duy trì riêng, không thuộc bộ Superpowers này và không được lệnh đồng bộ Junie sao chép.

Sau khi thay đổi một Skill Superpowers trong `.agents/skills`, chạy
`pnpm skills:sync-junie` để làm mới bản đồng bộ cho Junie. Lệnh đồng bộ đọc các mục
`obra/superpowers` trong `skills-lock.json`, sao chép toàn bộ thư mục Skill bao gồm
references và scripts, đồng thời giữ nguyên các Skill Junie không liên quan.

Lệnh chỉ tạo lại đúng 15 thư mục đích tương ứng. Vì vậy, hãy chỉnh sửa nguồn dùng chung,
không tùy biến các bản được sinh ra trong `.junie/skills`; các tệp cũ không còn tồn tại
trong thư mục Superpowers được đồng bộ sẽ bị xóa.

## Cập nhật từ upstream

`skills-lock.json` lưu commit nguồn upstream và hash của snapshot gốc đã cài. Vì các bản
trong dự án được điều chỉnh có chủ đích, những hash đó mô tả baseline upstream, không phải
nội dung cục bộ hiện tại. Hãy xem các bản cục bộ là một fork được duy trì riêng: không chạy
cập nhật upstream tự động theo cách ghi đè chúng.

Khi đồng bộ phiên bản upstream mới, hãy đối chiếu với commit đã ghi nhận, xem xét các tệp
thay đổi, giữ lại những chỉnh sửa về tính tương thích đa nền tảng, sau đó cập nhật metadata
nguồn gốc một cách có chủ đích.

## Quy tắc tính tương thích

Các Skill dùng chung giữ nguyên quy trình cốt lõi nhưng không giả định có một model, API trả
phí, slash command, trình duyệt, tích hợp MCP, shell hay subagent cụ thể nào. Chỉ sử dụng
năng lực tùy chọn khi trợ lý hiện tại thực sự cung cấp chúng; nếu không, áp dụng phương án
dự phòng chạy đơn Agent, chỉ dùng văn bản hoặc tương thích shell của Skill. Không được tuyên
bố đã sử dụng một năng lực hay chạy một bài kiểm thử nếu không có bằng chứng.

Một số tệp tham chiếu riêng cho nhà cung cấp upstream vẫn được giữ để bảo toàn nguồn gốc.
Chúng được đánh dấu là legacy và không được liên kết từ các quy trình portable; hãy dùng
những tài liệu tham chiếu trung lập với Agent.
