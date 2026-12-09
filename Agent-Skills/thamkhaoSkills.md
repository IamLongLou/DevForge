# Catalog Skills tham khảo

> Tài liệu này ghi nhận nguồn đã nghiên cứu và ứng viên tham khảo; không có nghĩa Skills đã được DevForge chấp nhận hoặc cài đặt. Các bản sao dưới `references/` chỉ là snapshot để tra cứu, không phải Skills đầy đủ/có thể nạp độc lập. Hãy xem `SOURCE.md` và license cạnh từng snapshot trước khi sử dụng hoặc phân phối lại.

## Các nguồn đã có trong danh mục DevForge

Các nguồn sau đã được ghi nhận trong [AGENT-SKILLS.md](../AGENT-SKILLS.md). Không sao chép lại nội dung đã được tích hợp vào thư viện; license/trạng thái bên dưới lấy từ kiểm kê hiện có và cần được kiểm tra lại trước khi có thay đổi phân phối.

| Nguồn | Skills / phạm vi được tham khảo | License và trạng thái |
|---|---|---|
| [evondevKit](https://github.com/evondev/evondevKit) | UI/UX web; nguồn của Skill `ui-ux` đã được điều chỉnh trong [`frontend/ui-ux`](./frontend/ui-ux/README.md). | Đã có bản điều chỉnh trong thư viện; không tạo bản sao thứ hai. Xem provenance và license của bản cục bộ. |
| [webEmbedding](https://github.com/KeiaiLab/webEmbedding) | Khảo sát website, tái dựng giao diện và kiểm chứng bằng trình duyệt. | Chỉ tham khảo link; chưa sao chép. Kiểm tra license và từng Skill trước khi tiếp nhận. |
| [AgentFlow](https://github.com/VoVuongThanhDat/agentflow) | Quy trình cho dịch vụ phía máy chủ, API, bảo mật, rà soát và kiểm thử. | Chỉ tham khảo link; chưa sao chép. Kiểm tra license và từng Skill trước khi tiếp nhận. |
| [Superpowers](https://github.com/obra/superpowers) | Brainstorming, kế hoạch, TDD, debugging, review và quy trình phát triển. | 15 Skills đã được điều chỉnh vào [`core/`](./core/README.md); MIT theo kiểm kê hiện có. Dùng bản trong thư viện thay vì tạo bản sao khác. |
| [Agentic SDLC](https://github.com/gh-slee/agentic-sdlc) | Vai trò, cổng chất lượng, mức rủi ro, bằng chứng, provenance và khôi phục. | Apache-2.0 theo kiểm kê hiện có; chỉ tham khảo, chưa sao chép. Có giới hạn môi trường được ghi trong `AGENT-SKILLS.md`. |
| [Agent Toolkit](https://github.com/eai-org/agent-toolkit) | Tạo, đánh giá và cải tiến Skills; quản lý ngữ cảnh và kế hoạch. | MIT theo kiểm kê hiện có; chỉ tham khảo, chưa sao chép. |
| [OpenSkills](https://github.com/CODE-SAURABH/OpenSkills) | Bộ sưu tập Skills nhiều lĩnh vực để khảo sát theo từng trường hợp. | Chỉ tham khảo danh mục; license của từng Skill chưa được xác minh. |
| [Agent Skills — UtkarshDubeyGIT](https://github.com/UtkarshDubeyGIT/agent-skills) | Cách đóng gói và nạp hướng dẫn cho nhiều coding agents. | License gốc chưa được xác minh; không sao chép hoặc tích hợp. |

## Ứng viên mới đã tìm

| Skill / nguồn | File nguồn chính xác | License / trạng thái snapshot | Mức phù hợp và giới hạn |
|---|---|---|---|
| `rust-best-practices` và `rust-review` — [BeautifulRust](https://github.com/morganlinton/BeautifulRust) | [`rust-best-practices/SKILL.md`](https://github.com/morganlinton/BeautifulRust/blob/b9718436d77ee7bcf17cdcb6aa27628feb95d97a/skills/rust-best-practices/SKILL.md) · [`rust-review/SKILL.md`](https://github.com/morganlinton/BeautifulRust/blob/b9718436d77ee7bcf17cdcb6aa27628feb95d97a/skills/rust-review/SKILL.md) | MIT; đã snapshot entrypoint và LICENSE tại [`references/beautifulrust`](./references/beautifulrust/SOURCE.md), commit `b9718436d77ee7bcf17cdcb6aa27628feb95d97a`. | Phù hợp Rust/Tauri backend. Tài liệu digest trong `references/` upstream không được chép; một số gợi ý lint/toolchain cần đối chiếu với quy ước project. |
| `e2e-reviewer`, `e2e-debugger`, `playwright-test-generator` — [voidmatcha/e2e-skills](https://github.com/voidmatcha/e2e-skills) | [`e2e-reviewer/SKILL.md`](https://github.com/voidmatcha/e2e-skills/blob/7128048451e5876386ebe466ecc0012fc816c729/skills/e2e-reviewer/SKILL.md) · [`e2e-debugger/SKILL.md`](https://github.com/voidmatcha/e2e-skills/blob/7128048451e5876386ebe466ecc0012fc816c729/skills/e2e-debugger/SKILL.md) · [`playwright-test-generator/SKILL.md`](https://github.com/voidmatcha/e2e-skills/blob/7128048451e5876386ebe466ecc0012fc816c729/skills/playwright-test-generator/SKILL.md) | Apache-2.0; snapshot entrypoints, LICENSE và NOTICE tại [`references/e2e-skills`](./references/e2e-skills/SOURCE.md), commit `7128048451e5876386ebe466ecc0012fc816c729`. | Có ích để rà và debug E2E Playwright/Cypress. Các reference, scanner và scripts không được chép; một số quy trình yêu cầu các file phụ trợ và có cổng phê duyệt trước khi chạy. Không xem snapshot là dùng được độc lập. |
| Tauri Rust backend, capabilities/ACL, plugins, bundling/updater — [Agents Inc Skills](https://github.com/agents-inc/skills) | Snapshot `desktop-plugins-tauri/SKILL.md` có đường dẫn chính xác [`tại upstream`](https://github.com/agents-inc/skills/blob/845a1f2833eedc494bb82e3172710c06cab547a1/dist/plugins/desktop-plugins-tauri/skills/desktop-plugins-tauri/SKILL.md); các chủ đề Tauri khác được ghi nhận ở mức repo, chưa pin file riêng. | MIT theo LICENSE ở root; snapshot entrypoint và LICENSE tại [`references/agents-inc`](./references/agents-inc/SOURCE.md), commit `845a1f2833eedc494bb82e3172710c06cab547a1`. | File được chép tập trung hệ plugin Tauri, không bao quát toàn bộ Tauri core. Các `examples/` và `reference.md` không được chép; cần đối chiếu tài liệu Tauri chính thức trước khi áp dụng. |
| `react-best-practices` — [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills) | Trang repo upstream; đường dẫn file và điều kiện phân phối cần xác minh lại trước khi dùng. | Skill có metadata khai báo MIT nhưng chưa xác nhận được LICENSE cấp ở repository; chỉ ghi link, không snapshot. | Có quy tắc hiệu năng React; một số hướng dẫn có thể dành riêng cho Next.js, trong khi app hiện dùng React/Vite. |
| [VoltAgent Awesome Agent Skills](https://github.com/VoltAgent/awesome-agent-skills) | Danh mục khám phá các repo Skills khác, không phải một bộ Skill đơn lẻ. | Chỉ ghi link; license/an toàn của từng mục do repo tuyển chọn không được bảo đảm. | Dùng để tìm ứng viên; phải rà license, nội dung, scripts và provenance của từng repo riêng. |

## Không phải Skill

Các nguồn Playwright MCP, Chrome DevTools MCP, Promptfoo, PrprprWarp và Multi AI Chat Desktop được phân loại là công cụ hoặc mã ứng dụng trong [AGENT-SKILLS.md](../AGENT-SKILLS.md), không phải nội dung Skill để chép vào `references/`.

## Nguyên tắc sử dụng snapshot

- Snapshot được giữ nguyên từ upstream đã pin; không cài, kích hoạt, chạy script hay tự động đưa vào thư mục Skills đang hoạt động.
- File `SOURCE.md` cạnh từng snapshot ghi commit, đường dẫn upstream, license và những phụ trợ bị lược khỏi bản sao.
- Trước khi dùng một hướng dẫn, mở đúng revision upstream và đọc mọi tài liệu mà `SKILL.md` yêu cầu; nếu thiếu reference, không giả định snapshot đầy đủ.
- Skills chưa được behavior-test hoặc chấp nhận cho DevForge; mọi tích hợp cần được rà riêng theo tiêu chí trong [`README.md`](./README.md).