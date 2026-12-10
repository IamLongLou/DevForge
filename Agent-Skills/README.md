# Agent Skills

Thư viện Skills đã được nghiên cứu, tuyển chọn và điều chỉnh để hỗ trợ AI Coding Agent phát triển, kiểm thử và bảo trì DevForge cùng các dự án trong hệ sinh thái.

- [Danh mục nguồn nghiên cứu và phương pháp làm việc](../AGENT-SKILLS.md).
- [Catalog Skills tham khảo, file nguồn, giấy phép và trạng thái đánh giá](./thamkhaoSkills.md).
- Tài liệu phương pháp làm việc chi tiết không nằm trong bản xuất tinh gọn này.
- [Danh sách Skills quy trình (Core)](./core/README.md).
- [Skill UI/UX](./frontend/ui-ux/README.md).
- Đây là thư viện dành cho AI Coding Agent, không phải Workflow Library dành cho người dùng MultiAiChat.
- Định dạng ưu tiên là `SKILL.md`; khả năng tự phát hiện và cách nạp Skill tùy thuộc từng Agent/runtime. Không giả định mọi Agent hỗ trợ cùng một cơ chế.

## Danh mục Skills hiện có

### Core — Quy trình phát triển phần mềm

15 Skills portable được điều chỉnh từ [obra/superpowers](https://github.com/obra/superpowers). Chọn liên kết để xem hướng dẫn đầy đủ và điều kiện kích hoạt của từng Skill.

| Skill | Chức năng | Khi nào sử dụng |
|---|---|---|
| [brainstorming](./core/brainstorming/SKILL.md) | Làm rõ mục tiêu, nhu cầu, ràng buộc; đề xuất và thống nhất hướng giải quyết trước khi thiết kế hoặc xây dựng. | Khi yêu cầu còn điểm chưa rõ hoặc bắt đầu tạo tính năng, sản phẩm hay thay đổi mới. |
| [diagnosing-superpowers](./core/diagnosing-superpowers/SKILL.md) | Phân tích vì sao quy trình/Skill hoạt động không đúng: làm lặp, bỏ qua kế hoạch, kết quả kém, chậm hoặc tốn tài nguyên. | Khi cần điều tra một phiên làm việc Agent gặp vấn đề và lập báo cáo chẩn đoán. |
| [dispatching-parallel-agents](./core/dispatching-parallel-agents/SKILL.md) | Chia và giao các nhiệm vụ độc lập cho nhiều Agent, xác định ranh giới công việc và tổng hợp kết quả. | Khi có từ hai nhiệm vụ độc lập trở lên, không phụ thuộc trạng thái hoặc thứ tự thực hiện. |
| [executing-plans](./core/executing-plans/SKILL.md) | Triển khai kế hoạch theo từng nhiệm vụ nhỏ; kiểm tra từng bước và tự rà soát khi không có Agent phụ trách review độc lập. | Khi Agent trực tiếp thực hiện kế hoạch trong phiên hiện tại. |
| [finishing-a-development-branch](./core/finishing-a-development-branch/SKILL.md) | Kiểm tra trạng thái hoàn thành và đưa ra phương án kết thúc nhánh: giữ nhánh, tạo PR hoặc tích hợp theo quy trình được phép. | Khi triển khai đã xong và các kiểm thử cần thiết đã đạt. |
| [receiving-code-review](./core/receiving-code-review/SKILL.md) | Đọc, phân loại và xác minh phản hồi review; không đồng ý hoặc sửa mù quáng khi góp ý thiếu căn cứ. | Khi nhận nhận xét review trước khi quyết định thay đổi mã nguồn. |
| [requesting-code-review](./core/requesting-code-review/SKILL.md) | Chuẩn bị phạm vi, ngữ cảnh và tiêu chí để yêu cầu review; kiểm tra độc lập hoặc tự review nếu không có reviewer phù hợp. | Sau nhiệm vụ quan trọng, tính năng lớn hoặc trước khi đề xuất merge. |
| [subagent-driven-development](./core/subagent-driven-development/SKILL.md) | Thực hiện kế hoạch qua các Agent con, có kiểm tra kết quả từng nhiệm vụ và review độc lập khi môi trường hỗ trợ thật. | Khi nhiệm vụ có thể chia nhỏ và phiên làm việc có khả năng điều phối subagent thực sự. |
| [systematic-debugging](./core/systematic-debugging/SKILL.md) | Điều tra nguyên nhân gốc bằng bằng chứng, tái hiện lỗi, phân tích mẫu, kiểm tra giả thuyết rồi mới sửa. | Khi gặp bug, test thất bại, lỗi build, vấn đề hiệu năng hoặc hành vi bất thường. |
| [test-driven-development](./core/test-driven-development/SKILL.md) | Phát triển theo TDD: viết kiểm thử thất bại trước, triển khai thay đổi tối thiểu, chạy lại để xác minh. | Trước khi viết code cho tính năng hoặc bản sửa lỗi, khi dự án có thể kiểm thử phù hợp. |
| [using-git-worktrees](./core/using-git-worktrees/SKILL.md) | Tạo hoặc xác nhận workspace/nhánh làm việc cô lập để tránh ảnh hưởng công việc hiện tại. | Khi bắt đầu tính năng mới hoặc trước khi thực hiện kế hoạch cần môi trường riêng. |
| [using-superpowers](./core/using-superpowers/SKILL.md) | Hướng dẫn Agent phát hiện, chọn và áp dụng Skill phù hợp; kiểm tra khả năng công cụ trước khi sử dụng. | Khi bắt đầu phiên làm việc hoặc cần xác định quy trình/Skill nào phải áp dụng. |
| [verification-before-completion](./core/verification-before-completion/SKILL.md) | Yêu cầu bằng chứng kiểm tra thực tế trước khi tuyên bố hoàn thành, đã sửa lỗi hoặc test đạt. | Trước khi báo cáo hoàn tất, commit hoặc tạo PR. |
| [writing-plans](./core/writing-plans/SKILL.md) | Chuyển yêu cầu/thiết kế thành kế hoạch triển khai cụ thể, chia nhỏ nhiệm vụ, nêu file và cách kiểm thử. | Khi đã có yêu cầu hoặc đặc tả cho công việc nhiều bước, trước khi sửa code. |
| [writing-skills](./core/writing-skills/SKILL.md) | Tạo mới, chỉnh sửa và kiểm chứng chất lượng Skill; bảo đảm hướng dẫn rõ, có trigger và dùng được trong thực tế. | Khi xây dựng Skill mới, cập nhật Skill hiện có hoặc chuẩn bị phát hành Skill. |

### VMAX — Nguyên tắc làm việc tổng quát

| Skill | Chức năng | Khi nào sử dụng |
|---|---|---|
| [vmax-workflow](./core/vmax-workflow/SKILL.md) | Bộ nguyên tắc làm việc về giao tiếp, độ tin cậy, nghiên cứu, lập trình, chất lượng, điều phối Agent và báo cáo trạng thái. | Khi cần áp dụng phương pháp làm việc VMAX trong DevForge hoặc khi người dùng yêu cầu. |

### Frontend — Giao diện và trải nghiệm người dùng

| Skill | Chức năng | Khi nào sử dụng |
|---|---|---|
| [ui-ux](./frontend/ui-ux/SKILL.md) | Hướng dẫn thiết kế, dựng mới, đánh giá và cải tiến UI/UX cho dashboard, bảng, biểu mẫu, cài đặt, modal và ứng dụng di động; có quy trình wireframe và các lối xử lý theo yêu cầu. | Khi xây dựng hoặc làm lại giao diện, đánh giá ảnh/link UI, cải thiện UX hay thiết kế component. |

## Cách sử dụng với AI Agent

1. Mở liên kết Skill phù hợp và đọc toàn bộ `SKILL.md` cùng các tài liệu tham chiếu mà Skill yêu cầu.
2. Kiểm tra Agent/runtime hiện tại có hỗ trợ tự phát hiện Skills, công cụ hoặc khả năng tùy chọn hay không.
3. Làm theo trigger, quy trình và điều kiện trong Skill; nếu thiếu công cụ, dùng fallback được mô tả thay vì giả vờ đã thực thi.
4. Chỉ áp dụng các thao tác nằm trong quyền được cấp. Skill không tự cấp quyền chạy lệnh, truy cập secrets, thay đổi cấu hình bảo vệ, commit, push, merge hay phát hành.
5. Báo cáo rõ kết quả đã xác minh, phần chưa kiểm tra và giới hạn của môi trường.

## Phân nhóm mở rộng

Các nhóm dưới đây là định hướng phân loại; chỉ tạo thư mục và thêm Skill khi đã có nội dung được đánh giá, chấp nhận.

| Nhóm | Phạm vi dự kiến |
|---|---|
| architecture/ | Phân tích, thiết kế và đánh giá kiến trúc phần mềm |
| backend/ | Backend, API, dịch vụ và dữ liệu |
| tauri-webview/ | Tauri, WebView và tích hợp ứng dụng desktop |
| ai-integration/ | AI Provider, kết nối và điều phối Agent |
| testing-qa/ | Kiểm thử, chất lượng và tiêu chí nghiệm thu |
| security/ | Phân tích và rà soát bảo mật |
| debugging-performance/ | Chẩn đoán lỗi và tối ưu hiệu năng |
| devops-maintenance/ | Build, CI/CD, phát hành và bảo trì |

## Nguồn gốc, giấy phép và giới hạn kiểm chứng

- Nhóm [core](./core/README.md) là fork portable từ Superpowers, giấy phép MIT; giữ thông tin bản quyền và giấy phép upstream trong [LICENSE](./core/LICENSE).
- Ghi chú tiếp nhận Core chi tiết không nằm trong bản xuất tinh gọn này.
- Skill [ui-ux](./frontend/ui-ux/README.md) có provenance và giấy phép riêng trong thư mục của Skill.
- Các Skills đã được tuyển chọn và đưa vào thư viện không đồng nghĩa đã được behavior-test độc lập trên mọi Agent hoặc trên toàn bộ tác vụ DevForge.
- Mỗi Skill phải được rà soát nguồn gốc, license, nội dung, phụ thuộc và khả năng tương thích trước khi tiếp nhận. License DevForge không thay thế license của upstream.

## Tiêu chí tiếp nhận

- Mục đích, phạm vi, điều kiện kích hoạt, đầu vào/đầu ra và hướng dẫn sử dụng rõ ràng.
- Không trùng lặp không cần thiết; có ví dụ, ngoại lệ và bước kiểm chứng phù hợp.
- Tương thích với cấu trúc, công nghệ và quy tắc thực tế của dự án.
- Có nguồn gốc và giấy phép rõ ràng; giữ nguyên attribution và thông báo bắt buộc.
- Nêu rõ giới hạn hoặc yêu cầu Agent/runtime nếu không thể dùng phổ quát.
- Không tự cấp quyền thực thi, truy cập secrets hoặc thay đổi quy trình phê duyệt.

## Trạng thái

Thư mục này chỉ lưu Skills đã được tuyển chọn và cải tiến. Các nguồn OSS đang nghiên cứu tiếp tục được ghi trong [AGENT-SKILLS.md](../AGENT-SKILLS.md); không xem nguồn tham khảo hoặc Skill chưa được kiểm tra là Skill hoàn thiện.
