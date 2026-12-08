# MultiAiChat — Bản phát hành

## Phiên bản mới nhất trong danh mục này: v1.9.9-beta.3

<https://github.com/IamLongLou/Dev_Forge-/releases/tag/multi-ai-chat-desktop-v1.9.9-beta.3>

- **Tên bản phát hành:** MultiAIChat Desktop v1.9.9-beta.3
- **Kênh:** Beta (bản thử nghiệm, có thể còn lỗi)
- **Trạng thái:** Đã phát hành trên GitHub Releases
- **Tag:** `multi-ai-chat-desktop-v1.9.9-beta.3`
- **Commit nguồn:** `6b1dff54d5a5da4bf58317269d20527d110cc0c6`

## Chọn đúng bộ cài theo máy tính

Chỉ tải tệp cài đặt tương ứng với hệ điều hành của bạn. Không tải tệp có đuôi `.sig` hoặc `latest.json` để cài ứng dụng.

| Hệ điều hành | Bộ cài dành cho người dùng | Kiến trúc máy | Ghi chú |
|---|---|---|---|
| **Windows** | [Tải bộ cài Windows (.exe)](https://github.com/IamLongLou/Dev_Forge-/releases/download/multi-ai-chat-desktop-v1.9.9-beta.3/MultiAIChat_1.9.9-beta.3_x64-setup.exe) | x64 (Intel/AMD 64-bit) | Dành cho máy tính Windows 64-bit. |
| **macOS** | [Tải bộ cài macOS (.dmg)](https://github.com/IamLongLou/Dev_Forge-/releases/download/multi-ai-chat-desktop-v1.9.9-beta.3/MultiAIChat_1.9.9-beta.3_aarch64.dmg) | ARM64 / Apple Silicon | Dành cho máy Mac dùng chip Apple Silicon (M-series). Không dùng cho Mac Intel. |
| **macOS** | [Tải bộ cài macOS cho Mac Intel (.dmg)](https://github.com/IamLongLou/Dev_Forge-/releases/download/multi-ai-chat-desktop-v1.9.9-beta.3/MultiAIChat_1.9.9-beta.3_x64.dmg) | x64 / Intel | Dành cho máy Mac dùng bộ xử lý Intel. |
| **Linux** | [Tải ứng dụng Linux (.AppImage)](https://github.com/IamLongLou/Dev_Forge-/releases/download/multi-ai-chat-desktop-v1.9.9-beta.3/MultiAIChat_1.9.9-beta.3_amd64.AppImage) | x86_64 / amd64 | Dành cho Linux 64-bit. |

Nếu chưa chắc máy đang dùng hệ điều hành hoặc loại chip nào, hãy kiểm tra thông tin giới thiệu/thông tin hệ thống của máy trước khi tải.

## Hướng dẫn cài đặt

### Windows

1. Nhấn **Tải bộ cài Windows (.exe)** ở bảng trên.
2. Chờ tải xong, mở tệp `MultiAIChat_1.9.9-beta.3_x64-setup.exe`.
3. Nếu Windows hỏi xác nhận chạy trình cài đặt, kiểm tra tên tệp và xác nhận chỉ khi bạn đã tải từ trang phát hành chính thức này.
4. Làm theo hướng dẫn trên màn hình để hoàn tất cài đặt.
5. Mở **MultiAiChat** từ màn hình Desktop hoặc menu Start (nếu trình cài đặt tạo lối tắt).

### macOS (Apple Silicon hoặc Intel)

Chọn đúng tệp `.dmg` theo loại chip của máy Mac: `aarch64` dành cho Apple Silicon (M-series), `x64` dành cho Mac Intel.

1. Nhấn **Tải bộ cài macOS (.dmg)** ở bảng trên.
2. Mở tệp `.dmg` vừa tải.
3. Kéo biểu tượng **MultiAiChat** vào thư mục **Applications (Ứng dụng)** nếu cửa sổ cài đặt hiển thị hướng dẫn này.
4. Mở **MultiAiChat** từ thư mục Applications.

**Lưu ý:** gói hiện có là ARM64 dành cho máy Mac dùng chip Apple Silicon; không tải gói này cho máy Mac Intel.

### Linux (x86_64)

1. Nhấn **Tải ứng dụng Linux (.AppImage)** ở bảng trên.
2. Mở thư mục chứa tệp vừa tải.
3. Cho phép tệp chạy như chương trình:
   - Trên nhiều môi trường Linux, nhấp chuột phải vào tệp `.AppImage` → **Properties (Thuộc tính)** → **Permissions (Quyền)** → bật **Allow executing file as program (Cho phép chạy tệp như chương trình)**.
4. Đóng cửa sổ thuộc tính rồi nhấp đúp vào tệp để mở ứng dụng.

Tên mục trong phần cài đặt quyền có thể khác nhau tùy bản phân phối Linux và môi trường màn hình.

## Cập nhật ứng dụng

- Đây là phiên bản đầu tiên của MultiAiChat tích hợp **Tauri Updater**.
- Nếu đang dùng phiên bản cũ hơn, hãy tải và cài đặt phiên bản này thủ công một lần theo hướng dẫn phía trên.
- Các bản cài đã cài đặt có thể nhận cập nhật có chữ ký khi bản cập nhật tương thích được phát hành.
- Bản portable không thuộc luồng tự cập nhật này.
- Vì đây là bản Beta, hãy sao lưu dữ liệu quan trọng trước khi cập nhật.

## Tệp kỹ thuật và xác minh

Các tệp sau dành cho cập nhật hoặc xác minh kỹ thuật, không phải bộ cài thông thường:

- `latest.json`: thông tin phiên bản cho cơ chế cập nhật.
- Các tệp `.sig`: chữ ký đi kèm gói cập nhật.

Nếu cần xem toàn bộ tệp, ghi chú phát hành và lịch sử phiên bản, mở [trang GitHub Releases của MultiAiChat](https://github.com/IamLongLou/Dev_Forge-/releases/tag/multi-ai-chat-desktop-v1.9.9-beta.3).
