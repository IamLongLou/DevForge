# Hướng dẫn chạy và cập nhật

Tài liệu này mô tả cách chạy, kiểm tra và đóng gói Multi-AI Chat Desktop. Tổng quan sản phẩm nằm trong [README](../README.md).

## Yêu cầu

- Node.js `^22.13.0` hoặc `>=24.0.0`.
- pnpm (dự án ghim `pnpm@11`; có thể bật Corepack bằng `corepack enable`).
- Rust stable; trên Windows cần MSVC và Visual Studio Build Tools với workload **Desktop development with C++**.
- Windows 10/11 thường đã có WebView2.

## Chạy ứng dụng

### Chạy trực tiếp ở chế độ phát triển

```sh
pnpm install
pnpm tauri:dev        # Lần biên dịch Rust đầu tiên có thể mất thời gian
```

Lệnh này chạy với cấu hình DEV riêng: cửa sổ hiện nhãn `[DEV]`, dữ liệu/cài đặt và hồ sơ đăng nhập được tách khỏi bản cài, đồng thời updater bị tắt. Dùng `pnpm tauri:dev` thay vì `pnpm tauri dev` để tránh mở nhầm cấu hình phát hành.

### Chạy bằng script agent

```sh
node scripts/agent/doctor.mjs --json
node scripts/agent/launch.mjs --wait --timeout-ms 600000 --json
node scripts/agent/status.mjs --json --lines 80   # Chỉ xem là sẵn sàng khi state là "ready"
node scripts/agent/stop.mjs --json
```

Các agent có terminal có thể chạy trực tiếp những lệnh lifecycle trên; không cần skill launcher riêng theo từng agent.

### Dùng bản cài đặt

Chỉ các release đã được maintainer publish mới tải công khai được. Tải phiên bản mới nhất từ [GitHub Releases](https://github.com/IamLongLou/Dev_Forge-/releases), chọn Windows `x64-setup.exe`, macOS `.dmg`, hoặc Linux `.AppImage`.

## Cập nhật

### Cập nhật mã nguồn

```sh
git pull
pnpm install          # Chạy khi lockfile hoặc dependency thay đổi
pnpm build:injected   # Bắt buộc nếu script injected thay đổi
pnpm tauri:dev
```

### Kiểm tra sau cập nhật

```sh
pnpm verify   # build:injected, typecheck, lint, test, agent:verify và kiểm tra adapter
```

Có thể chạy riêng các kiểm tra nhanh:

```sh
pnpm typecheck
pnpm test
```

Bản cài Windows/macOS/Linux ở chế độ phát hành sẽ kiểm tra bản cập nhật có chữ ký khi khởi động. Khi có bản mới, chọn **Cập nhật ngay** để tải/cài và khởi động lại, hoặc **Để sau** để hoãn đến lần kiểm tra tiếp theo. Bản DEV không kiểm tra và không cài updater. Draft Release chưa được updater nhận; maintainer phải publish release sau khi kiểm tra. Khi release được publish, workflow cấp monorepo đưa `latest.json` sang manifest riêng `multi-ai-chat-desktop-updates`, để release khác trong monorepo không ghi đè kênh cập nhật của ứng dụng. Bản đầu tiên có updater cần cài thủ công; portable Windows, nếu được phát hành riêng, vẫn phải cập nhật thủ công. Cấu hình và hồ sơ đăng nhập provider được giữ cục bộ.

## Đóng gói

### Build cục bộ

```powershell
$env:TAURI_SIGNING_PRIVATE_KEY = 'src-tauri\updater.key'
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = ''
pnpm tauri build --ci # Build frontend, injected scripts, Rust release và gói updater có chữ ký
```

Không đưa `src-tauri/updater.key` vào Git hoặc file cấu hình; GitHub Actions dùng secret cùng tên để build release. File `.env` không được Tauri CLI dùng cho việc ký.

Đầu ra thường nằm tại:

- Executable: `src-tauri/target/release/*.exe`.
- Bộ cài NSIS: `src-tauri/target/release/bundle/nsis/*-setup.exe`.

Tạo portable ZIP có marker `PORTABLE` để tắt giao diện cập nhật trong ứng dụng:

```sh
pnpm pack:portable    # Đóng gói từ src-tauri/target/release vào dist/portable/
```

Build cục bộ dùng phiên bản đang khai báo trong cấu hình dự án; CI yêu cầu phiên bản trong các file cấu hình khớp với phiên bản của Git tag.

### Phát hành qua CI

Tạo và đẩy tag theo dạng `multi-ai-chat-desktop-v<version>`, ví dụ `multi-ai-chat-desktop-v1.9.9-beta.4`. Khi tiếp tục phát hành beta cho cùng phiên bản, tăng số cuối tuần tự (`beta.3`, `beta.4`, `beta.5`…); số này không bị giới hạn ở 9, 99 hay 999. Không dùng lại tag đã phát hành. Phần `<version>` phải trùng chính xác với phiên bản trong `package.json`, `src-tauri/tauri.conf.json` và `src-tauri/Cargo.toml`. Workflow cấp monorepo xác minh mã nguồn, chạy test, build các gói cài đặt và updater có chữ ký cho Windows/macOS/Linux, rồi tạo Draft Release kèm `latest.json`. Maintainer kiểm tra artifacts và publish thủ công; sau khi publish, workflow cập nhật manifest riêng `multi-ai-chat-desktop-updates` để updater nhận phiên bản mới. Cần cấu hình GitHub Actions secrets `TAURI_SIGNING_PRIVATE_KEY` (và password nếu key có mật khẩu); tuyệt đối không commit private key.

## Lệnh thường dùng

| Lệnh | Mục đích |
|---|---|
| `pnpm tauri:dev` | Chạy chế độ phát triển với định danh và dữ liệu riêng; updater tắt |
| `pnpm build` | Build frontend bằng Vite |
| `pnpm build:injected` | Build injected scripts |
| `pnpm verify` | Chạy đầy đủ kiểm tra trước khi gửi thay đổi |
| `pnpm test` | Chạy kiểm thử Vitest |
| `pnpm typecheck` | Kiểm tra kiểu TypeScript |
| `pnpm lint` | Chạy ESLint |
| `pnpm tauri build` | Tạo executable và bộ cài release |
| `pnpm pack:portable` | Tạo portable ZIP |
