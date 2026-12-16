# Hệ thống nghiên cứu và phân tích thông tin (IRAS)

Phân hệ DevForge nghiên cứu và xây dựng một trợ lý AI giúp người dùng nắm bắt nhanh các vấn đề phức tạp bằng cách tự động tìm kiếm, thu thập, đọc, đối chiếu và tổng hợp thông tin từ nhiều nguồn trên Internet.

**Trạng thái:** Giai đoạn định hướng và thiết kế; chưa có chức năng triển khai nào được xác minh.

## 1. Mục tiêu

Thay vì tự tìm và đọc từng bài báo, báo cáo hay tài liệu, người dùng đưa ra một câu hỏi hoặc chủ đề. Hệ thống thực hiện quy trình nghiên cứu nhiều nguồn và tạo báo cáo có dẫn chứng để người dùng đọc, kiểm tra và tự đưa ra nhận định.

Đây là công cụ hỗ trợ nghiên cứu và tăng tốc độ tiếp nhận thông tin, không phải hệ thống tự quyết định thay người dùng.

### 1.1. Mục tiêu tối thượng

Xây dựng một hệ thống nghiên cứu, phân tích và tổng hợp thông tin đa nguồn có sự hỗ trợ của AI, kết hợp:

- **Nghiệp vụ OSINT:** định hướng yêu cầu, lập kế hoạch thu thập, khai thác nguồn, xử lý, đánh giá, kiểm chứng, phân tích và sản xuất báo cáo.
- **Framework và thuật toán:** tổ chức thu thập và xử lý dữ liệu; tìm kiếm toàn văn/ngữ nghĩa; chuẩn hóa và khử trùng lặp; trích xuất thực thể, sự kiện và quan hệ; phân tích mạng lưới, dòng thời gian; đối chiếu dữ kiện và phát hiện mâu thuẫn.
- **AI Agents:** phân chia nhiệm vụ nghiên cứu, khảo sát các nhóm nguồn và khía cạnh khác nhau, phân tích độc lập, tìm phản chứng, kiểm tra nhận định và tổng hợp kết quả.

Mục tiêu không dừng ở việc tìm kiếm hoặc tóm tắt tài liệu. Hệ thống phải hỗ trợ người dùng hình thành góc nhìn tổng thể, đa chiều và có căn cứ về vấn đề được yêu cầu.

### 1.2. Các chiều phân tích cần hỗ trợ

Tùy câu hỏi nghiên cứu, hệ thống cần xem xét:

1. **Thực trạng:** điều gì đang diễn ra và dữ kiện nào đã được xác minh.
2. **Bối cảnh:** lịch sử, kinh tế, chính trị, xã hội, khoa học hoặc công nghệ liên quan.
3. **Các bên liên quan:** chủ thể, vai trò, lợi ích, mục tiêu và quan hệ.
4. **Luồng thông tin:** nguồn gốc, mức độ độc lập, điểm đồng thuận và mâu thuẫn giữa các nguồn.
5. **Nguyên nhân và tác động:** các yếu tố giải thích vấn đề, hệ quả trực tiếp và gián tiếp.
6. **Góc nhìn cạnh tranh:** các cách giải thích khác nhau, bằng chứng ủng hộ và phản bác.
7. **Khoảng trống tri thức:** dữ liệu còn thiếu, điểm chưa thể xác minh và giới hạn của phân tích.
8. **Diễn biến có thể xảy ra:** các kịch bản và điều kiện dẫn tới chúng, khi câu hỏi nghiên cứu cần đánh giá triển vọng.

Không phải nghiên cứu nào cũng cần mọi chiều phân tích trên. Research Planner xác định phạm vi phù hợp với từng yêu cầu, tránh mở rộng lan man.

### 1.3. Nguyên tắc phối hợp

- Nghiệp vụ OSINT xác định **cần làm gì và theo trình tự nào**.
- Framework và thuật toán cung cấp **cách tổ chức, xử lý và phân tích dữ liệu**.
- Agent thực hiện **các nhiệm vụ nghiên cứu và phân tích được giao**.
- Kho nguồn và bằng chứng bảo đảm **khả năng truy nguyên, kiểm chứng**.
- Bộ phản biện/kiểm chứng đánh giá **lập luận, bằng chứng ngược và bất định**.
- Người dùng giữ quyền đánh giá và quyết định cuối cùng.

