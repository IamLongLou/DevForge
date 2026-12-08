# Chính sách bảo mật

## Các phiên bản được hỗ trợ

Bản vá bảo mật được duy trì trên nhánh `main` mới nhất và GitHub Release mới nhất đã phát hành. Người dùng phiên bản cũ có thể được yêu cầu nâng cấp trước khi báo cáo được điều tra.

| Phiên bản | Được hỗ trợ |
|---|---|
| Bản phát hành mới nhất | Có |
| Nhánh `main` hiện tại | Có |
| Các bản phát hành cũ hơn | Không |

## Báo cáo lỗ hổng

Không tạo issue công khai để báo cáo lỗ hổng và không đưa cookie, dữ liệu tài khoản, nội dung hội thoại, HTML trang của nhà cung cấp, access token hoặc tệp hồ sơ cục bộ vào báo cáo.

Khi khả dụng, hãy dùng biểu mẫu riêng tư **Report a vulnerability** trong tab Security của repository trên GitHub. Nếu không có chức năng này, gửi email đến [TED@TED-H.com](mailto:TED@TED-H.com) với tiêu đề `[security] multi-ai-chat-desktop`.

Vui lòng cung cấp:
- phiên bản ứng dụng, commit, hệ điều hành và kiểu cài đặt bị ảnh hưởng;
- các bước tái hiện tối thiểu, ưu tiên dùng dữ liệu thử nghiệm và tài khoản nhà cung cấp dùng một lần;
- ranh giới bảo mật mong đợi và hành vi thực tế quan sát được;
- thông tin liệu cookie của nhà cung cấp, tệp cục bộ, lệnh Tauri, cập nhật adapter hay chẩn đoán được xuất ra có liên quan hay không;
- biện pháp giảm thiểu được đề xuất và mức độ khẩn cấp về thời điểm công bố (nếu có).

Đây là dự án mã nguồn mở đã đóng băng tính năng, được duy trì theo nỗ lực tốt nhất; dự án không cam kết SLA phản hồi. Báo cáo có nguy cơ làm lộ dữ liệu người dùng hoặc vượt qua ranh giới tin cậy cục bộ/từ xa sẽ được ưu tiên.

## Ranh giới bảo mật

- Trang của nhà cung cấp là nội dung từ xa không đáng tin cậy. Các webview `ai-<provider>` không được cấp Tauri capability hoặc quyền `remote.urls`.
- Chỉ webview điều khiển cục bộ `main` được đóng gói cùng ứng dụng mới nhận capability gọi lệnh ứng dụng. Các lệnh Rust cũng xác minh webview điều khiển gọi chúng.
- Giao diện điều khiển được đóng gói sử dụng Content Security Policy dành cho môi trường production. Môi trường development tắt CSP để phục vụ máy chủ Vite cục bộ.
- Cập nhật adapter từ xa chỉ là dữ liệu JSON. Chúng có thể cập nhật selector, chiến lược nhập/gửi đã được phê duyệt và thời gian chờ, nhưng không thể mở rộng phạm vi URL của nhà cung cấp, đăng nhập, match hoặc SSO đã đóng gói.
- Cookie và hồ sơ nhà cung cấp được lưu trong thư mục dữ liệu ứng dụng cục bộ. Dự án không có máy chủ hội thoại, endpoint telemetry hay backend tài khoản.
- Cập nhật ứng dụng đã cài đặt được xác minh bằng khóa công khai updater trong `src-tauri/tauri.conf.json`. Khóa riêng updater chỉ được lưu trong tệp khóa cục bộ bị ignore và GitHub Actions Secret của repository; tuyệt đối không commit hoặc đưa khóa vào debug bundle. Chữ ký này xác minh tính toàn vẹn của bản cập nhật nhưng không thay thế chữ ký Windows Authenticode hoặc chứng thực notarization của Apple Developer ID.
- Debug bundle và bản xuất Markdown chỉ được tạo sau thao tác rõ ràng của người dùng. Báo cáo chẩn đoán adapter không bao gồm văn bản trang, giá trị đầu vào, cookie, storage, query string hoặc fragment.

Bảo mật tài khoản nhà cung cấp, khả năng cung cấp dịch vụ của họ, điều khoản của họ, lỗ hổng của browser engine và máy tính cục bộ đã bị xâm nhập nằm ngoài ranh giới bảo mật của ứng dụng này.
