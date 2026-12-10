# Đóng góp cho dự án

Trước khi mở pull request, hãy đọc [Chính sách bảo mật](./SECURITY.md) và bằng chứng hiện tại trong [Ma trận tương thích](./docs/COMPATIBILITY.md). Tuyệt đối không đính kèm cookie, token, dữ liệu tài khoản, nội dung hội thoại, HTML của nhà cung cấp hoặc tệp hồ sơ cục bộ.

## Quy trình chuẩn cho Pull Request của Adapter

Adapter nằm trong `adapters/*.json` và phải vượt qua kiểm tra theo `adapters/schema.json`.

Khi cập nhật bộ chọn:
1. Chỉ thay đổi adapter của nhà cung cấp bị ảnh hưởng, trừ khi có chủ đích thay đổi schema.
2. Giữ nguyên ngữ nghĩa thứ tự của bộ chọn: kết quả khớp đầu tiên được ưu tiên.
3. Giữ nguyên `schemaVersion`, trừ khi có thay đổi về khả năng tương thích của bộ phân tích.
4. Tăng `adapterVersion` khi cập nhật nội dung.
5. Giữ `urls.app`, `urls.login`, `urls.match` và `urls.ssoMatch` trong phạm vi URL đã được đóng gói cùng ứng dụng. Phạm vi mới hoặc rộng hơn cần có bản phát hành ứng dụng và đánh giá bảo mật; cập nhật nóng từ xa sẽ bị từ chối nếu làm mở rộng phạm vi.
6. Kiểm tra nhanh đăng nhập, chèn prompt, gửi tự động, phát hiện hoàn tất, thu nhận phản hồi và hành vi tạo phiên mới. Kiểm tra cả trường hợp hoàn tất chỉ có hình ảnh nếu được hỗ trợ.
7. Chạy `pnpm verify` và `cargo test --manifest-path src-tauri/Cargo.toml adapters::tests`.

Thêm nhà cung cấp mới không chỉ là thêm adapter. Danh mục được định nghĩa trong mã hiện có: `meta`, `chatgpt`, `claude`, `gemini`, `grok`, `deepseek`, `qwen`, `copilot`, `kimi`, `perplexity`, `aistudio`, `notebooklm` và `scispace`. Người dùng có thể bật bất kỳ tập con nào (tối thiểu hai dịch vụ), chọn một nhà cung cấp đã bật làm chế độ dự phòng và sử dụng các nhà cung cấp đã bật còn lại. Meta AI được bật mặc định; Claude là lựa chọn dự phòng mặc định. Thêm nhà cung cấp khác đòi hỏi cập nhật đồng bộ adapter, host, giao diện, kiểm thử và đánh giá bảo mật.

Sử dụng biểu mẫu issue dành cho adapter và checklist pull request của repository để báo cáo có thể tái lập và an toàn về quyền riêng tư. Lỗ hổng bảo mật phải được báo cáo riêng tư theo [Chính sách bảo mật](./SECURITY.md), không thông qua issue adapter công khai.

## Quy trình chuẩn cho hợp đồng phát hành mã nguồn dành cho Agent

Kênh mã nguồn sẵn sàng cho Agent là một bề mặt sản phẩm được duy trì chính thức. Hãy đọc [agent-release.json](./agent-release.json) và [Hợp đồng phát hành mã nguồn dành cho Agent](./docs/AGENT-READY-SOURCE-RELEASE.md) trước khi thay đổi manifest, schema hoặc `scripts/agent/`.

1. Giữ `agent-release.json`, schema, package scripts, lifecycle scripts và contract tests đồng bộ. Tăng phiên bản hợp đồng khi có thay đổi giao diện không tương thích.
2. Duy trì cơ chế chỉ thực thi khi được gọi rõ ràng. Việc mở repository tuyệt đối không được tự khởi chạy mã hoặc cài đặt bất cứ thứ gì.
3. Tách biệt thao tác trong phạm vi dự án với thay đổi trên máy chủ. Lifecycle scripts không được cài/gỡ công cụ host hoặc gói toàn cục, nâng quyền, sửa `PATH`/profile/cài đặt bảo mật hay tự động rollback.
4. Giữ nguyên đầu ra stdout gồm đúng một đối tượng JSON, các mã thoát đã tài liệu hóa, bằng chứng READY của lần chạy hiện tại và hành vi dừng đã xác minh danh tính. Chỉ tạo tiến trình không đồng nghĩa với sẵn sàng.
5. Cập nhật khai báo tác động phụ và quyền riêng tư mỗi khi script ghi vào đường dẫn mới, dùng cache chia sẻ mới hoặc truy cập dữ liệu ứng dụng mới.
6. Chạy `pnpm agent:verify`, `node scripts/agent/launch.mjs --dry-run --json` và `pnpm verify`. CI sẽ chạy lại contract tests trên Windows, macOS và Linux.
7. Không thêm tích hợp khởi chạy riêng cho từng nhà cung cấp, Docker, runtime Agent nhúng, daemon, tạo trình cài đặt, truy cập thông tin xác thực, tải log lên hoặc thao tác quản lý gói trên host vào kênh này nếu chưa có quyết định sản phẩm rõ ràng.
