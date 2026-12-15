# Trợ lý thông tin

Phân hệ DevForge nghiên cứu và xây dựng một trợ lý AI giúp người dùng nắm bắt nhanh các vấn đề phức tạp bằng cách tự động tìm kiếm, thu thập, đọc, đối chiếu và tổng hợp thông tin từ nhiều nguồn trên Internet.

**Trạng thái:** Giai đoạn định hướng và thiết kế; chưa có chức năng triển khai nào được xác minh.

## 1. Mục tiêu

Thay vì tự tìm và đọc từng bài báo, báo cáo hay tài liệu, người dùng đưa ra một câu hỏi hoặc chủ đề. Hệ thống thực hiện quy trình nghiên cứu nhiều nguồn và tạo báo cáo có dẫn chứng để người dùng đọc, kiểm tra và tự đưa ra nhận định.

Đây là công cụ hỗ trợ nghiên cứu và tăng tốc độ tiếp nhận thông tin, không phải hệ thống tự quyết định thay người dùng.

## 2. Nguyên tắc phạm vi nghiên cứu

Thứ tự nghiên cứu mặc định:

1. **Việt Nam trước:** tìm hiểu thực trạng trong nước từ báo chí, văn bản và dữ liệu nhà nước, báo cáo chuyên ngành, nghiên cứu khoa học, tổ chức xã hội và các nguồn có liên quan.
2. **Toàn cầu tiếp theo:** mở rộng tìm kiếm ra các quốc gia và tổ chức quốc tế để tìm dữ liệu, kinh nghiệm, mô hình, xu hướng và các trường hợp đối chiếu.
3. **Đối chiếu với Việt Nam:** so sánh bối cảnh, dữ liệu, nguyên nhân, điều kiện và khác biệt; không mặc định mô hình nước ngoài có thể áp dụng nguyên trạng tại Việt Nam.

Có thể sử dụng nguồn tiếng Việt và nguồn ngoại ngữ viết về Việt Nam. Không giới hạn nghiên cứu quốc tế chỉ ở các nguồn tiếng Anh.

## 3. Quy trình nghiên cứu dự kiến

1. **Tiếp nhận câu hỏi:** xác định chủ đề, phạm vi, khoảng thời gian và các khía cạnh cần nghiên cứu.
2. **Lập kế hoạch tìm kiếm:** chia chủ đề thành các câu hỏi nhỏ và xác định nhóm nguồn cần tìm.
3. **Tìm kiếm và thu thập:** truy vấn công cụ tìm kiếm, nguồn dữ liệu/API, RSS và website phù hợp; chỉ truy cập và lưu trữ trong phạm vi được phép.
4. **Làm sạch dữ liệu:** chuẩn hóa nội dung và siêu dữ liệu, loại bản trùng, nhận diện các bài đăng lại cùng một nguồn tin gốc.
5. **Trích xuất bằng chứng:** lưu đoạn nội dung, số liệu, ngày xuất bản, tác giả/đơn vị, URL gốc và thời điểm thu thập.
6. **Đánh giá và đối chiếu:** kiểm tra độ tin cậy, tính mới, mức độ độc lập giữa các nguồn, mâu thuẫn và thông tin còn thiếu.
7. **Phân tích:** tổng hợp theo từng khía cạnh; có thể dùng nhiều AI/Agent phân tích độc lập trên cùng tập bằng chứng, sau đó phản biện và kiểm chứng.
8. **Tổng hợp báo cáo:** trình bày bức tranh tổng thể, dẫn nguồn tới bằng chứng cụ thể và nêu rõ giới hạn của kết luận.

## 4. Cấu trúc báo cáo đầu ra

Một báo cáo nghiên cứu có thể gồm:

- Tóm tắt điều hành và các phát hiện chính.
- Bối cảnh và thực trạng Việt Nam.
- Dữ liệu, số liệu và bằng chứng theo từng khía cạnh.
- Các luồng quan điểm và lợi ích của những bên liên quan.
- Phân tích nguyên nhân, tác động và mối liên hệ.
- Bức tranh quốc tế và các trường hợp tham khảo.
- Đối chiếu quốc tế với điều kiện Việt Nam.
- Những điểm còn tranh cãi, thiếu dữ liệu hoặc chưa thể xác minh.
- Danh mục nguồn tham khảo và liên kết tới nội dung gốc.

## 5. Nguyên tắc về bằng chứng và độ tin cậy

