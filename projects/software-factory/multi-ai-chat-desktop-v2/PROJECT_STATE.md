# Project State — Multi-AI Chat Desktop

**Project ID:** `multi-ai-chat-desktop-v2`
**Cập nhật:** 2026-12-07
**Trạng thái:** Tauri Updater đã tích hợp; beta `1.9.9-beta.3` đã phát hành; đang chuẩn bị candidate `1.9.9-beta.5`.

## 1. Trạng thái hiện tại

- Source ứng dụng và tài liệu công khai nằm tại `projects/software-factory/multi-ai-chat-desktop-v2/` trong monorepo đích.
- Bản nguồn đầu vào không có `.git`, vì vậy không thể xác minh commit gốc hoặc đối chiếu lịch sử chính xác.
- `LICENSE` và `NOTICE.md` được giữ nguyên. Dependency, build output, file môi trường và tài liệu nội bộ được loại khỏi import.
- Các thay đổi gồm cập nhật ghi công, URL NotebookLM, chuyển chọn provider/standby ra ngoài Settings, nhãn tiếng Việt cho sáu chế độ và popover giải thích từng chế độ.
- Source import PR #51 đã được merge vào `main` tại `337d5771316a449ed99e3f1c66f52a749cd9d8df`.
- UI được cập nhật theo bố cục IDE: activity rail, status bar, responsive preset grid, điều chỉnh bố cục panel và JetBrains run configurations.
- Sidebar bổ sung quản lý phiên (đổi tên, chuyển phiên, xóa); mô tả và trạng thái sẵn sàng của preset được hiển thị trực tiếp, với yêu cầu tối thiểu hai provider sẵn sàng cho các preset không phải Free.
- Adapter và quyền provider không nằm trong phạm vi thay đổi; release beta được tạo dưới dạng Draft để maintainer kiểm tra và publish thủ công.
- Bản cài đặt NSIS/macOS/Linux dùng Tauri Updater có chữ ký riêng; build đầu tiên cần cài thủ công. Portable ZIP không tự cập nhật.

## 2. Bằng chứng kiểm thử

Đã xác minh trên Windows trong phiên cập nhật ngày 2026-12-05:

- `pnpm verify` — PASS: typecheck, lint, 80 Vitest files/893 tests, 22 agent contract tests và adapter schema/seed checks.
- `cargo test --manifest-path src-tauri\Cargo.toml --lib` — PASS: 94 tests.
- `pnpm tauri build --ci --bundles nsis` — PASS: tạo NSIS `.exe` và chữ ký updater `.exe.sig` cho `1.9.9-beta.2`.
- GitHub Actions run `47519277272` — PASS: verify, Rust tests, Windows NSIS, macOS ARM64 DMG + `.app.tar.gz` updater, và Linux AppImage.
- Manifest `latest.json` có `darwin-aarch64`, `windows-x86_64`, và `linux-x86_64`; DMG local khớp SHA-256 asset GitHub.
- Private updater key nằm trong file local bị ignore và repository Actions Secret; không được commit.

Snapshot nguồn ban đầu không có `.git`, nên commit upstream gốc chưa thể xác minh.

## 3. Giới hạn đã biết

- Snapshot nguồn đầu vào không có `.git`; không thể xác minh commit upstream ban đầu.
- `pnpm verify` kiểm chứng build và automated tests, không khẳng định mọi provider đăng nhập/gửi/nhận end-to-end.
- Draft Release chưa public nên tester chưa tải được qua GitHub; maintainer phải publish để sự kiện cập nhật manifest `multi-ai-chat-desktop-updates` chạy. End-to-end update trên máy người dùng vẫn chưa được smoke-test.