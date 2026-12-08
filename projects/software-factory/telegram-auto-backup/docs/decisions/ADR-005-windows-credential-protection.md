# ADR-005: Bảo vệ thông tin xác thực trên Windows bằng WinCred / DPAPI

- **Trạng thái:** ĐỀ XUẤT (chờ Product Owner phê duyệt)
- **Ngày:** 2026-11-29 (cập nhật hiệu chỉnh QA-05)

## Bối cảnh

Ứng dụng phải lưu `Bot Token`, `API ID`, `API Hash` và `Group Chat ID` trên máy Windows phổ thông một cách an toàn, không yêu cầu quyền Administrator, không lưu plaintext trong SQLite/tệp cấu hình và không làm rò rỉ thông tin ra log hoặc Git.

## Quyết định được đề xuất

1. Java Backend sử dụng **Windows Credential Manager** (`CredWriteW`/`CredReadW` qua JNA `jna-platform`) dưới quyền Standard User (`CurrentUser`), kèm phương án dự phòng sang tệp mã hóa **Windows DPAPI** (`CryptProtectData`) nếu Credential Manager bị giới hạn bởi policy của máy hoặc vượt giới hạn blob.
2. Áp dụng Log Redaction ở cả Java và Electron, kết hợp quy trình kiểm tra `git diff --cached` trước khi commit/push (vì `.gitignore` không bảo vệ tuyệt đối khi thao tác nhầm).

## Hệ quả

- **Tích cực:** Hoạt động dưới tài khoản Windows chuẩn (không cần Admin/UAC), không bắt người dùng nhớ thêm master password.
- **Đánh đổi:** Gắn với nền tảng Windows và cần kiểm chứng thực tế trên Windows 10/11 trong Spike Giai đoạn 1.