Các Agent không được ép phải đồng thuận. Hệ thống phải giữ lại những bất đồng có căn cứ; không biến suy luận thành sự kiện, không tạo ra kết luận vượt quá bằng chứng và không dùng số lượng Agent để thay thế chất lượng kiểm chứng.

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

## 11. Nghiệp vụ OSINT và phân tích thông tin

Hệ thống nghiên cứu và phân tích thông tin (IRAS) có thể tham khảo phương pháp OSINT (Open Source Intelligence – tình báo nguồn mở) và các tiêu chuẩn phân tích tình báo. OSINT ở đây được hiểu là quy trình thu thập, xử lý, đánh giá và phân tích thông tin từ các nguồn có thể tiếp cận hợp pháp; không đồng nghĩa với việc chỉ tìm kiếm trên Internet hoặc thu thập dữ liệu không giới hạn.

### 11.1. Chu trình nghiệp vụ tham khảo

Tham khảo Intelligence Cycle và điều chỉnh cho mục tiêu nghiên cứu đa lĩnh vực của dự án:

1. **Định hướng yêu cầu:** xác định câu hỏi, mục tiêu sử dụng, phạm vi địa lý, thời gian, chủ đề và sản phẩm cần bàn giao.
2. **Lập kế hoạch thu thập:** phân rã câu hỏi thành câu hỏi nghiên cứu; xác định loại nguồn, từ khóa, ngôn ngữ và tiêu chí bao phủ.
3. **Thu thập:** tìm kiếm và tiếp nhận tài liệu từ nguồn phù hợp, trong phạm vi quyền truy cập được phép; ghi lại metadata và thời điểm thu thập.
4. **Xử lý và khai thác:** làm sạch, chuẩn hóa, dịch khi cần, khử trùng lặp, trích xuất thực thể, sự kiện, số liệu và đoạn bằng chứng.
5. **Đánh giá nguồn và thông tin:** đánh giá nguồn gốc, tính trực tiếp, độ mới, tính độc lập, khả năng kiểm chứng và các dấu hiệu thiên kiến; phân biệt độ tin cậy của nguồn với độ tin cậy của từng thông tin.
6. **Phân tích:** đối chiếu các nguồn, xây dựng dòng thời gian, xác định bên liên quan, giả định, nguyên nhân khả dĩ, tác động và cách giải thích cạnh tranh.
7. **Phản biện và kiểm chứng:** tìm bằng chứng ngược, kiểm tra lập luận, phát hiện khoảng trống và đánh giá xem kết luận có vượt quá bằng chứng hay không.
8. **Sản xuất và phổ biến báo cáo:** tạo sản phẩm phù hợp với người đọc, giữ liên kết truy nguyên từ nhận định về bằng chứng và nguồn gốc.
9. **Đánh giá sau nghiên cứu:** ghi nhận phản hồi, câu hỏi chưa được giải quyết và nhu cầu thu thập bổ sung; cập nhật nghiên cứu khi có thông tin mới.

Đây là chu trình tham khảo có tính lặp, không phải một quy trình tuyến tính bắt buộc. Khi phát hiện thiếu bằng chứng hoặc mâu thuẫn quan trọng, hệ thống có thể quay lại bước lập kế hoạch và thu thập.

### 11.2. Quy tắc phân loại nội dung

Trong dữ liệu trung gian và báo cáo, cần phân biệt tối thiểu:

- **Sự kiện/dữ kiện:** thông tin có thể kiểm tra bằng bằng chứng cụ thể.
- **Nhận định của nguồn:** đánh giá hoặc cách diễn giải do tác giả, tổ chức hay nhân vật được dẫn lời đưa ra.
- **Suy luận phân tích:** kết luận do hệ thống hoặc người phân tích rút ra từ một hay nhiều bằng chứng.
- **Giả thuyết/kịch bản:** cách giải thích hoặc khả năng cần tiếp tục kiểm tra, chưa được xác nhận.

Không chuyển nhận định của một nguồn thành sự kiện đã xác minh chỉ bằng cách diễn đạt lại. Mỗi nội dung quan trọng cần lưu trạng thái xác minh, bằng chứng hỗ trợ, bằng chứng phản bác và mức độ bất định.

### 11.3. Đánh giá độ tin cậy và bất định

