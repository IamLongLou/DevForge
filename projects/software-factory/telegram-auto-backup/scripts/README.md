# Script Build và đóng gói (`scripts/`)

Thư mục này chứa các script tự động hóa phát triển và đóng gói ứng dụng Windows cho các giai đoạn sau:

- Build fat/shaded JAR cho `backend/java` bằng Maven.
- Tạo Custom JRE tối giản bằng `jlink` để nhúng vào bộ cài Electron (`extraResources`), giúp người dùng Windows phổ thông chạy ứng dụng mà không cần tự cài Java.
- Build React Renderer + Electron Main/Preload và đóng gói trình cài đặt Windows (NSIS/MSI) bằng Electron Builder trong Giai đoạn 6.
