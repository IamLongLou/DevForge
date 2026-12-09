# Đồng bộ phiên bản Cargo trong workflow release

## Ý định

Khi tạo release từ tag `multi-ai-chat-desktop-v*`, workflow phải cập nhật phiên bản trong Rust package để các manifest và artifacts đều mang cùng phiên bản.

## Mục tiêu và ngoài phạm vi

- Cập nhật `[package].version` trong `src-tauri/Cargo.toml` cùng với `package.json` và `src-tauri/tauri.conf.json` trước khi chạy Rust tests/build.
- Bảo vệ hành vi bằng QA contract test và cập nhật `docs/RELEASE.md`.
- Không đổi cách lấy phiên bản từ tag; không sửa bản DEV, không tạo tag, và không chạy hoặc publish release thật.

## Phương án

1. **Mở rộng bước inject hiện có — được chọn:** cập nhật thêm đúng trường package version trong Cargo.toml, giữ nguyên luồng tag hiện tại và không thêm dependency.
2. **Cài TOML editing tool riêng:** có thể parse/ghi TOML có cấu trúc, nhưng thêm dependency/thiết lập cho một thao tác chỉ cần sửa trường package version.
3. **Yêu cầu đồng bộ thủ công:** không bảo đảm release dùng cùng phiên bản giữa Rust và các manifest khác, nên không đáp ứng yêu cầu.

## Thiết kế

Thêm cập nhật an toàn cho trường `[package].version` vào bước `Inject release version` trong workflow root `.github/workflows/multi-ai-chat-release.yml`. Giữ thứ tự hiện tại để inject xong trước Rust tests và build. Test hợp đồng ở `scripts/qa/tests/updater-release-workflow.test.mjs` phải thất bại nếu Cargo.toml không được đưa vào bước đó; `docs/RELEASE.md` sẽ nêu rằng workflow tự inject phiên bản vào cả ba tệp.

## Kiểm chứng

Chạy regression test trước khi sửa workflow để thấy lỗi do thiếu cập nhật Cargo.toml, chạy lại sau khi sửa để xác nhận đạt, sau đó chạy `pnpm verify` trong project v2 và kiểm tra diff/status để xác nhận không chạm project DEV.