Không dùng một điểm số duy nhất để đại diện cho mọi khía cạnh. Nên tách riêng:

- **Đánh giá nguồn:** nguồn có thẩm quyền, trực tiếp, minh bạch và có lịch sử đáng tin cậy đến đâu.
- **Đánh giá thông tin/bằng chứng:** thông tin cụ thể có được hỗ trợ trực tiếp, cập nhật, độc lập và kiểm chứng được không.
- **Mức độ tin cậy của phân tích (analytical confidence):** mức độ vững chắc của nhận định dựa trên chất lượng, số lượng, tính độc lập của bằng chứng và độ vững của lập luận.
- **Khả năng xảy ra (probability):** đánh giá về khả năng một sự kiện hoặc kịch bản xảy ra, khi có đủ cơ sở để đưa ra đánh giá đó.

Không đồng nhất khả năng xảy ra với mức độ tin cậy của phân tích. Khi chưa đủ cơ sở, phải ghi rõ chưa thể đánh giá thay vì tạo ra con số hoặc nhãn tin cậy giả chính xác.

### 11.4. Xử lý thông tin mâu thuẫn và quan điểm khác biệt

- Ghi nhận các phiên bản thông tin khác nhau cùng nguồn và thời điểm của chúng.
- Tìm nguồn gốc ban đầu; phân biệt xác nhận độc lập với bài đăng lại hoặc trích dẫn dây chuyền.
- Trình bày căn cứ của từng luồng quan điểm, không giải quyết mâu thuẫn bằng cách đếm số lượng bài viết.
- Lưu các giả định, giới hạn và phản chứng có ảnh hưởng đến kết luận.
- Cho phép báo cáo giữ lại ý kiến bất đồng hoặc kết luận thay thế khi bằng chứng chưa đủ để loại trừ chúng.
- Không ép các Agent đạt đồng thuận; kết quả phản biện phải được đánh giá theo bằng chứng và lập luận.

### 11.5. Hai cấp độ sản phẩm báo cáo

**Báo cáo nhanh:**
- Bản tin định kỳ hoặc tóm tắt điều hành, mục tiêu tham khảo khoảng hai trang và thời gian đọc khoảng ba phút.
- Đưa phát hiện quan trọng, diễn biến mới và vấn đề cần chú ý lên trước.
- Dùng ngôn ngữ ngắn gọn, bỏ từ ngữ cường điệu và thể hiện đúng mức độ chắc chắn.
- Với bài báo hoặc tài liệu đơn lẻ, có thể tạo bản tóm tắt ngắn khoảng năm dòng, phân biệt sự kiện, nhận định và suy đoán của tác giả.

**Báo cáo nghiên cứu đầy đủ:**
- Trình bày câu hỏi, phạm vi, phương pháp, nguồn đã sử dụng và giới hạn thu thập.
- Bao gồm bằng chứng, phân tích, các luồng quan điểm, mâu thuẫn, phản chứng, bất định và tài liệu tham khảo.
- Cho phép truy ngược từng nhận định quan trọng về đoạn bằng chứng và tài liệu gốc.

Báo cáo nhanh phải liên kết tới báo cáo đầy đủ và bằng chứng tương ứng. Độ dài hai trang hoặc năm dòng là mục tiêu biên tập, không phải giới hạn làm mất thông tin quan trọng.

### 11.6. Tài liệu và tiêu chuẩn nghiệp vụ tham khảo

Các tài liệu dưới đây là nguồn nghiên cứu phương pháp; cần đọc và đánh giá phạm vi áp dụng trước khi chuyển thành yêu cầu triển khai:

