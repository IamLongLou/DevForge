# DevForge

**DevForge là hệ sinh thái phần mềm và tri thức mở với tầm nhìn giúp nhiều người hơn có thể học hỏi, nghiên cứu và tạo ra công nghệ.** Thông điệp chung: **Tri thức là tài sản chung của nhân loại.**

Đây là tầm nhìn phát triển dài hạn, không phải mô tả rằng mọi sản phẩm hay dịch vụ bên dưới đã được triển khai.

## Hệ sinh thái

| Phân hệ | Vai trò | Trạng thái hiện tại |
|---|---|---|
| [Software Factory](projects/software-factory/README.md) | Nghiên cứu, phân tích, tái tạo, xây dựng và cải tiến phần mềm bằng các công cụ và quy trình phù hợp. | Đang có các dự án phần mềm; **MultiAIChat** là ứng dụng desktop/workbench hiện hữu, phục vụ học tập và nghiên cứu công nghệ, giải pháp. Đây chưa phải dịch vụ SaaS của DevForge. |
| [Open Science](projects/open-science/README.md) | Hướng tới khám phá, tiếp cận, tổ chức và trích dẫn tri thức khoa học mở. | Đang ở giai đoạn định hướng; chưa xác minh có sản phẩm nền tảng đã triển khai. |
| Các phân hệ tương lai | Mở rộng hệ sinh thái theo nhu cầu và bằng chứng thực tế. | Chưa xác định hoặc triển khai; sẽ được bổ sung khi có phạm vi rõ ràng. |

[Agent-Skills](Agent-Skills/README.md) là thư viện hướng dẫn dùng chung cho AI Agent, không phải một phân hệ sản phẩm.

## Tầm nhìn dài hạn

DevForge hướng tới xây dựng một **kho tri thức mở và nền tảng SaaS** giúp người học, nhà nghiên cứu và cộng đồng tiếp cận tài liệu, phương pháp và công cụ một cách thuận tiện. Tầm nhìn này lấy cảm hứng từ trải nghiệm khám phá và làm việc với tài liệu nghiên cứu của các nền tảng như SciSpace, nhưng không hàm ý DevForge hiện có các tính năng tương đương.

- **Ưu tiên ban đầu:** Công nghệ thông tin và khoa học y dược/y sinh; phạm vi có thể mở rộng về sau.
- **Khả năng tiếp cận:** cố gắng miễn phí tối đa hoặc duy trì chi phí thấp, đặc biệt quan tâm người học và cộng đồng ở các quốc gia có nguồn lực hạn chế.
- **Tri thức có trách nhiệm:** ưu tiên nguồn truy cập mở; chỉ thu thập, lưu trữ hoặc phân phối nội dung khi quyền truy cập và quyền sử dụng cho phép; giữ thông tin nguồn và trích dẫn. Nội dung y dược cần dựa trên nguồn đáng tin cậy, không thay thế tư vấn chuyên môn.
- **SaaS theo từng giai đoạn:** trước mắt có thể thử nghiệm với khoảng **1.000 tài khoản** và **100–200 người dùng đồng thời**. Đây là mục tiêu lập kế hoạch ban đầu, chưa phải năng lực đã kiểm thử hay cam kết tải; cần đánh giá hiệu năng, chi phí, bảo mật và khả năng vận hành trước khi xác nhận.

## Nguyên tắc phát triển

- **Free-first:** ưu tiên lựa chọn miễn phí hoặc chi phí thấp, đồng thời tính đến chi phí vận hành thực tế để dịch vụ có thể duy trì lâu dài.
- **Open-source first:** ưu tiên dự án, tiêu chuẩn và công cụ nguồn mở phù hợp; rà soát giấy phép và quyền sử dụng trước khi tích hợp.
- **Cloud-first, Local-minimal:** định hướng thiết kế cho nền tảng SaaS tương lai, nhằm giảm yêu cầu cài đặt và cấu hình trên máy người dùng. Đây không phải mô tả kiến trúc hiện tại của MultiAIChat, vốn là ứng dụng desktop.
- **Tái sử dụng trước khi tự xây:** tận dụng framework và dịch vụ trưởng thành khi phù hợp; chỉ xây phần đặc thù tạo giá trị cho DevForge, hạn chế làm lại công nghệ đã có.
- **An toàn và minh bạch:** bảo vệ dữ liệu người dùng, tôn trọng điều khoản nguồn tài liệu và phân biệt rõ tính năng đã kiểm chứng với kế hoạch.

## Định hướng hạ tầng SaaS

Định hướng là sử dụng và đánh giá Cloudflare cho các lớp biên như CDN, WAF, giới hạn lưu lượng và giảm tác động của DDoS. Không có dịch vụ đơn lẻ nào bảo đảm ngăn chặn mọi cuộc tấn công; thiết kế tương lai cần đánh giá thêm cách bảo vệ máy chủ gốc, xác thực, sao lưu, giám sát, ứng phó sự cố và tổng chi phí. **Hiện chưa có nền tảng SaaS DevForge hoặc tích hợp Cloudflare nào được xác nhận trong repository này.**

## Lộ trình ở mức định hướng

1. Tiếp tục học tập và nghiên cứu công nghệ, giải pháp qua các dự án hiện có như MultiAIChat.
2. Làm rõ nguồn tri thức, quyền sử dụng, yêu cầu trích dẫn và nhu cầu người dùng cho Open Science, trước tiên ở hai lĩnh vực ưu tiên.
3. Đánh giá khả thi về sản phẩm, kiến trúc Cloud-first, quyền riêng tư, bảo mật và chi phí; thử nghiệm tải trước khi xác nhận mục tiêu pilot.
4. Chỉ mở pilot SaaS khi có bằng chứng về năng lực, chi phí vận hành, bảo vệ dữ liệu và quy trình hỗ trợ; mở rộng hệ sinh thái theo kết quả thực tế.

Các bước trên chưa phải lịch phát hành hay lời hứa về tính năng. Phạm vi và thứ tự có thể thay đổi theo kết quả nghiên cứu, nguồn lực và sự chấp thuận của chủ dự án.

## Tìm hiểu thêm

- [Bối cảnh và hiện trạng DevForge](AI_CONTEXT.md)
- [Software Factory](projects/software-factory/README.md)
- [Open Science](projects/open-science/README.md)
- [Agent-Skills](Agent-Skills/README.md)
- [Quy tắc quản trị Owner–Agent](owner_gorvernance.md)
