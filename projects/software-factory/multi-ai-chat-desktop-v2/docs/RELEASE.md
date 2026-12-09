# Quy trình phát hành

> Trạng thái dự án: **đóng băng tính năng**. Các bản phát hành sau chỉ dành cho việc duy trì khả năng tương thích với nhà cung cấp, bảo mật, sửa lỗi làm hỏng quá trình dựng và các vấn đề thiết yếu cho phát hành.

Quy trình phát hành được kích hoạt bằng thẻ phiên bản. Bạn đẩy một thẻ phiên bản; CI dựng ứng dụng cho cả ba nền tảng và tạo một GitHub Release ở trạng thái **bản nháp**, đính kèm các gói cài đặt. Bạn rà soát bản nháp rồi nhấn **Publish release** khi đã sẵn sàng. Quy trình không tự tạo thẻ và không tự động phát hành.

Example:

```sh
git tag -a multi-ai-chat-desktop-v1.9.9-beta.5 -m "MultiAIChat Desktop v1.9.9-beta.5"
git push origin multi-ai-chat-desktop-v1.9.9-beta.5
```

Sau đó chờ các tác vụ macOS, Windows và Linux hoàn tất; mở bản nháp Release trên GitHub; xác minh tệp NSIS `.exe`, `.dmg` và gói cập nhật macOS, cùng `.AppImage` cho Linux; rồi nhấn **Publish release**. Bản phát hành vẫn giữ trạng thái phát hành trước. Khi phát hành, một tác vụ sẽ sao chép `latest.json` sang bản phát hành riêng cho ứng dụng `multi-ai-chat-desktop-updates`, nhờ đó các bản phát hành không liên quan trong kho mã đa dự án không thể làm thay đổi kênh cập nhật của ứng dụng này. Bản dựng đầu tiên có hỗ trợ cập nhật phải được cài đặt thủ công. Để hủy một bản dựng, hãy xóa bản nháp và thẻ tương ứng. Chưa có nội dung nào được công khai cho đến khi bạn phát hành.

## Phiên bản lấy từ thẻ

Quy trình trong kho mã đa dự án chỉ chạy với các thẻ `multi-ai-chat-desktop-v*`. Phiên bản trong thẻ phải khớp với phiên bản ở `package.json`, `src-tauri/tauri.conf.json` và `src-tauri/Cargo.toml`. CI xác minh mã, tạo các gói cập nhật Tauri cho Windows NSIS, macOS DMG và Linux AppImage, sau đó tạo bản nháp Release kèm `latest.json`. Quy trình không tự động phát hành.

Mỗi thẻ phiên bản tạo một bản nháp Release kèm các gói cập nhật đã ký cho Windows, macOS Apple Silicon và Linux. Người kiểm thử không thể tải bản nháp cho đến khi người duy trì rà soát và phát hành. Bản dựng đầu tiên có hỗ trợ cập nhật phải được cài thủ công; các bản đã phát hành tiếp theo có thể cập nhật ứng dụng đó.

## Sản phẩm do CI tạo

- Windows: bộ cài NSIS `.exe` và gói cập nhật đã ký.
- Linux: `.AppImage`.
- macOS: `.dmg` được ký theo phương thức ad-hoc cùng các gói cập nhật `.app.tar.gz` và `.sig`; CI gắn kết DMG và xác minh nghiêm ngặt chữ ký của `.app` bên trong.

Trình cập nhật Tauri nhắc người dùng đã cài ứng dụng khi khởi động và chỉ cài các gói được ký bằng khóa cập nhật đã cấu hình. Các bản Windows dạng portable, nếu được tạo riêng, vẫn chỉ có thể cập nhật thủ công. Trình cập nhật không thấy bản nháp Release; hãy phát hành sau khi đã rà soát các gói. Quy trình sau phát hành sẽ sao chép `latest.json` sang bản phát hành chứa tệp kê khai dành riêng cho dự án.

## Lưu ý cho người dùng