- Mỗi nhận định quan trọng cần truy ngược được về nguồn và đoạn bằng chứng hỗ trợ.
- Phân biệt dữ kiện đã được xác minh, nhận định của nguồn, suy luận của AI và giả thuyết.
- Không coi nhiều bài đăng lại cùng một thông cáo hoặc hãng tin là nhiều xác nhận độc lập.
- Không đánh đồng số lượng nguồn với độ chính xác.
- Khi các nguồn mâu thuẫn, trình bày sự khác biệt và căn cứ của từng bên; không tự ý chọn một phía nếu bằng chứng chưa đủ.
- Ghi nhận ngày xuất bản và thời điểm thu thập để đánh giá tính cập nhật.
- Không tạo nguồn, số liệu, trích dẫn hoặc đường dẫn không tồn tại.
- Tuân thủ điều khoản sử dụng, robots.txt, bản quyền, paywall và giới hạn truy cập của từng nguồn.

## 6. Các khối chức năng dự kiến

| Khối | Trách nhiệm |
|---|---|
| Research Planner | Phân rã câu hỏi và lập kế hoạch nghiên cứu |
| Search Connectors | Tìm kiếm trên công cụ tìm kiếm, API, RSS và nguồn chuyên biệt |
| Crawlers / Readers | Truy cập và trích xuất nội dung từ các nguồn được phép |
| Source Registry | Quản lý danh mục nguồn, metadata và chính sách truy cập |
| Processing Pipeline | Chuẩn hóa, khử trùng lặp và phân đoạn nội dung |
| Evidence Store | Lưu tài liệu, đoạn bằng chứng, nguồn gốc và thời gian |
| Retrieval | Tìm kiếm toàn văn và ngữ nghĩa trên dữ liệu đã thu thập |
| Analysts | Phân tích độc lập các khía cạnh của chủ đề |
| Critic / Verifier | Tìm phản chứng, kiểm tra claim và phát hiện khoảng trống |
| Report Synthesizer | Tổng hợp kết quả thành báo cáo có dẫn chứng |

Đây là phân chia trách nhiệm ở mức thiết kế, chưa phải quyết định công nghệ hay cam kết phải triển khai từng Agent thành một dịch vụ riêng.

## 7. Truy cập website và khả năng tương thích

Thiết kế riêng khối **Website Access & Compatibility** để phân loại nguồn, phát hiện yêu cầu JavaScript, xác thực, paywall, CAPTCHA, rate limit và chọn phương thức truy cập được phép. Khối này phải ghi nhận nguồn không truy cập được thay vì âm thầm bỏ qua hoặc tìm cách né cơ chế kiểm soát.

Xem [tài liệu Website Access & Anti-Bot Compatibility](website-access-compatibility.md) để biết danh sách framework, browser automation, các dự án anti-detection/challenge-handling cần khảo sát trong lab, dịch vụ CAPTCHA, proxy/session, kiến trúc, metadata và kế hoạch thử nghiệm.

## 8. Lộ trình dự kiến

### Giai đoạn 1 — Nghiên cứu theo yêu cầu
- Người dùng nhập câu hỏi.
- Hệ thống tìm kiếm và đọc một tập nguồn phù hợp.
- Lưu nguồn, bằng chứng và metadata.
- Tạo báo cáo có dẫn nguồn, nêu rõ giới hạn.

### Giai đoạn 2 — Mở rộng độ bao phủ và chất lượng
- Bổ sung nhiều loại nguồn và connector.
- Theo dõi nguồn mới, hỗ trợ nghiên cứu định kỳ.
- Phát hiện trùng lặp, nguồn gốc chung và mâu thuẫn.
- Kiểm tra mức độ bao phủ các câu hỏi con trước khi kết thúc nghiên cứu.

### Giai đoạn 3 — Phân tích đa tác nhân
- Các Agent phân tích độc lập trên cùng kho bằng chứng.
- Agent phản biện tìm bằng chứng ngược và giả định yếu.
- Agent kiểm chứng đánh giá từng nhận định.
- Bộ tổng hợp đưa ra kết luận theo mức độ hỗ trợ của bằng chứng, không theo biểu quyết hay đồng thuận máy móc.

## 9. Những điều chưa quyết định

Chưa chốt framework điều phối Agent, mô hình AI, nhà cung cấp tìm kiếm, crawler, cơ sở dữ liệu, vector database, giao diện và hạ tầng triển khai. Các lựa chọn này cần được đánh giá bằng thử nghiệm thực tế, chi phí, giấy phép, độ ổn định và khả năng bảo trì.

## 10. Ngoài phạm vi cam kết

Hệ thống không thể bảo đảm thu thập toàn bộ Internet hoặc luôn đưa ra kết luận chính xác tuyệt đối. Độ bao phủ phụ thuộc khả năng lập chỉ mục của công cụ tìm kiếm, quyền truy cập, paywall, giới hạn kỹ thuật, ngôn ngữ và chính sách của từng website. Báo cáo phải thể hiện rõ những gì đã tìm được và những gì chưa thể xác minh.

Xem [bối cảnh DevForge](../../AI_CONTEXT.md).
