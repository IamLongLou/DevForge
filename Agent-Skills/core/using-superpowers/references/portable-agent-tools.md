# Hướng dẫn công cụ tương thích với nhiều Agent

Dùng tài liệu tham khảo này với các Skill Superpowers dùng chung trên mọi trợ lý, bao gồm cả Junie.

## Tìm và áp dụng Skill

- Xem `SKILL.md` trong từng thư mục là điểm bắt đầu của Skill; đối chiếu `name` và `description` với nhiệm vụ hiện tại.
- Junie tự tìm Skill của dự án tại `.junie/skills/<skill-name>/SKILL.md`. Trợ lý khác có thể dùng `.agents/skills`; kho mã nguồn này giữ cùng nội dung Skill ở cả hai vị trí.
- Cụm `superpowers:<skill-name>` là tên một Skill khác. Đừng nhập cụm đó như lệnh, trừ khi trợ lý hiện tại cung cấp rõ lệnh tương ứng.
- Ưu tiên chỉ dẫn của người dùng và dự án hiện tại hơn thiết lập mặc định không bắt buộc của Skill.

## Kiểm tra khả năng trước khi sử dụng

- Chỉ dùng công cụ được hiển thị là có sẵn trong phiên trợ lý hiện tại. Không tự bịa tên công cụ, mã Agent, lệnh dạng dấu gạch chéo, biến môi trường hay điều khiển trình duyệt.
- Giao việc, tác nhân con, rà soát độc lập, MCP, tương tác trình duyệt và tiến trình nền chạy lâu đều là tùy chọn. Nếu không có khả năng nào, hãy dùng phương án thay thế một Agent hoặc chỉ xử lý văn bản được nêu trong Skill và nói rõ nếu bước rà soát không độc lập.
- Chuyển ví dụ dòng lệnh sang đúng trình thông dịch hiện có. Không chạy cú pháp Bash trong PowerShell hoặc mặc định rằng có sẵn trình khởi chạy.
- Nêu rõ chi phí: không gọi API mô hình trả phí, cài dịch vụ mất phí hoặc chuyển sang mô hình trả phí nếu người dùng chưa cho phép cụ thể. Không suy đoán giá hoặc khả năng cung cấp mô hình.
- Không bao giờ tuyên bố đã chạy công cụ hay bước kiểm chứng nếu thực tế chưa chạy và chưa có bằng chứng trả về.

## Phương án thay thế tương thích rộng

| Khả năng tùy chọn | Phương án thay thế |
|---|---|
| Điều phối tác nhân con | Làm tuần tự trong ngữ cảnh hiện tại; ghi chú tập trung và tự rà soát kết quả. |
| Người rà soát mã độc lập | Chạy các bước kiểm tra được liệt kê, đối chiếu diff với kế hoạch và nói rõ đây là bước tự rà soát. |
| Trình duyệt hoặc công cụ hỗ trợ trực quan | Trình bày bản phác thảo, bảng hoặc sơ đồ bằng văn bản; không khởi chạy máy chủ nếu người dùng chưa đồng ý và môi trường hiện tại không chạy được an toàn. |
| MCP hoặc công cụ riêng của nhà cung cấp | Dùng phương án thay thế có tài liệu và sẵn có, hoặc giải thích phần không khả dụng rồi dừng trước khi tuyên bố hoàn tất. |
| Hỗ trợ tiến trình nền | Khi phù hợp, chạy trực tiếp ở chế độ nền trước mặt; nếu không, bỏ qua quy trình tùy chọn thay vì mặc định tiến trình sẽ tiếp tục chạy. |