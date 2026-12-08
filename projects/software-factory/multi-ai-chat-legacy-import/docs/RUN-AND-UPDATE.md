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
pnpm build:injected   # Tạo các script được chèn trong src-tauri/gen/injected
pnpm tauri dev        # Lần biên dịch Rust đầu tiên có thể mất thời gian
```

### Chạy bằng script agent

```sh
node scripts/agent/doctor.mjs --json
node scripts/agent/launch.mjs --wait --timeout-ms 600000 --json
node scripts/agent/status.mjs --json --lines 80   # Chỉ xem là sẵn sàng khi state là "ready"
node scripts/agent/stop.mjs --json
```

Trong Claude Code, `/launch-multi-ai-chat` chạy cùng quy trình và bổ sung kiểm tra trước/sau.

### Dùng bản cài đặt

Tải bản phù hợp từ [GitHub Releases](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/latest): Windows `.zip`/`x64-setup.exe`, macOS `.dmg`, hoặc Linux `.AppImage`.

## Cập nhật

### Cập nhật mã nguồn

```sh
git pull
pnpm install          # Chạy khi lockfile hoặc dependency thay đổi
pnpm build:injected   # Bắt buộc nếu script injected thay đổi
pnpm tauri dev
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

Bản cài đặt có thể kiểm tra GitHub Releases và mở trang tải xuống; ứng dụng không tự tải hoặc cài bản cập nhật. Cấu hình và hồ sơ đăng nhập provider được giữ cục bộ.

## Đóng gói

### Build cục bộ

```sh
pnpm tauri build      # Build frontend, injected scripts và Rust release
```

Đầu ra thường nằm tại:

- Executable: `src-tauri/target/release/*.exe`.
- Bộ cài NSIS: `src-tauri/target/release/bundle/nsis/*-setup.exe`.

Tạo portable ZIP có marker `PORTABLE` để tắt giao diện cập nhật trong ứng dụng:

```sh
pnpm pack:portable    # Đóng gói từ src-tauri/target/release vào dist/portable/
```

Build cục bộ dùng phiên bản `0.0.0`; CI lấy phiên bản phát hành từ Git tag.

### Phát hành qua CI

Đẩy tag `v*` để chạy release workflow. CI tạo bản Windows `.exe`/`.zip`, macOS `.dmg` và Linux `.AppImage` trong draft Release; cần rà soát thủ công trước khi publish. Quy trình nằm trong [release workflow](../.github/workflows/release.yml).

## Lệnh thường dùng

| Lệnh | Mục đích |
|---|---|
| `pnpm tauri dev` | Chạy chế độ phát triển |
| `pnpm build` | Build frontend bằng Vite |
| `pnpm build:injected` | Build injected scripts |
| `pnpm verify` | Chạy đầy đủ kiểm tra trước khi gửi thay đổi |
| `pnpm test` | Chạy kiểm thử Vitest |
| `pnpm typecheck` | Kiểm tra kiểu TypeScript |
| `pnpm lint` | Chạy ESLint |
| `pnpm tauri build` | Tạo executable và bộ cài release |
| `pnpm pack:portable` | Tạo portable ZIP |
