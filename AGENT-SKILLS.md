# Agent Skills Catalog

Danh mục tập trung các Skills, phương pháp làm việc và năng lực hỗ trợ AI Agent trong DevForge. Các liên kết là nguồn nghiên cứu; không đồng nghĩa đã tích hợp, kiểm định hoặc được phép sao chép nội dung.

## Phân biệt
- **Agent Methodology:** nguyên tắc và vòng đời làm việc tổng thể — hiểu yêu cầu, phân tích, lập kế hoạch, thực thi, review, kiểm chứng và bàn giao.
- **Skills:** quy trình chuyên biệt, có đầu vào/đầu ra và tiêu chí hoàn thành rõ ràng.
- **Agent Adapter:** cách đóng gói và nạp cùng một bộ hướng dẫn vào từng agent/runtime.
- **Tools:** công cụ thực thi hoặc kiểm thử; không tự thân là phương pháp hay Skill.

## Phân loại theo lĩnh vực

| Nhóm | Nguồn/Skill hiện có | Phạm vi phù hợp | Lưu ý |
|---|---|---|---|
| **Frontend** | [evondevKit](https://github.com/evondev/evondevKit) | UI/UX, thiết kế và đánh giá giao diện frontend. | Bản portable `ui-ux` đã được tiếp nhận tại [Agent-Skills/frontend/ui-ux](Agent-Skills/frontend/ui-ux/); provenance và giới hạn kiểm chứng được ghi kèm. |
| **Frontend** | [webEmbedding](https://github.com/KeiaiLab/webEmbedding) | Khảo sát website, cấu trúc giao diện, tái dựng và kiểm chứng frontend qua trình duyệt. | Năng lực browser/frontend; không đồng nhất với UI/UX design. |
| **Backend** | [AgentFlow](https://github.com/VoVuongThanhDat/agentflow) | Skills/workflow về Backend, API, bảo mật, review và kiểm thử. | Nguồn đa năng; chỉ xếp các workflow đúng phạm vi Backend vào nhóm này. |
| **Software Development Process** | [Superpowers](https://github.com/obra/superpowers) | Làm rõ yêu cầu, brainstorming, thiết kế, lập kế hoạch, TDD, debugging, review và verification. | 15 skill portable đã được đưa vào `Agent-Skills/core/`; upstream MIT, bản local đã điều chỉnh; hành vi trên DevForge chưa được kiểm chứng. |
| **Software Development Process** | [Agentic SDLC](https://github.com/gh-slee/agentic-sdlc) | Vai trò, risk profile, quality gates, bằng chứng, provenance và recovery. | Governance/SDLC; Apache-2.0 theo kiểm tra trước đây; có giới hạn môi trường đã ghi bên dưới. |
| **Software Development Process** | [Agent Toolkit](https://github.com/eai-org/agent-toolkit) | Tạo, tinh gọn, đánh giá và cải tiến Skills; quản lý context và kế hoạch thực thi. | Skill authoring/continuous improvement; MIT theo kiểm tra trước đây. |
| **Cross-domain / Skills Library** | [OpenSkills](https://github.com/CODE-SAURABH/OpenSkills) | Thư viện Skills tổng quát để khảo sát theo từng use case frontend, backend hoặc quy trình phát triển. | Chưa gán vào một lĩnh vực cụ thể khi chưa kiểm tra từng Skill. |
| **Cross-domain / Agent Adapter** | [Agent Skills](https://github.com/UtkarshDubeyGIT/agent-skills) | Nghiên cứu cách đóng gói và cung cấp hướng dẫn cho nhiều coding agent. | README tuyên bố có Junie adapter; chưa tìm thấy LICENSE ở root trong lần kiểm tra, không sao chép/tích hợp trước khi xác minh. |

### Skills thực tế đang có trong repo

| Skill | Vị trí | Phân loại | Phạm vi |
|---|---|---|---|
| `launch-multi-ai-chat` — Codex adapter | [multi-ai-chat-desktop-v2](projects/software-factory/multi-ai-chat-desktop-v2/.agents/skills/launch-multi-ai-chat/SKILL.md) | Project-specific / Software Development Operations | Audit prerequisite, launch, status, stop và xác minh app Tauri local. |
| `launch-multi-ai-chat` — Claude Code adapter | [multi-ai-chat-desktop-v2](projects/software-factory/multi-ai-chat-desktop-v2/.claude/skills/launch-multi-ai-chat/SKILL.md) | Project-specific / Software Development Operations | Cùng workflow trên, có cấu hình tắt model invocation tự động. |
| `launch-multi-ai-chat` — Codex adapter | [multi-ai-chat-legacy-import](projects/software-factory/multi-ai-chat-legacy-import/.agents/skills/launch-multi-ai-chat/SKILL.md) | Project-specific / Software Development Operations | Bản dành cho project legacy import. |
| `ui-ux` | [Agent-Skills/frontend/ui-ux](Agent-Skills/frontend/ui-ux/SKILL.md) | Shared / Frontend | Fork portable từ `evondevKit`; MIT và provenance đi kèm; audit/browser probe tùy chọn, chưa behavior-test độc lập trên DevForge. |
| 15 portable process skills derived from Superpowers | [Agent-Skills/core](Agent-Skills/core/README.md) | Software Development Process | Quy trình dùng chung; MIT notice và provenance đi kèm; chưa behavior-test trên DevForge. |

**Kết quả kiểm kê:** ngoài workflow project-specific được đóng gói thành các adapter/bản project ở trên, `Agent-Skills/` hiện có 15 skill quy trình portable trong `core/` và skill frontend dùng chung `ui-ux`. Không di chuyển các Skill project-local vào thư viện dùng chung chỉ để lấp nhóm.

**Cập nhật sau kiểm kê:** `ui-ux` đã được tiếp nhận tại `Agent-Skills/frontend/ui-ux/`; đoạn kiểm kê ngay trên ghi nhận trạng thái trước khi hoàn tất portability review. Skill này dùng audit Bash và browser probe theo khả năng sẵn có, có fallback thủ công và không tự cài dependency.

## Nguồn nghiên cứu ưu tiên

| Nguồn | Giá trị cần khảo sát | License đã kiểm tra | Trạng thái |
|---|---|---|---|
| [Superpowers](https://github.com/obra/superpowers) | Phương pháp phát triển phần mềm đầu-cuối; brainstorming, planning, TDD, subagents, code review, debugging và verification. | MIT | Đã tiếp nhận 15 skill portable theo yêu cầu PO; behavioral validation trên DevForge chưa chạy |
| [Agent Toolkit](https://github.com/eai-org/agent-toolkit) | Tạo/cải tiến Skills, self-improve, context hygiene, refine-plan-act và tài liệu tinh gọn. | MIT | Ưu tiên cao — skill authoring và cải tiến liên tục |
| [Agentic SDLC](https://github.com/gh-slee/agentic-sdlc) | Role contracts, risk profiles, quality gates, bằng chứng kiểm thử, provenance và recovery. | Apache-2.0 | Ưu tiên — governance/SDLC; Codex-first, Python 3.12+, công cụ framework hiện thử nghiệm macOS/Linux |
| [Agent Skills](https://github.com/UtkarshDubeyGIT/agent-skills) | Một nguồn hướng dẫn chuẩn và adapter cho nhiều coding agent; README hiện tuyên bố có Junie adapter. | Chưa tìm thấy LICENSE ở root trong lần kiểm tra | Chỉ khảo sát khả năng tương thích; không sao chép hoặc tích hợp trước khi xác minh giấy phép |

## Công cụ hỗ trợ Agent

Các dự án dưới đây bổ trợ cho Skills nhưng không mặc định được xem là Skills:
- [Playwright MCP](https://github.com/microsoft/playwright-mcp) — tương tác và kiểm thử qua trình duyệt.
- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) — debug, kiểm tra và phân tích hiệu năng trên Chrome.
- [Promptfoo](https://github.com/promptfoo/promptfoo) — đánh giá, kiểm thử và red-team ứng dụng AI/LLM.
- [PrprprWarp](https://github.com/StarsailsClover/PrprprWarp) — thu thập snapshot website và dữ liệu phục vụ phân tích/tái dựng.
- [Multi AI Chat Desktop](https://github.com/TED-H-com/multi-ai-chat-desktop) — mã nguồn ứng dụng tham khảo; không phải thư viện Skills.

## Định hướng phát triển

Mục tiêu là xây dựng **DevForge Agent Working Methodology** độc lập với một nhà cung cấp agent, sau đó đóng gói thành Skills có thể tái sử dụng.
1. Dùng Superpowers làm ứng viên nền tảng cho vòng đời công việc; không mặc định áp dụng nguyên trạng.
2. Khảo sát Agent Toolkit để thiết kế quy trình tạo Skill, tự cải tiến có kiểm soát và quản lý context.
3. Khảo sát Agentic SDLC để bổ sung vai trò, risk gates, bằng chứng, provenance và recovery khi phù hợp.
4. Đánh giá adapter và định dạng chung để một nguồn hướng dẫn có thể phục vụ Junie, Codex, Claude Code, Gemini CLI và các agent khác; kiểm tra thực tế từng nền tảng.
5. Đối chiếu với hành vi quan sát được của Junie qua các nhiệm vụ mẫu. Không tuyên bố sao chép suy nghĩ nội bộ hoặc hành vi không thể quan sát.
6. Chỉ tạo Skill trong [Agent-Skills/](Agent-Skills/README.md) sau khi có phạm vi, ví dụ, kiểm chứng, nguồn gốc và license rõ ràng.

## Nguyên tắc tiếp nhận và giấy phép

- Đối chiếu giấy phép, NOTICE, attribution, provenance và điều khoản upstream trước khi tiếp nhận hoặc phân phối tài sản.
- Đọc LICENSE, NOTICE, attribution và nguồn gốc của từng upstream trước khi sao chép hoặc điều chỉnh bất kỳ nội dung nào.
- Giữ nguyên license và thông báo của bên thứ ba; license DevForge không thay thế license upstream.
- Chưa xác minh license hoặc provenance thì chỉ ghi nhận liên kết, không nhập mã, prompt, Skill hay tài liệu.
- Ưu tiên viết Skill mới bằng ngôn ngữ và ví dụ độc lập dựa trên yêu cầu của DevForge; nếu điều chỉnh nội dung upstream thì tuân thủ đầy đủ điều kiện license.
- Không cài script, hook, MCP server hay dependency từ nguồn tham khảo chỉ vì README đề xuất; phải review quyền, hành vi, dependency và phạm vi dữ liệu trước.

## Quy trình đánh giá

Junie hoặc Coding Agent được giao nghiên cứu phải: (1) đọc toàn bộ hướng dẫn DevForge liên quan; (2) kiểm tra source, license và cấu trúc từng upstream; (3) lập ma trận trùng lặp/khoảng trống; (4) đề xuất giữ, học ý tưởng, viết lại độc lập, tích hợp có điều kiện hoặc loại bỏ; (5) tạo Skills và test mẫu trên nhánh riêng; (6) báo cáo bằng chứng, giới hạn và rủi ro để PO duyệt.

Kết quả nghiên cứu, giả thuyết và thử nghiệm phải được ghi lại trong Git. Agent không tự approve hoặc merge; PO là người duyệt và quyết định merge.

## Nơi lưu kết quả

Skills đã được nghiên cứu, cải tiến và chấp nhận được lưu tại [Agent-Skills/](Agent-Skills/README.md). Các nguồn OSS chưa qua đánh giá tiếp tục nằm trong danh mục tham khảo này.
Bộ Skills dành cho Agents và Workflow Library dành cho người dùng MultiAiChat là hai sản phẩm riêng biệt.
