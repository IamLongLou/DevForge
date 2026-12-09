# Skill thiết kế giao diện và trải nghiệm người dùng (UI/UX)

Bản điều chỉnh dùng chung, tương thích với nhiều Agent, của Skill `ui-ux` dành cho giao diện ứng dụng. Skill được thiết kế để hoạt động với các Agent lập trình và hệ điều hành phổ biến mà không yêu cầu một Agent, trình cài đặt hay dịch vụ trả phí cụ thể.

## Nguồn gốc và giấy phép

- Dự án nguồn: [`evondev/evondevKit`](https://github.com/evondev/evondevKit), cố định tại commit `5a892ceac93d1bb286391663eb01cbd011706886`.
- Phiên bản: `0.9.3`.
- Giấy phép: MIT. Thông báo bản quyền và toàn văn giấy phép của dự án nguồn được giữ trong [`LICENSE`](./LICENSE).
- Nguồn đã điều chỉnh: Skill `ui-ux` dùng chung trong dự án Multi-AI Chat Desktop; ghi chú tiếp nhận chi tiết không nằm trong bản xuất tinh gọn này.

## Công cụ tùy chọn và giới hạn

- `scripts/audit.sh` là tùy chọn; nếu không có Bash, hãy tự kiểm tra bằng khả năng tìm kiếm/đọc của IDE hoặc Agent.
- `scripts/probe.mjs` là tùy chọn và cần Node.js, Playwright cùng trình duyệt hoạt động sẵn trong môi trường. Có thể dùng khả năng duyệt/chụp ảnh màn hình khác thay thế; không cài công cụ chỉ để dùng Skill này.
- Bản dùng chung này không bao gồm kiểm tra cập nhật qua mạng, lệnh riêng của trình cài đặt hay tập lệnh bảo trì phần bổ trợ của dự án nguồn.
- Chưa có kiểm thử hành vi độc lập trên nhiệm vụ DevForge hoặc giữa nhiều nhà cung cấp Agent. Hãy báo rõ nếu không thể kiểm tra cách trình duyệt hiển thị giao diện.