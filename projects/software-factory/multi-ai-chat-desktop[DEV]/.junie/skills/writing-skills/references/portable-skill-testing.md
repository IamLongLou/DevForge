# Kiểm thử Skill trên nhiều Agent

Dùng hướng dẫn này khi thay đổi hành vi của Agent Skill. Hướng dẫn phân biệt những bước có thể kiểm tra cục bộ với bằng chứng cần đến một trợ lý khác.

## 1. Nêu hành vi mong đợi

Viết tình huống ngắn có thể làm lộ điểm thiếu sót, kèm hành vi mà Skill cần hướng trợ lý thực hiện. Ưu tiên nhiệm vụ thực tế thay vì câu hỏi chỉ yêu cầu trợ lý nhắc lại quy tắc của Skill.

## 2. Xác định nội dung có thể kiểm thử

- Nếu có trợ lý độc lập ở phiên mới và người dùng đồng ý cho sử dụng, hãy chạy tình huống khi chưa có Skill, ghi lại hành vi thực tế, sau đó chạy lại với Skill và so sánh.
- Nếu không có trợ lý độc lập, tự đối chiếu tình huống với nội dung mới. Ghi rõ đây là tự rà soát; việc này không chứng minh mô hình khác sẽ tuân theo Skill.
- Không gọi API trả phí, tự bịa tác nhân con hoặc chọn mô hình mà trợ lý hiện tại không cung cấp.

## 3. Chọn cách kiểm tra phù hợp với Skill

| Loại Skill | Cách kiểm tra hữu ích |
|---|---|
| Quy tắc kỷ luật hoặc an toàn | Tạo tình huống dễ khiến trợ lý bỏ qua quy tắc; xem bước bắt buộc có được nêu rõ hay không. |
| Kỹ thuật | Áp dụng vào một trường hợp cụ thể và một trường hợp biên. |
| Mẫu | Kiểm tra cả trường hợp cần áp dụng và trường hợp không cần áp dụng. |
| Tài liệu tham khảo | Xác minh tên, ví dụ, liên kết cục bộ và một thao tác tra cứu đại diện. |

Với văn bản định hướng hành vi, hãy so sánh với trường hợp không có hướng dẫn nếu có trợ lý độc lập. Số lần lặp cần phù hợp với rủi ro và hạn mức sử dụng miễn phí; không có số mẫu tối thiểu chung. Đọc từng mẫu trước khi kết luận.

## 4. Kiểm tra chính tài liệu

- Giữ siêu dữ liệu `name` và `description` hợp lệ, đồng thời bảo toàn điều kiện kích hoạt dự kiến.
- Kiểm tra liên kết cục bộ và các tệp được tham chiếu.
- Chỉ dùng khả năng trợ lý hiện tại thực sự cung cấp; nếu quy trình là tùy chọn, hãy nêu phương án thủ công hoặc chỉ dùng một Agent.
- Báo cáo kiểm tra tĩnh, tự rà soát và kiểm thử hành vi độc lập như các loại bằng chứng riêng biệt.

## 5. Nêu trung thực các giới hạn

Nếu không thể chạy kiểm thử độc lập, hãy nói rõ hành vi giữa các Agent chưa được xác minh. Chỉ đọc nội dung không đủ căn cứ để tuyên bố Skill đã được chứng minh, không thể bị phá vỡ hoặc tương thích với mọi mô hình.