- Chữ ký của trình cập nhật xác minh tính toàn vẹn của gói cập nhật nhưng không xác nhận danh tính nhà phát hành của hệ điều hành. Hiện tại, các gói Windows chưa được ký nên SmartScreen có thể cảnh báo; người dùng chỉ chọn More info -> Run anyway khi tin tưởng nguồn tải.
- Bản Windows portable cần Microsoft Edge WebView2 Evergreen Runtime.
- Các gói macOS dùng danh tính ký ad-hoc của Tauri nhưng chưa được công chứng (notarize). Sau khi thử mở ứng dụng một lần, người dùng vào System Settings -> Privacy & Security -> Security -> Open Anyway. Tùy chọn này thường khả dụng trong khoảng một giờ. Không được phân phối lại `v1.0.0` vì bản này được tạo mà không có chữ ký gói.

## Kiểm chứng cuối cùng

- Chạy `pnpm verify` (bao gồm `pnpm agent:verify`), kiểm thử Rust, `cargo fmt -- --check` và `cargo clippy --all-targets -- -D warnings`.
- Xác thực `agent-release.json` theo lược đồ; xác nhận nội dung của cả hai Skill vẫn đồng bộ và chỉ thực thi khi được yêu cầu rõ ràng; kiểm tra `node scripts/agent/launch.mjs --dry-run --json` không ghi dữ liệu. Luồng chạy từ mã nguồn không bao giờ cài điều kiện tiên quyết lên máy chủ hoặc tạo gói phát hành.
- Xác nhận cấu hình khả năng mặc định chỉ nhắm đến `webviews:["main"]`, không có mục `windows` hoặc `remote`, và khung điều khiển đã đóng gói vẫn hỗ trợ kiểm tra cập nhật và xuất dữ liệu theo CSP sản xuất.
- Xác nhận kiểm thử bộ chuyển đổi từ xa cho phép thay đổi bộ chọn/thời gian trong phạm vi URL đã đóng gói và từ chối mở rộng phạm vi nhà cung cấp/đăng nhập/đối sánh/SSO.
- Chỉ cập nhật [`docs/COMPATIBILITY.md`](./COMPATIBILITY.md) bằng bằng chứng thực tế đã quan sát. Kết quả đóng gói CI không chứng minh ứng dụng đã được khởi chạy trên thiết bị người dùng.
- Trước khi phát hành, kiểm tra nhanh các gói Windows. Trên Apple Silicon, xác nhận lần khởi chạy đầu tiên và đăng nhập vào cả bốn nhà cung cấp; đặc biệt, yêu cầu Grok vượt qua bước xác minh Cloudflare với bản phát hành ứng viên. Linux chỉ được xác minh bằng CI cho đến khi có báo cáo thử nghiệm trên thiết bị thực.

## Chính sách phân phối và cập nhật

- Định danh cuối cùng là `com.tedh.multiaichat`.
- GitHub Releases là kênh cập nhật cho các bản đã cài. Ứng dụng kiểm tra khi khởi động và cho phép người dùng cài bản cập nhật đã ký ngay hoặc sau; trình cập nhật chỉ thấy bản phát hành sau khi nó được công khai.
- Thẻ trong kho mã cũng chứa tệp kê khai và Skills của Agent-Ready Source Release, nhưng chúng chỉ khởi chạy `tauri dev` từ bản mã nguồn đã được tin cậy. Chúng không phải gói cài đặt, vùng chứa, trình cập nhật hay công cụ cài đặt phần mềm lên máy chủ. Xem [`AGENT-READY-SOURCE-RELEASE.md`](./AGENT-READY-SOURCE-RELEASE.md).
- Việc ký Windows Authenticode, macOS Developer ID/công chứng (notarization) và chương trình phân phối riêng qua trình quản lý gói nằm ngoài phạm vi. Ký ad-hoc trên macOS là yêu cầu cơ bản để bảo đảm tính toàn vẹn của gói, không phải chương trình xác minh danh tính/công chứng.
- Mỗi thẻ phát hành phải vượt qua `pnpm verify`, `cargo clippy -- -D warnings` trên nhiều nền tảng và quy trình tạo gói cho cả ba nền tảng trước khi phát hành bản nháp.
