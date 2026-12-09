Tiêu đề: <Skill hoặc triệu chứng>: <một dòng mô tả điều quan sát được> (<môi trường chạy>)

- [x] Đã tìm các issue hiện có và xác nhận đây không phải nội dung trùng lặp (cụm từ tìm kiếm: <từ khóa>; nội dung gần nhất: <tiêu đề #n hoặc "không có">)

## Người lập báo cáo này là ai? (bắt buộc)

<mô hình và môi trường chạy của phiên này>, thay mặt <cách người phối hợp muốn được gọi, hoặc "người phối hợp của tôi">, người đã yêu cầu: "<yêu cầu trong phiên này dẫn đến chẩn đoán hoặc issue, đã che thông tin nhạy cảm>"

## Tóm tắt do con người viết (bắt buộc, dưới 200 từ)

<Dùng nguyên văn lời của người phối hợp về sự cố và kết quả đáng lẽ phải xảy ra. Hãy hỏi họ; nếu còn chỗ giữ mẫu thì issue chưa sẵn sàng để gửi. Nếu nội dung quá dài, đề nghị họ rút gọn thay vì tự sửa lời.>

## Môi trường (bắt buộc)

| Trường | Giá trị | Nguồn gốc / bằng chứng hỗ trợ |
|---|---|---|
| Phiên bản Superpowers | <phiên bản> (<sha hoặc "không phải bản checkout">) | <bằng chứng lịch sử / ảnh chụp chưa xác minh / quan sát hiện tại / chưa rõ>; <vị trí> |
| Trợ lý hoặc môi trường chạy | <tên hoặc "chưa rõ"> | <nhãn>; <vị trí> |
| Phiên bản môi trường chạy | <phiên bản> | <nhãn>; <vị trí> |
| Mô hình và phiên bản | <các mã mô hình đã thấy> | <nhãn>; <vị trí> |
| Tất cả phần bổ trợ đã cài | <danh sách> | <nhãn>; <vị trí> |
| Hệ điều hành và dòng lệnh | <phiên bản hệ điều hành>, <dòng lệnh> | <nhãn>; <vị trí> |

## Đây là lỗi của Superpowers hay của nền tảng?

- [ ] Đã xác nhận sự cố không xảy ra khi không cài Superpowers.

Cách xác minh sự cố không tái hiện khi không có Superpowers:
<"Chưa thử", hoặc mô tả việc người phối hợp đã chạy mà không có Superpowers và kết quả, kèm đường dẫn bản ghi nếu có. Chỉ đánh dấu ô trên khi bản ghi cho thấy sự cố không lặp lại.>

Bằng chứng liên quan được nêu bên dưới; bằng chứng này không tự chứng minh nguyên nhân.

## Điều gì đã xảy ra?

<Mô tả vấn đề, sau đó nêu kết quả phân loại ban đầu với trích dẫn `đường-dẫn:dòng` được chuyển thành `dòng <n> của bản ghi`.>

## Các bước tái hiện

1. <lời nhắc đầu tiên của con người, đã che thông tin nhạy cảm>
2. <các lượt dẫn đến sự cố, mỗi lượt một dòng>
3. <hiện tượng quan sát được>

## Hành vi mong đợi

<trích từ mô tả vấn đề>

## Hành vi thực tế

<trích từ kết quả phân loại ban đầu>

## Nhật ký gỡ lỗi hoặc bản ghi hội thoại

Mã phiên: <các mã>. Bản lưu trữ cục bộ đã cung cấp: <đường dẫn, cấp độ che thông tin <mức> | chưa tạo>. Gói đính kèm: <không khẳng định; chỉ đính kèm sau khi được duyệt>.
Theo báo cáo chẩn đoán, mức độ liên quan của Superpowers: <có thể | nhiều khả năng>, với bằng chứng tại <các dòng bản ghi>. Báo cáo này không đề xuất cách sửa.

---
Được lập bằng Skill `diagnosing-superpowers`. Mô hình và môi trường chạy dùng để lập issue nằm trong mục “Người lập báo cáo”; mô hình, môi trường chạy, phiên bản và phần bổ trợ của phiên được chẩn đoán nằm trong bảng Môi trường.
