# Thiết kế catalog và bản tham khảo Skills

## Ý định

Tạo một điểm tra cứu trong thư viện `Agent-Skills` của DevForge về các Skills đã nghiên cứu, gồm nguồn, file upstream, giấy phép, mức độ phù hợp và trạng thái tiếp nhận. Các file được sao lưu chỉ để tham khảo, không tự động trở thành Skills đang hoạt động.

## Phạm vi

- Thêm `Agent-Skills/thamkhaoSkills.md`, liệt kê các nguồn đã có trong `AGENT-SKILLS.md` cùng các ứng viên mới đã tìm: BeautifulRust, `voidmatcha/e2e-skills`, `agents-inc/skills`, Vercel React Best Practices và VoltAgent Awesome Agent Skills. Phân biệt Skill, thư viện tuyển chọn và công cụ; ghi link tới file cụ thể, license, commit nguồn khi xác minh được, tương thích và trạng thái sao chép.
- Đặt snapshot gọn trong `Agent-Skills/references/`: chỉ sao chép `SKILL.md`, LICENSE/NOTICE và `SOURCE.md` ghi URL, upstream path, commit SHA và những tài liệu hỗ trợ được dẫn link nhưng không chép. Snapshot chỉ để xem nhanh, không phải bản Skill đầy đủ hoặc có thể cài/chạy độc lập.
- Các `SKILL.md` được snapshot: BeautifulRust `rust-best-practices` và `rust-review`; `voidmatcha/e2e-skills` `e2e-reviewer`, `e2e-debugger`, `playwright-test-generator`; Agents Inc `desktop-plugins-tauri` (file nguồn đã xác định tại `dist/plugins/desktop-plugins-tauri/skills/desktop-plugins-tauri/SKILL.md`). Không sao chép scripts, packages, hooks, installers, examples hoặc các tài liệu tham chiếu khác.
- Không sao chép Vercel khi upstream chưa có LICENSE phân phối rõ dù skill có trường metadata `MIT`; VoltAgent là danh sách liên kết, nên chỉ ghi nhận. Những nguồn cũ đã được tích hợp (Superpowers và `ui-ux`) được liên kết tới bản trong thư viện, không tạo bản sao thứ hai.
- Thêm liên kết tới catalog trong `Agent-Skills/README.md`.

## Các phương án

1. **Chỉ lập catalog:** gọn, tránh bản sao lỗi thời nhưng không đáp ứng yêu cầu lưu file nguồn.
2. **Catalog và bản sao tham khảo riêng — được chọn:** đáp ứng yêu cầu có file gốc, đồng thời tách chúng khỏi Skills đang dùng và giữ provenance/license.

## Ràng buộc và ngoài phạm vi

- Chỉ thay đổi thư viện dùng chung `Agent-Skills` trong repository DevForge; không sửa hoặc chép nội dung sang `D:\multi-ai-chat-desktop[DEV]` hay project v2.
- Không cài, kích hoạt, kiểm thử hành vi hoặc khẳng định các Skills đã được DevForge chấp nhận; catalog phải ghi rõ giới hạn phù hợp, như yêu cầu WSL của `e2e-skills` trên Windows và việc file hỗ trợ chỉ còn trên upstream.
- Chỉ phân phối bản sao khi license và thông báo bắt buộc đã được kiểm tra; nội dung không đủ căn cứ chỉ có link và trạng thái chờ.
- Đưa thay đổi lên GitHub bằng branch/PR để Owner rà soát; không tự merge.

## Kiểm chứng

Rà từng file đã chép so với upstream đã pin, xác nhận LICENSE/NOTICE và các link còn hiệu lực, kiểm tra catalog không đặt bản tham khảo vào thư mục Skill đang hoạt động, rồi chạy `git diff --check`. Không cần chạy test ứng dụng.