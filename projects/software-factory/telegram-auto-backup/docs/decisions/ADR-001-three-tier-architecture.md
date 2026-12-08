# ADR-001: Kiến trúc ba tầng độc lập (React Renderer — Electron Shell — Java 21 Core)

- **Trạng thái:** ĐỀ XUẤT (chờ Product Owner phê duyệt)
- **Ngày:** 2026-11-29

## Bối cảnh

Ứng dụng cần giao diện Windows desktop hiện đại, dễ sử dụng cho người không chuyên. Toàn bộ nghiệp vụ cốt lõi (quét tệp, SHA-256, SQLite, quản lý hàng đợi, retry, FloodWait và Telegram MTProto) phải nằm ở Java 21.

## Quyết định được đề xuất

Tách biệt hoàn toàn thành ba tầng:

1. **React Renderer** (`apps/desktop/renderer`): chỉ phụ trách UI/UX (8 trang, chế độ Sáng/Tối).
2. **Electron Shell** (`apps/desktop/electron`): chỉ phụ trách cửa sổ desktop, System Tray, Notifications, hộp thoại native và quản lý tiến trình Java.
3. **Java 21 Core Backend** (`backend/java`): tiến trình JVM độc lập xử lý toàn bộ nghiệp vụ, SQLite và Telegram MTProto.

## Hệ quả

- **Tích cực:** Ranh giới rõ ràng, dễ unit test toàn bộ nghiệp vụ bằng JUnit 5 mà không phụ thuộc UI/Electron; tiến trình Java có thể tiếp tục hoàn tất hoặc pause an toàn khi cửa sổ UI thu nhỏ xuống System Tray.
- **Đánh đổi:** Cần đóng gói Custom JRE (qua `jlink`) cùng bộ cài Electron Builder và duy trì lớp giao tiếp IPC giữa Electron và Java.
