# Danh mục kỹ năng dành cho Agent

Danh mục tập trung các kỹ năng, phương pháp làm việc và năng lực hỗ trợ tác nhân AI trong DevForge. Các liên kết là nguồn nghiên cứu; không đồng nghĩa đã tích hợp, kiểm định hoặc được phép sao chép nội dung.

## Phân biệt
- **Phương pháp làm việc của Agent:** nguyên tắc và vòng đời làm việc tổng thể — hiểu yêu cầu, phân tích, lập kế hoạch, thực thi, rà soát, kiểm chứng và bàn giao.
- **Skill:** quy trình chuyên biệt, có đầu vào/đầu ra và tiêu chí hoàn thành rõ ràng.
- **Bộ chuyển đổi Agent:** cách đóng gói và nạp cùng một bộ hướng dẫn vào từng Agent/môi trường chạy.
- **Công cụ:** công cụ thực thi hoặc kiểm thử; bản thân chúng không phải phương pháp hay Skill.

## Phân loại theo lĩnh vực

| Nhóm | Nguồn/Skill hiện có | Phạm vi phù hợp | Lưu ý |
|---|---|---|---|
| **Giao diện người dùng** | [evondevKit](https://github.com/evondev/evondevKit) | Thiết kế và đánh giá giao diện, trải nghiệm người dùng (UI/UX) cho ứng dụng web. | Bản `ui-ux` dùng được trên nhiều môi trường đã được tiếp nhận tại [Agent-Skills/frontend/ui-ux](Agent-Skills/frontend/ui-ux/); thông tin nguồn gốc và giới hạn kiểm chứng được ghi kèm. |
| **Giao diện người dùng** | [webEmbedding](https://github.com/KeiaiLab/webEmbedding) | Khảo sát website, cấu trúc giao diện, tái dựng và kiểm chứng giao diện bằng trình duyệt. | Năng lực trình duyệt/giao diện web; không đồng nhất với thiết kế UI/UX. |
| **Hệ thống phía máy chủ** | [AgentFlow](https://github.com/VoVuongThanhDat/agentflow) | Skills/quy trình cho dịch vụ phía máy chủ, API, bảo mật, rà soát và kiểm thử. | Nguồn đa năng; chỉ xếp các quy trình đúng phạm vi dịch vụ phía máy chủ vào nhóm này. |
| **Quy trình phát triển phần mềm** | [Superpowers](https://github.com/obra/superpowers) | Làm rõ yêu cầu, tìm ý tưởng, thiết kế, lập kế hoạch, TDD, gỡ lỗi, rà soát và kiểm chứng. | 15 Skill dùng được trên nhiều môi trường đã được đưa vào `Agent-Skills/core/`; giấy phép nguồn MIT, bản cục bộ đã điều chỉnh; hành vi trên DevForge chưa được kiểm chứng. |
| **Quy trình phát triển phần mềm** | [Agentic SDLC](https://github.com/gh-slee/agentic-sdlc) | Vai trò, mức độ rủi ro, cổng chất lượng, bằng chứng, nguồn gốc và khôi phục. | Quản trị/quy trình phát triển phần mềm; Apache-2.0 theo lần kiểm tra trước; có giới hạn môi trường được ghi bên dưới. |
| **Quy trình phát triển phần mềm** | [Agent Toolkit](https://github.com/eai-org/agent-toolkit) | Tạo, tinh gọn, đánh giá và cải tiến Skills; quản lý ngữ cảnh và kế hoạch thực thi. | Tạo Skill/cải tiến liên tục; MIT theo lần kiểm tra trước. |
| **Đa lĩnh vực / Thư viện Skills** | [OpenSkills](https://github.com/CODE-SAURABH/OpenSkills) | Thư viện Skills tổng quát để khảo sát theo từng trường hợp sử dụng về giao diện, dịch vụ phía máy chủ hoặc quy trình phát triển. | Chưa xếp vào một lĩnh vực cụ thể khi chưa kiểm tra từng Skill. |
| **Đa lĩnh vực / Bộ chuyển đổi Agent** | [Agent Skills](https://github.com/UtkarshDubeyGIT/agent-skills) | Nghiên cứu cách đóng gói và cung cấp hướng dẫn cho nhiều tác nhân lập trình. | README tuyên bố có bộ chuyển đổi Junie; lần kiểm tra chưa tìm thấy LICENSE ở thư mục gốc, không sao chép/tích hợp trước khi xác minh. |

### Skills thực tế đang có trong repo

| Skill | Vị trí | Phân loại | Phạm vi |
|---|---|---|---|
| `launch-multi-ai-chat` — bộ chuyển đổi Codex | [multi-ai-chat-desktop-v2](projects/software-factory/multi-ai-chat-desktop-v2/.agents/skills/launch-multi-ai-chat/SKILL.md) | Riêng dự án / Vận hành phát triển phần mềm | Kiểm tra điều kiện, khởi chạy, xem trạng thái, dừng và xác minh ứng dụng Tauri cục bộ. |
| `launch-multi-ai-chat` — bộ chuyển đổi Claude Code | [multi-ai-chat-desktop-v2](projects/software-factory/multi-ai-chat-desktop-v2/.claude/skills/launch-multi-ai-chat/SKILL.md) | Riêng dự án / Vận hành phát triển phần mềm | Cùng quy trình trên, có cấu hình tắt việc tự động gọi mô hình. |
| `launch-multi-ai-chat` — bộ chuyển đổi Codex | [multi-ai-chat-legacy-import](projects/software-factory/multi-ai-chat-legacy-import/.agents/skills/launch-multi-ai-chat/SKILL.md) | Riêng dự án / Vận hành phát triển phần mềm | Bản dành cho dự án nhập từ hệ thống cũ. |
| `ui-ux` | [Agent-Skills/frontend/ui-ux](Agent-Skills/frontend/ui-ux/SKILL.md) | Dùng chung / Giao diện người dùng | Bản rẽ nhánh dùng được trên nhiều môi trường từ `evondevKit`; kèm giấy phép MIT và thông tin nguồn gốc; bước kiểm tra/trình duyệt là tùy chọn, chưa kiểm thử hành vi độc lập trên DevForge. |
| 15 kỹ năng quy trình được điều chỉnh từ Superpowers | [Agent-Skills/core](Agent-Skills/core/README.md) | Quy trình phát triển phần mềm | Quy trình dùng chung; kèm thông báo MIT và thông tin nguồn gốc; chưa kiểm thử hành vi trên DevForge. |

**Kết quả kiểm kê:** ngoài các quy trình riêng cho từng dự án được đóng gói thành bộ chuyển đổi/bản dự án ở trên, `Agent-Skills/` hiện có 15 Skill quy trình dùng được trên nhiều môi trường trong `core/` và Skill giao diện dùng chung `ui-ux`. Không di chuyển Skill riêng của dự án vào thư viện dùng chung chỉ để lấp nhóm.

**Cập nhật sau kiểm kê:** `ui-ux` đã được tiếp nhận tại `Agent-Skills/frontend/ui-ux/`; đoạn kiểm kê ngay trên ghi nhận trạng thái trước khi hoàn tất rà soát khả năng dùng trên nhiều môi trường. Skill này dùng bước kiểm tra bằng Bash và dò thử qua trình duyệt khi có hỗ trợ, có phương án thủ công thay thế và không tự cài gói phụ thuộc.

## Nguồn nghiên cứu ưu tiên

| Nguồn | Giá trị cần khảo sát | License đã kiểm tra | Trạng thái |
|---|---|---|---|
| [Superpowers](https://github.com/obra/superpowers) | Phương pháp phát triển phần mềm từ đầu đến cuối; tìm ý tưởng, lập kế hoạch, TDD, tác nhân con, rà soát mã, gỡ lỗi và kiểm chứng. | MIT | Đã tiếp nhận 15 Skill dùng được trên nhiều môi trường theo yêu cầu PO; chưa kiểm chứng hành vi trên DevForge |
| [Agent Toolkit](https://github.com/eai-org/agent-toolkit) | Tạo/cải tiến Skills, tự cải thiện, quản lý ngữ cảnh, tinh chỉnh-lập kế hoạch-thực hiện và tài liệu gọn. | MIT | Ưu tiên cao — tạo Skill và cải tiến liên tục |
| [Agentic SDLC](https://github.com/gh-slee/agentic-sdlc) | Thỏa thuận vai trò, mức độ rủi ro, cổng chất lượng, bằng chứng kiểm thử, nguồn gốc và khôi phục. | Apache-2.0 | Ưu tiên — quản trị/quy trình phát triển; ưu tiên Codex, Python 3.12 trở lên; công cụ khung hiện thử nghiệm trên macOS/Linux |
| [Agent Skills](https://github.com/UtkarshDubeyGIT/agent-skills) | Một nguồn hướng dẫn chuẩn và bộ chuyển đổi cho nhiều tác nhân lập trình; README hiện tuyên bố có bộ chuyển đổi Junie. | Chưa tìm thấy LICENSE ở thư mục gốc trong lần kiểm tra | Chỉ khảo sát khả năng tương thích; không sao chép hoặc tích hợp trước khi xác minh giấy phép |

## Công cụ hỗ trợ tác nhân

Các dự án dưới đây bổ trợ cho Skills nhưng không mặc định được xem là Skill:
- [Playwright MCP](https://github.com/microsoft/playwright-mcp) — tương tác và kiểm thử qua trình duyệt.
- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) — gỡ lỗi, kiểm tra và phân tích hiệu năng trên Chrome.
- [Promptfoo](https://github.com/promptfoo/promptfoo) — đánh giá, kiểm thử và kiểm thử đối kháng ứng dụng AI/mô hình ngôn ngữ lớn (LLM).
- [PrprprWarp](https://github.com/StarsailsClover/PrprprWarp) — thu thập ảnh chụp trạng thái website và dữ liệu phục vụ phân tích/tái dựng.
- [Multi AI Chat Desktop](https://github.com/TED-H-com/multi-ai-chat-desktop) — mã nguồn ứng dụng tham khảo; không phải thư viện Skills.

## Định hướng phát triển

Mục tiêu là xây dựng **Phương pháp làm việc của Agent trong DevForge** độc lập với một nhà cung cấp Agent, sau đó đóng gói thành Skills có thể tái sử dụng.
1. Dùng Superpowers làm ứng viên nền tảng cho vòng đời công việc; không mặc định áp dụng nguyên trạng.
2. Khảo sát Agent Toolkit để thiết kế quy trình tạo Skill, tự cải tiến có kiểm soát và quản lý ngữ cảnh.
3. Khảo sát Agentic SDLC để bổ sung vai trò, cổng kiểm soát rủi ro, bằng chứng, nguồn gốc và khả năng khôi phục khi phù hợp.
4. Đánh giá bộ chuyển đổi và định dạng chung để một nguồn hướng dẫn có thể phục vụ Junie, Codex, Claude Code, Gemini CLI và các Agent khác; kiểm tra thực tế từng nền tảng.
5. Đối chiếu với hành vi quan sát được của Junie qua các nhiệm vụ mẫu. Không tuyên bố sao chép suy nghĩ nội bộ hoặc hành vi không thể quan sát.
6. Chỉ tạo Skill trong [Agent-Skills/](Agent-Skills/README.md) sau khi có phạm vi, ví dụ, kiểm chứng, nguồn gốc và license rõ ràng.

## Nguyên tắc tiếp nhận và giấy phép

- Đối chiếu giấy phép, NOTICE, thông tin ghi công, nguồn gốc và điều khoản của dự án nguồn trước khi tiếp nhận hoặc phân phối tài sản.
- Đọc LICENSE, NOTICE, thông tin ghi công và nguồn gốc của từng dự án nguồn trước khi sao chép hoặc điều chỉnh bất kỳ nội dung nào.
- Giữ nguyên giấy phép và thông báo của bên thứ ba; giấy phép DevForge không thay thế giấy phép của dự án nguồn.
- Chưa xác minh giấy phép hoặc nguồn gốc thì chỉ ghi nhận liên kết, không nhập mã, chỉ dẫn, Skill hay tài liệu.
- Ưu tiên viết Skill mới bằng ngôn ngữ và ví dụ độc lập dựa trên yêu cầu của DevForge; nếu điều chỉnh nội dung upstream thì tuân thủ đầy đủ điều kiện license.
- Không cài tập lệnh, hook, máy chủ MCP hay gói phụ thuộc từ nguồn tham khảo chỉ vì README đề xuất; phải rà soát quyền, hành vi, gói phụ thuộc và phạm vi dữ liệu trước.

## Quy trình đánh giá

Junie hoặc tác nhân lập trình được giao nghiên cứu phải: (1) đọc toàn bộ hướng dẫn DevForge liên quan; (2) kiểm tra mã nguồn, giấy phép và cấu trúc từng dự án nguồn; (3) lập ma trận nội dung trùng lặp/khoảng trống; (4) đề xuất giữ lại, tham khảo ý tưởng, viết lại độc lập, tích hợp có điều kiện hoặc loại bỏ; (5) tạo Skills và kiểm thử mẫu trên nhánh riêng; (6) báo cáo bằng chứng, giới hạn và rủi ro để PO duyệt.

Kết quả nghiên cứu, giả thuyết và thử nghiệm phải được ghi lại trong Git. Agent không tự phê duyệt hoặc gộp thay đổi; PO là người rà soát và quyết định việc gộp.

## Nơi lưu kết quả

Các Skill đã được nghiên cứu, cải tiến và chấp nhận được lưu tại [Agent-Skills/](Agent-Skills/README.md). Các nguồn phần mềm nguồn mở (OSS) chưa qua đánh giá tiếp tục nằm trong danh mục tham khảo này.
Thư viện Skills dành cho Agent và thư viện quy trình dành cho người dùng MultiAiChat là hai sản phẩm riêng biệt.
