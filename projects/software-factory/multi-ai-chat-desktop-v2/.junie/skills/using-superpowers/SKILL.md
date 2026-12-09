---
name: using-superpowers
description: Dùng khi bắt đầu mọi cuộc hội thoại để biết cách tìm và sử dụng Skills; yêu cầu gọi Skill trước mọi phản hồi, kể cả câu hỏi làm rõ
---

<SUBAGENT-STOP>
Nếu bạn được điều phối làm tác nhân con để thực hiện một nhiệm vụ cụ thể, hãy bỏ qua Skill này.
</SUBAGENT-STOP>

<EXTREMELY-IMPORTANT>
Nếu bạn cho rằng có dù chỉ 1% khả năng một Skill phù hợp với việc đang làm, bạn TUYỆT ĐỐI PHẢI gọi Skill đó.

NẾU CÓ SKILL PHÙ HỢP VỚI NHIỆM VỤ, BẠN KHÔNG ĐƯỢC TÙY Ý BỎ QUA. BẠN PHẢI DÙNG SKILL ĐÓ.

Quy tắc này không thể thương lượng. Không được viện lý do để né tránh.
</EXTREMELY-IMPORTANT>

## Quy tắc

**Gọi các Skill phù hợp hoặc được yêu cầu TRƯỚC mọi phản hồi hay thao tác** — kể cả câu hỏi làm rõ, khám phá mã nguồn hoặc kiểm tra tệp. Nếu xác định Skill không phù hợp với tình huống, bạn không cần tiếp tục dùng nó.

**Trước khi lập kế hoạch:** nếu chưa cùng trao đổi tìm hướng giải quyết, hãy gọi Skill `brainstorming` trước.

Sau đó thông báo “Đang dùng [Skill] để [mục đích]” và làm đúng theo Skill. Nếu Skill có danh sách kiểm tra, hãy tạo một việc cần làm cho mỗi mục.

## Thứ tự ưu tiên của Skill

Khi có nhiều Skill phù hợp, hãy dùng Skill quy trình trước để xác định cách làm, rồi mới dùng Skill triển khai (chẳng hạn `frontend-design`). `brainstorming` và `systematic-debugging` là các Skill quy trình thường gặp trong Superpowers, nhưng quy tắc này áp dụng cho mọi Skill.

- “Hãy xây dựng X” → trước hết dùng `superpowers:brainstorming`, sau đó dùng Skill triển khai.
- “Sửa lỗi này” → trước hết dùng `superpowers:systematic-debugging`, sau đó dùng Skill theo lĩnh vực.

## Dấu hiệu cảnh báo

Những suy nghĩ sau có nghĩa là PHẢI DỪNG — bạn đang tự hợp lý hóa việc bỏ qua quy tắc:

| Suy nghĩ | Thực tế |
|---------|---------|
| “Đây chỉ là câu hỏi đơn giản” | Câu hỏi cũng là nhiệm vụ. Hãy kiểm tra Skills. |
| “Trước tiên tôi cần thêm ngữ cảnh” | Phải kiểm tra Skill TRƯỚC KHI hỏi làm rõ. |
| “Để tôi khám phá mã nguồn trước” | Skill hướng dẫn CÁCH khám phá. Hãy kiểm tra trước. |
| “Tôi có thể xem Git/tệp thật nhanh” | Tệp không có ngữ cảnh hội thoại. Hãy kiểm tra Skills. |
| “Để tôi thu thập thông tin trước” | Skill hướng dẫn cách thu thập thông tin. |
| “Việc này không cần Skill chính thức” | Nếu đã có Skill thì hãy dùng. |
| “Tôi nhớ Skill này rồi” | Skills luôn được cập nhật. Hãy đọc phiên bản hiện tại. |
| “Việc này không tính là nhiệm vụ” | Thực hiện thao tác tức là làm nhiệm vụ. Hãy kiểm tra Skills. |
| “Skill này quá rườm rà” | Việc đơn giản có thể trở nên phức tạp. Hãy dùng Skill. |
| “Tôi làm trước một việc nhỏ này thôi” | Kiểm tra TRƯỚC KHI làm bất cứ điều gì. |
| “Việc này có vẻ hữu ích” | Hành động thiếu kỷ luật gây lãng phí. Skills giúp tránh điều đó. |
| “Tôi biết khái niệm đó rồi” | Biết khái niệm không đồng nghĩa với áp dụng. Hãy gọi Skill. |

## Cách dùng trên nhiều Agent

Đây là Agent Skills tiêu chuẩn, không phải lệnh riêng của một nhà cung cấp. Junie tìm Skills của dự án trong `.junie/skills`; hãy chọn `SKILL.md` phù hợp theo `name` và `description`, đừng mặc định rằng có lệnh dạng dấu gạch chéo. Trợ lý khác có thể tìm các bản dùng chung trong `.agents/skills`.

Trước khi dùng khả năng tùy chọn, hãy kiểm tra xem phiên hiện tại có thực sự hỗ trợ hay không. Xem [`references/portable-agent-tools.md`](references/portable-agent-tools.md) để biết phương án thay thế tương thích với một Agent, chỉ xử lý văn bản hoặc dùng dòng lệnh. Tệp tham khảo riêng cho từng nền tảng là tùy chọn và chỉ áp dụng khi trợ lý hiện tại tương ứng với nền tảng đó.

## Chỉ dẫn của người dùng

Chỉ dẫn của người dùng và các tệp chỉ dẫn dự án mà trợ lý hiện tại đã nạp được ưu tiên hơn thiết lập mặc định không bắt buộc của Skill. Chỉ bỏ qua quy trình Skill khi người dùng yêu cầu rõ ràng.
