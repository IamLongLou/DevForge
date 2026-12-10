# Kỹ năng quy trình phát triển phần mềm dùng được trên nhiều môi trường

Nhóm này gồm 15 kỹ năng quy trình đã được điều chỉnh để sử dụng trên nhiều trợ lý AI lập trình cục bộ. Đây là một bản rẽ nhánh được duy trì; điều này không có nghĩa là các kỹ năng nguồn đã được kiểm thử hành vi trên DevForge.

## Nguồn gốc và giấy phép

- Dự án nguồn: [`obra/superpowers`](https://github.com/obra/superpowers), commit `22f0b463e7a5e579904dd6211a520321035526f7`.
- Giấy phép: MIT; thông báo bản quyền và toàn văn giấy phép của dự án nguồn được giữ trong [`LICENSE`](./LICENSE).
- Nguồn đã điều chỉnh: bản rẽ nhánh `.agents/skills` dùng chung trong dự án Multi-AI Chat Desktop; có các thay đổi để tương thích với trợ lý miễn phí và trợ lý đơn tác nhân, đặc biệt là Junie.
- Ghi chú tiếp nhận và giới hạn kiểm chứng chi tiết không nằm trong bản xuất tinh gọn này.

Các kỹ năng trong nhóm này gồm `brainstorming`, `diagnosing-superpowers`, `dispatching-parallel-agents`, `executing-plans`, `finishing-a-development-branch`, `receiving-code-review`, `requesting-code-review`, `subagent-driven-development`, `systematic-debugging`, `test-driven-development`, `using-git-worktrees`, `using-superpowers`, `verification-before-completion`, `writing-plans` và `writing-skills`.

Tài liệu hướng dẫn công cụ riêng cho từng nhà cung cấp không nằm trong nhóm này. Trước khi dùng các khả năng tùy chọn như giao việc cho tác nhân khác, trình duyệt, dòng lệnh hoặc công cụ khác, phải kiểm tra xem trợ lý hiện tại có hỗ trợ hay không; mỗi quy trình đều có phương án thay thế nếu trợ lý không cung cấp khả năng đó. Các kỹ năng này không cấp quyền chạy lệnh, truy cập thông tin bí mật hoặc bỏ qua yêu cầu phê duyệt của dự án.

## VMAX — Nguyên tắc làm việc tổng quát

- [vmax-workflow](./vmax-workflow/SKILL.md): nguyên tắc giao tiếp, tính trung thực, giải quyết vấn đề, điều chỉnh mức độ xử lý, nghiên cứu, lập trình, kiểm soát chất lượng, điều phối Agent, ranh giới dự án, học hỏi có kiểm soát và báo cáo trạng thái.
