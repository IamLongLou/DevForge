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

DEV dùng định danh ứng dụng riêng `com.tedh.multiaichat.dev`, không đăng ký updater và không trỏ tới manifest release; dữ liệu, cài đặt và hồ sơ đăng nhập được tách khỏi bản ổn định. Cấu hình updater và quy trình phát hành ổn định chỉ thuộc `../multi-ai-chat-desktop-v2/`; không tạo tag phát hành ổn định từ thư mục DEV.

## Đóng gói

### Build DEV cục bộ

```powershell
pnpm tauri:build:dev
```

Lệnh này dùng cấu hình DEV riêng, tạo tên/định danh ứng dụng thử nghiệm và không tạo gói updater. Không cần khóa ký updater để build bản DEV.

Đầu ra thường nằm tại:

- Executable: `src-tauri/target/release/*.exe`.
- Bộ cài NSIS: `src-tauri/target/release/bundle/nsis/*-setup.exe`.

Tạo portable ZIP có marker `PORTABLE` để tắt giao diện cập nhật trong ứng dụng:

```sh
pnpm pack:portable    # Đóng gói từ src-tauri/target/release vào dist/portable/
```

Build cục bộ dùng phiên bản đang khai báo trong cấu hình dự án; CI yêu cầu phiên bản trong các file cấu hình khớp với phiên bản của Git tag.

### Bản phát hành ổn định

Chỉ tạo tag và phát hành bản ổn định từ `../multi-ai-chat-desktop-v2/`. Bản DEV là nhánh thử nghiệm/backup; không dùng workflow hoặc cấu hình trong thư mục này để phát hành thay cho nguồn ổn định.

## Lệnh thường dùng

| Lệnh | Mục đích |
|---|---|
| `pnpm tauri:dev` | Chạy chế độ phát triển với định danh và dữ liệu riêng; updater tắt |
| `pnpm tauri:build:dev` | Tạo bộ cài DEV với định danh riêng và updater tắt |
| `pnpm build` | Build frontend bằng Vite |
| `pnpm build:injected` | Build injected scripts |
| `pnpm verify` | Chạy đầy đủ kiểm tra trước khi gửi thay đổi |
| `pnpm test` | Chạy kiểm thử Vitest |
| `pnpm typecheck` | Kiểm tra kiểu TypeScript |
| `pnpm lint` | Chạy ESLint |
| `pnpm pack:portable` | Tạo portable ZIP |
