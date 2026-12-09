# Chẩn đoán phiên: <mã phiên>

Đường dẫn báo cáo: ~/.superpowers/diagnosing-superpowers/<mã-phiên>/report.md
Được viết lúc: <dấu thời gian ISO>

## 1. Mô tả vấn đề (BẮT BUỘC)

<Sao chép từ hồ sơ ca.>

## 2. Kết luận phân loại ban đầu (BẮT BUỘC)

<Bằng chứng cho thấy điều gì đã xảy ra quanh vấn đề được báo cáo. Viết thành đoạn, trích dẫn `đường-dẫn:dòng` sau mỗi nhận định. Nêu độ tin cậy: cao / trung bình / thấp và điều gì sẽ làm tăng độ tin cậy. Không đưa ra nhận định về việc Superpowers nên làm gì.>

## 3. Môi trường (BẮT BUỘC)

- Hệ điều hành:
- Môi trường chạy và phiên bản:
- Các mô hình đã thấy:
- Thư mục cài Superpowers / phiên bản / mã Git:
- Các tệp Skill đã đọc hoặc chèn vào (bảng sha1 từ hồ sơ ca):
- Phần bổ trợ, tiện ích mở rộng, máy chủ MCP khác:
- Các tệp chỉ dẫn hiện diện (chỉ ghi đường dẫn):

Gắn nhãn từng trường môi trường và quan sát Skill là bằng chứng lịch sử, ảnh chụp chưa xác minh, quan sát hiện tại hoặc chưa rõ, đồng thời ghi vị trí bằng chứng hỗ trợ.

## 4. Các phiên đã kiểm tra (BẮT BUỘC)

| Vai trò | Mã phiên | Đường dẫn tuyệt đối | Số dòng | Số byte |
|---|---|---|---|---|

Các phiên ứng viên bị loại: <mã — đường dẫn — lý do bị loại>, hoặc "không có".

## 5. Dòng thời gian (BẮT BUỘC)

Mỗi lời nhắc do con người nhập tương ứng với một dòng. Cột Sự kiện liệt kê Skill đã gọi, tác nhân con được điều phối, rút gọn ngữ cảnh, lỗi, tiếp tục phiên hoặc hủy.

| Lượt | Dòng | Thời gian | Yêu cầu (một dòng) | Sự kiện |
|---|---|---|---|---|

## 6. Phát hiện (BẮT BUỘC, mỗi khía cạnh một mục con)

Mỗi phát hiện có dạng:
```
- phát hiện: <một câu>
  bằng chứng: <đường-dẫn:dòng> — "<trích dẫn ngắn>"
  lượt: <đầu>–<cuối>
  độ tin cậy: cao | trung bình | thấp
```
Nếu không có phát hiện ở một khía cạnh, ghi `không phát hiện — đã kiểm tra: <nội dung đã kiểm tra>`.

### 6.1 Dòng thời gian của Skill
### 6.2 Mức độ tuân theo kế hoạch
### 6.3 Công việc lặp lại
### 6.4 Trở ngại
### 6.5 Bằng chứng chất lượng
### 6.6 Mâu thuẫn với yêu cầu
### 6.7 Chi phí và thời gian
### 6.8 Phần bổ trợ và Skill khác đã dùng

## 7. Mức độ liên quan của Superpowers (BẮT BUỘC)

không có dấu hiệu | có thể | nhiều khả năng

Dòng bằng chứng: <danh sách đường-dẫn:dòng>. Mục này chỉ nêu mức độ liên quan, không xác định lỗi và không đề xuất thay đổi.

## 8. Ghi chú về phạm vi kiểm tra (BẮT BUỘC)

- Chưa đọc: <khoảng dòng, tệp và lý do>
- Tính năng môi trường chạy không khả dụng: <danh sách hoặc không có>
- Phiên còn đang chạy khi đọc: có/không
- Người phối hợp cần tự kiểm tra: <danh sách hoặc không có>

## 9. Các phiên tương tự (chỉ khi được yêu cầu)

| Mã phiên | Đường dẫn | Ngày | Môi trường chạy | Điểm tương đồng | Điểm không tương đồng |
|---|---|---|---|---|---|
