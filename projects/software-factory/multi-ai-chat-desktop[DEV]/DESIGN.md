# Thiết kế giao diện

Skill ui-ux đọc file này trước khi thiết kế màn mới. Giữ các lựa chọn đã chốt dưới đây.

## Sản phẩm
- Sản phẩm: MultiAIChat Desktop, ứng dụng desktop điều phối nhiều phiên AI.
- Người dùng: người gửi yêu cầu, xem và phối hợp câu trả lời từ các dịch vụ AI.
- Việc chính trong phạm vi: mở lại hội thoại, đổi tên/xóa phiên và chỉnh các thiết lập hiện có.
- Nền tảng: desktop Tauri; giữ bố cục dùng được khi cửa sổ hẹp.
- Điểm khác biệt: một yêu cầu có thể được nhiều AI trả lời, rà soát và bổ sung theo workflow.

## Giao diện
- Bộ mặt: giữ giao diện Warm Sage hiện có.
- Màu nhấn: xanh ngọc `#398f7b`, token `--app-accent` trong `src/styles.css`.
- Phong cách: giữ ngôn ngữ bề mặt, chữ và màu hiện tại; không thêm màu UI mới.
- Nền tối: có; giữ token/theme tối hiện có.
- Icon app: giữ dấu rồng-sóng và nền xanh đậm; các mảng xanh chuyển sang xanh biển-ngọc sáng với sắc độ chuyển nhẹ như sơn.

## Hợp đồng nguyên tố (D1)
- Nút: giữ variant hiện có; hành động lưu/chính dùng xanh thương hiệu, hủy dùng viền, xóa dùng màu danger; hàng thao tác hội thoại cao 40px.
- Badge trạng thái: giữ bảng màu trạng thái hiện có; không thêm badge trang trí.
- Ô nhập: cao 40px, viền theo `--app-line`, focus theo `--app-accent`.
- Card/nhóm: giữ nền và bo góc của app; dòng hội thoại đang chọn dùng nền xanh ngọc nhạt và viền cùng tông.
- Dòng danh sách: giữ danh sách một cột và hành động hiện có; chỉ tăng phân cấp của dòng đang chọn.
- Modal: rộng tối đa 920px, đầu trang và chân hành động cố định; chỉ vùng nội dung cuộn.
- Trạng thái rỗng: giữ nội dung hiện có, không thêm icon hay CTA mới.

## Màn đã dựng
- `ConversationSidebar`: danh sách hội thoại một cột, giữ hàng thao tác hiện tại; tinh chỉnh dòng đang chọn và chân hành động.
- `SettingsModal`: phương án A, điều hướng danh mục trái (Chung, Vai trò cộng tác, Riêng tư & lịch sử, Cập nhật, Nâng cao); mỗi lần hiện một nhóm, tiêu đề và chân modal cố định.