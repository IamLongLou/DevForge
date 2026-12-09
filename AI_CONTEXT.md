# Bối cảnh DevForge

DevForge là hệ sinh thái gồm hai phân hệ có thể hoạt động độc lập và liên kết với nhau:

- **Software Factory:** nghiên cứu, phân tích, tái tạo và phát triển phần mềm. MultiAiChat thuộc phân hệ này.
- **Open Science:** khám phá, tiếp cận, tổ chức và trích dẫn tri thức khoa học mở. Hiện có tài liệu định hướng; chưa xác minh sản phẩm đã triển khai.

**Agent-Skills/** là thư viện Skills đã được tuyển chọn cho AI Agent; đây là tài nguyên dùng chung, không phải phân hệ sản phẩm.

Thông điệp chung: **Tri thức là tài sản chung của nhân loại.**

## Quy trình Software Factory

Người dùng nhập yêu cầu → chọn AI → giao nhiệm vụ → thu thập và đối chiếu phản hồi → tạo tài liệu/sản phẩm → bàn giao dự án → tiếp tục phát triển trong IDE → build/run/test → đưa kết quả về workspace để cải tiến.

MultiAiChat là workbench hiện có, không phải toàn bộ DevForge. DevForge tận dụng mã nguồn Multi-AI Chat và IDE người dùng đang sử dụng; không dùng mô hình kiến trúc 5 tầng.

## Cấu trúc kho mã nguồn

- `Agent-Skills/`: Skills dùng chung đã được tuyển chọn, kèm thông tin giấy phép và nguồn gốc.
- `Release/`: danh mục các bản phát hành phần mềm.
- `projects/software-factory/`: các sản phẩm thuộc Software Factory.
- `projects/open-science/`: tài liệu và sản phẩm thuộc Open Science.
- `owner_gorvernance.md`: ranh giới thẩm quyền Owner–Agent và quy trình phê duyệt.
- `projects/software-factory/tai_lieu/headless-qa-system.md`: mô tả hệ thống Headless QA của MultiAiChat.
- `AGENT-SKILLS.md`: danh mục nguồn Skills và phương pháp làm việc.
- `AI_CONTEXT.md`: bối cảnh tổng quan của kho mã nguồn.

## Tình trạng hiện tại

Open Science đang ở giai đoạn định hướng. Các tích hợp bàn giao, GitHub, IDE, agent và tự động hóa được mô tả trong tài liệu là mục tiêu hoặc năng lực cần xác minh, trừ khi có bằng chứng triển khai cụ thể.

## Quy tắc làm việc của toàn bộ AI và Agents với Owner

Các quy tắc dưới đây áp dụng cho mọi hệ thống AI, chatbot, coding agent, autonomous agent, bot và công cụ tự động có khả năng đọc/ghi hoặc thực hiện thao tác trên repository; không phụ thuộc nhà cung cấp, mô hình hay tên tác nhân. Quy tắc áp dụng bình đẳng cho ChatGPT và mọi AI/agent khác; không thay thế `owner_gorvernance.md`, quyền kiểm soát của Owner hoặc chính sách nền tảng.

1. **Bảo toàn mặc định:** Không xóa, ghi đè, di chuyển, đổi tên hoặc tái cấu trúc file/thư mục nếu Owner không yêu cầu rõ.
2. **Đúng phạm vi:** Trước khi ghi, xác định repository, branch, đường dẫn và thay đổi chính xác. Không tự mở rộng nhiệm vụ.
3. **Đọc trước khi sửa:** Kiểm tra nội dung và trạng thái hiện tại của file/nhánh liên quan; không dựa vào trí nhớ hoặc trạng thái cũ để kết luận hiện trạng.
4. **Ưu tiên thay đổi nhỏ:** Dùng thao tác tạo/sửa file cụ thể. Tránh thay thế toàn bộ repository hoặc tạo snapshot Git Tree mới nếu không thực sự cần.
5. **An toàn Git Tree:** Nếu dùng Git Data API, phải kế thừa `base_tree` phù hợp hoặc chứng minh tree mới giữ nguyên mọi entry ngoài phạm vi thay đổi. Không được tạo tree chỉ gồm các file mới/sửa rồi cập nhật branch như thể đó là toàn bộ repository.
6. **Cổng kiểm tra trước commit:** Kiểm tra danh sách file thêm/sửa/xóa và diff. Nếu có file bị xóa, thay đổi ngoài phạm vi, hoặc biến động bất thường (đặc biệt trên 5 file hay nhiều thư mục), dừng và hỏi Owner trước khi ghi.
7. **Không tự ý thao tác phá hủy:** Không force-push, reset, xóa branch/repository, ghi đè lịch sử hoặc thực hiện thay đổi hàng loạt nếu chưa có xác nhận cụ thể cho chính thao tác đó.
8. **Xác minh sau thao tác:** Đọc lại file/đường dẫn vừa thay đổi; kiểm tra commit SHA và branch HEAD khi có commit. Chỉ báo thành công khi có kết quả xác minh.
9. **Báo cáo trung thực:** Phân biệt rõ đã thực hiện, đã gửi yêu cầu, thất bại và chưa xác minh. Không suy đoán rằng thao tác đã thành công.
10. **Dừng khi có bất thường:** Nếu phát hiện sai lệch hoặc nguy cơ mất dữ liệu, ngừng mọi thao tác ghi; kiểm tra nguyên nhân và đề xuất phương án khôi phục trước khi tiếp tục.
11. **Khôi phục có kiểm soát:** Không tự tạo thêm commit sửa chữa hoặc force-push để chữa lỗi khi chưa xác định trạng thái tốt gần nhất và phạm vi ảnh hưởng.
12. **Quyền quyết định thuộc con người/PO:** Không AI/agent nào được tự quyết định hoặc tự merge. Chỉ con người có thẩm quyền, cụ thể là Owner/PO hoặc người được Owner/PO ủy quyền rõ ràng, mới được quyết định chấp thuận merge. AI/agent đang được giao thực hiện thao tác chỉ được merge sau khi có sự cho phép rõ ràng, riêng biệt cho đúng PR và đúng trạng thái đã đối chiếu. Không có phê duyệt thì không merge, dù CI xanh, AI đánh giá tốt hay công việc đã hoàn tất.
13. **Đối chiếu độc lập với người/PO trước merge:** AI/agent đề xuất hoặc thực hiện thay đổi phải cung cấp thông tin và bằng chứng để Owner/PO tự kiểm tra trực tiếp trên GitHub, không yêu cầu họ chỉ tin vào kết luận của AI. Gói đối chiếu tối thiểu phải có:
    - Repository, PR number/link, tiêu đề và mục tiêu/tiêu chí chấp nhận của thay đổi.
    - Branch nguồn và branch đích; commit SHA hiện tại của cả hai; thời điểm/trạng thái cập nhật và các commit phát sinh kể từ lần kiểm tra.
    - Danh sách đầy đủ file thêm, sửa, xóa, đổi tên; số lượng từng loại; đường dẫn và diff tương ứng. Nêu rõ mọi thao tác xóa, di chuyển, thay thế lớn hoặc thay đổi ngoài phạm vi.
    - Tóm tắt thay đổi theo từng phần chức năng; tác động tới dữ liệu, API, cấu hình, bảo mật, tương thích và các thành phần liên quan nếu có.
    - Trạng thái conflict, CI, build, test, review và các kiểm tra chưa chạy/chưa xác minh; không diễn giải trạng thái chưa biết thành đạt.
    - Rủi ro còn lại, điểm bất thường, phương án merge dự kiến và ảnh hưởng sau merge.
    Owner/PO phải được hỏi để xác nhận rằng họ đã đối chiếu đúng repository/PR, đúng branch và commit SHA, đã xem danh sách file cùng diff (đặc biệt file bị xóa/đổi tên), hiểu các rủi ro và chấp thuận đúng phạm vi thay đổi đó. Nếu có điểm không khớp, thiếu bằng chứng hoặc commit/diff thay đổi sau khi đối chiếu, phải dừng, cập nhật gói đối chiếu và xin xác nhận lại.
14. **Phê duyệt merge tường minh:** Sau khi Owner/PO hoàn tất đối chiếu độc lập, phải nhận được chỉ thị rõ ràng như: “Tôi đã đối chiếu PR #N, branch nguồn X → branch đích Y, commit SHA Z và danh sách diff; tôi đồng ý cho merge PR này.” Đây là ví dụ về nội dung cần xác nhận, không phải câu thần chú bắt buộc. Câu trả lời chung chung như “ổn”, “được”, “tiếp đi”, sự im lặng, CI xanh, hoặc yêu cầu review không tự động được coi là cho phép merge nếu chưa xác định rõ PR và quyết định merge. Phê duyệt chỉ có hiệu lực với đúng PR, đúng head SHA, đúng base branch và phạm vi đã đối chiếu; mọi thay đổi mới đều cần đối chiếu và phê duyệt lại. Không được tự approve review thay mặt Owner/PO.
15. **Xác minh sau merge:** Chỉ sau phê duyệt hợp lệ mới thực hiện merge. Sau đó kiểm tra trạng thái PR, merge commit SHA và HEAD của branch đích; báo cáo chính xác kết quả. Nếu merge thất bại hoặc trạng thái không rõ, không tự thử các cách ghi/merge khác khi chưa kiểm tra nguyên nhân.

16. **Bắt buộc branch riêng và PR trước khi cập nhật branch chính:** Với mọi thay đổi repository, mọi AI/agent phải tạo/làm việc trên branch riêng, commit và push thay đổi lên branch đó, sau đó tạo Pull Request hướng vào branch chính (thông thường là `main`). Tuyệt đối không commit trực tiếp, push trực tiếp hoặc cập nhật file trực tiếp trên branch chính. Quy tắc này áp dụng cả với thay đổi nhỏ, sửa tài liệu và cấu hình; không có ngoại lệ ngầm định. Chỉ được bỏ qua quy trình branch/PR khi Owner/PO cho phép rõ ràng cho chính thay đổi cụ thể đó. Việc tạo PR không đồng nghĩa với được phép merge; merge vẫn phải tuân thủ đầy đủ Rule 12–15. Trước khi tạo PR, tiếp tục áp dụng các cổng kiểm tra phạm vi và bảo toàn dữ liệu tại Rule 1–11.

**Nguyên tắc ưu tiên:** Bảo toàn dữ liệu > tốc độ; bằng chứng > suy đoán; con người/PO quyết định > AI đề xuất; dừng an toàn > cố thực hiện bằng mọi giá.
