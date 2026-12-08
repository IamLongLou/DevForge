# Project State — Multi-AI Chat Desktop

**Project ID:** `multi-ai-chat-desktop`
**Cập nhật:** 2026-12-03
**Trạng thái:** SOURCE_IMPORT merged; UI_UPDATE verified; no release generated.

## 1. Trạng thái hiện tại

- Source ứng dụng và tài liệu công khai đã được đưa vào project riêng dưới `projects/multi-ai-chat-desktop/`.
- Bản nguồn đầu vào không có `.git`, vì vậy không thể xác minh commit gốc hoặc đối chiếu lịch sử chính xác.
- `LICENSE` và `NOTICE.md` được giữ nguyên. Dependency, build output, file môi trường và tài liệu nội bộ được loại khỏi import.
- Các thay đổi gồm cập nhật ghi công, URL NotebookLM, chuyển chọn provider/standby ra ngoài Settings, nhãn tiếng Việt cho sáu chế độ và popover giải thích từng chế độ.
- Source import PR #51 đã được merge vào `main` tại `337d5771316a449ed99e3f1c66f52a749cd9d8df`.
- UI được cập nhật theo bố cục IDE: activity rail, status bar, responsive preset grid, điều chỉnh bố cục panel và JetBrains run configurations.
- Sidebar bổ sung quản lý phiên (đổi tên, chuyển phiên, xóa); mô tả và trạng thái sẵn sàng của preset được hiển thị trực tiếp, với yêu cầu tối thiểu hai provider sẵn sàng cho các preset không phải Free.
- Adapter và quyền provider không nằm trong phạm vi thay đổi; chưa tạo release.

## 2. Bằng chứng kiểm thử

Đã xác minh trên Windows trong project import, với `Node.js v26.14.0` và `pnpm 11.0.0`:

- `pnpm install --frozen-lockfile` — PASS.
- `pnpm build` — PASS.
- `pnpm verify` — PASS trên source cập nhật ngày 2026-12-03: injected bundles, typecheck, lint, 75 Vitest files/874 tests, 22 agent contract tests và adapter schema/seed checks.
- `git diff --cached --check` — PASS trước khi tạo commit `4dc34d0`.
- Secret-pattern scan trên source, adapters, scripts và docs — không phát hiện token theo các định dạng phổ biến đã kiểm tra.

Snapshot nguồn ban đầu không có `.git`, nên commit upstream gốc chưa thể xác minh.

## 3. Giới hạn đã biết

- Snapshot nguồn đầu vào không có `.git`; không thể xác minh commit upstream ban đầu.
- `pnpm verify` kiểm chứng build và automated tests, không khẳng định mọi provider đăng nhập/gửi/nhận end-to-end.
- Chưa tạo release hoặc installer.