- [US Intelligence Community – The Intelligence Cycle](https://www.dni.gov/index.php/how-we-work/intelligence-cycle): mô hình chu trình tình báo.
- [UK Government – Professional Development Framework for All-Source Intelligence Assessment](https://www.gov.uk/government/publications/the-professional-development-framework-for-all-source-intelligence-assessment): năng lực và hoạt động đánh giá thông tin đa nguồn.
- [UK Government – Explaining Uncertainty in UK Intelligence Assessment](https://www.gov.uk/government/publications/explaining-uncertainty-in-uk-intelligence-assessment): cách thể hiện bất định trong đánh giá.
- [ODNI – Analytic Standards (ICD 203)](https://www.dni.gov/index.php/how-we-work/objectivity): tiêu chuẩn phân tích, khách quan và lập luận.
- [Bellingcat Online Investigation Toolkit](https://bellingcat.gitbook.io/toolkit): danh mục công cụ và phương pháp điều tra nguồn mở.
- [OSINT Framework](https://osintframework.com/): danh mục công cụ OSINT được phân loại theo mục đích.

## 12. Công cụ và dự án mã nguồn mở cần khảo sát

Các dự án sau là ứng viên để nghiên cứu, không phải danh sách công nghệ đã được chốt hoặc yêu cầu phải tích hợp. Cần kiểm tra tình trạng bảo trì, giấy phép, phụ thuộc, bảo mật và khả năng đáp ứng đúng nghiệp vụ trước khi sử dụng.

| Dự án | Nhóm / công dụng | Khả năng tham khảo cho Hệ thống nghiên cứu và phân tích thông tin (IRAS) |
|---|---|---|
| [Bellingcat Toolkit](https://bellingcat.gitbook.io/toolkit) | Bộ công cụ và hướng dẫn OSINT | Tham khảo phương pháp xác minh, kiểm chứng ảnh/video, bản đồ và nguồn trực tuyến; không phải một framework điều phối duy nhất. |
| [OSINT Framework](https://osintframework.com/) | Danh mục công cụ OSINT | Khám phá công cụ theo loại nguồn và mục đích nghiên cứu; không phải phần mềm backend. |
| [Browsertrix](https://github.com/webrecorder/browsertrix) | Browser-based crawling và web archiving | Khảo sát khả năng truy cập website bằng trình duyệt và lưu bản ghi web để bảo toàn nguồn. |
| [OCCRP Aleph](https://github.com/alephdata/aleph) | Nền tảng tìm kiếm và phân tích tài liệu/dữ liệu điều tra | Tham khảo quản lý tập tài liệu, tìm kiếm và liên kết thực thể. Phải kiểm tra trạng thái bảo trì và phiên bản phù hợp trước khi lựa chọn. |
| [OpenAleph](https://openaleph.org/) | Dự án nền tảng dữ liệu điều tra mã nguồn mở | Khảo sát như một hướng tiếp nối/hệ sinh thái liên quan đến Aleph; xác minh khả năng tương thích và giấy phép độc lập. |
| [FollowTheMoney](https://github.com/alephdata/followthemoney) | Mô hình dữ liệu thực thể và quan hệ | Tham khảo cách biểu diễn người, tổ chức, doanh nghiệp, tài sản và quan hệ giữa chúng. |
| [Auto Archiver](https://github.com/bellingcat/auto-archiver) | Lưu trữ tài liệu và nội dung web | Khảo sát khả năng lưu bản sao phục vụ kiểm chứng và truy nguyên nguồn; cần kiểm tra phạm vi website được hỗ trợ. |
| [SpiderFoot](https://github.com/smicallef/spiderfoot) | Tự động hóa thu thập OSINT, thiên về hạ tầng Internet | Tham khảo kiến trúc module và tương quan dữ liệu kỹ thuật; không phải công cụ lõi cho nghiên cứu báo chí/chính sách. |
| [Recon-ng](https://github.com/lanmaster53/recon-ng) | Framework trinh sát nguồn mở dạng module | Tham khảo cách tổ chức module và workflow thu thập; trọng tâm thiên về trinh sát web/an ninh mạng. |

### 12.1. Nguyên tắc lựa chọn công cụ

- Ưu tiên công cụ giải quyết được một yêu cầu nghiệp vụ đã xác định; không tích hợp chỉ vì dự án có nhiều sao GitHub.
- Phân biệt công cụ danh mục/tham khảo, thư viện, crawler, nền tảng lưu trữ, nền tảng phân tích và framework điều phối.
- Kiểm tra giấy phép, trạng thái bảo trì, phiên bản, bảo mật, yêu cầu hạ tầng và chi phí vận hành.
- Thử nghiệm trên một tập nguồn đại diện của Việt Nam trước; sau đó mới mở rộng nguồn quốc tế.
- Không mặc định công cụ OSINT thiên về an ninh mạng phù hợp với nghiên cứu báo chí, kinh tế, chính sách và xã hội.
- Chỉ thu thập dữ liệu trong phạm vi được phép; không dùng công cụ để vượt paywall, CAPTCHA, xác thực hoặc các cơ chế kiểm soát truy cập.

