# MultiAIChat

**English** · Tiếng Việt (chuyển trong Cài đặt)

Chỉ cần hỏi một lần. Để các dịch vụ AI bạn bật trả lời, rà soát, phản biện và hoàn thiện câu trả lời của nhau. Danh mục gồm Meta AI, ChatGPT, Claude, Gemini, Grok, DeepSeek, Qwen, Microsoft Copilot, Kimi, Perplexity, Google AI Studio, NotebookLM và SciSpace. Meta AI được bật mặc định; Claude là dịch vụ dự phòng mặc định. MultiAIChat-LongLou là trung tâm điều phối quy trình Tauri 2, không phải một dãy cửa sổ trò chuyện rời rạc.

> **Dự án Software Factory:** Mã nguồn này được quản lý tại `projects/software-factory/multi-ai-chat-desktop-v2/`. Xem [trạng thái dự án](PROJECT_STATE.md) và [ngữ cảnh dành cho tác nhân](AI_CONTEXT.md).

[**Truy cập trang web chính thức →**](https://ted-h-com.github.io/multi-ai-chat-desktop/) · [Các bản phát hành trên GitHub](https://github.com/IamLongLou/Dev_Forge-/releases) · MIT · không cần API key · không phân tích dữ liệu

> Ứng dụng tự động hóa các trang web nhà cung cấp mà bạn đã sử dụng. Thay đổi giao diện của nhà cung cấp có thể tạm thời làm hỏng bộ điều hợp; việc sử dụng tự động cũng có thể chịu sự điều chỉnh theo điều khoản của từng nhà cung cấp. Chỉ sử dụng tài khoản và nội dung mà bạn được phép dùng. Ứng dụng không bao giờ vượt qua bước đăng nhập, gói đăng ký, xác minh độ tuổi, giới hạn tần suất hay kiểm tra bảo mật.

> Tám tích hợp nhà cung cấp mới hơn đã có bộ chọn ban đầu nhưng vẫn cần kiểm tra nhanh đăng nhập/gửi/nhận phản hồi trực tiếp. NotebookLM cần sổ tay hiện có chứa nguồn; khung soạn thảo Agent/Chat đã xác thực của SciSpace cũng cần được kiểm tra trực tiếp.

> **Trạng thái dự án:** sáu cấu hình sẵn, năm chế độ quy trình nền tảng và công cụ chụp trạng thái/phát lại vẫn đang đóng băng tính năng. Giao diện có giao diện Sáng và Tối cùng biểu trưng nhà cung cấp được đóng gói sẵn. Bản cập nhật máy tính này gồm sửa lỗi tương thích ChatGPT và Claude, cải thiện độ an toàn khi chuyển phản hồi và bảo trì bảo mật.

## Cài đặt

Tải bộ cài mới nhất đã phát hành từ [**trang phát hành MultiAIChat Desktop**](https://github.com/IamLongLou/Dev_Forge-/releases). Không thể tải công khai bản phát hành nháp cho đến khi người duy trì rà soát và phát hành.

| Nền tảng | Tệp tải xuống | Lưu ý khi khởi chạy lần đầu |
|---|---|---|
| **Windows 10/11 x64** | `x64-setup.exe` | Gói chưa được ký nên SmartScreen có thể cảnh báo. WebView2 thường đã có sẵn; bộ cài có thể tải thành phần này nếu thiếu. |
| **macOS Apple Silicon** | `aarch64.dmg` | Được ký ad-hoc, chưa được Apple công chứng. Không phát hành bản Intel. Làm theo các bước bên dưới khi khởi chạy lần đầu. |
| **Linux x86_64** | `.AppImage` | Chạy `chmod +x Multi-AI*.AppImage`. Khuyến nghị Ubuntu 22.04 / Debian 12 trở lên. |

Mở khung của từng nhà cung cấp ít nhất một lần và đăng nhập trên trang web chính thức của họ. Thông tin xác thực và cookie được lưu trong hồ sơ WebView cục bộ, tách biệt của nhà cung cấp đó; MultiAIChat-LongLou không bao giờ yêu cầu mật khẩu của bạn.

Khi cần, hãy hoàn tất đăng nhập khách, email/điện thoại hoặc Facebook/Instagram **ngay trong khung Meta**. Đăng nhập bằng trình duyệt khác không thể chuyển về hồ sơ biệt lập của ứng dụng.

### Khởi chạy macOS lần đầu

1. Xóa mọi bản `v1.0.0` cũ. Mở DMG hiện tại và kéo ứng dụng vào **Applications**.
2. Thử mở ứng dụng một lần.
3. Trong khoảng một giờ tiếp theo, mở **System Settings → Privacy & Security**, cuộn đến **Security**, chọn **Open Anyway** rồi xác nhận.

Chữ ký ad-hoc bảo vệ tính toàn vẹn của gói và tránh thông báo sai “ứng dụng bị hỏng” từng xuất hiện ở `v1.0.0`; chỉ chữ ký Developer ID cùng việc công chứng mới loại bỏ được ngoại lệ này. Máy Mac được quản lý có thể không cho phép thao tác đó.

Các ứng dụng đã cài trên Windows, macOS và Linux sẽ kiểm tra bản cập nhật đã ký khi khởi động. Khi có bản cập nhật, chọn **Update now** hoặc **Later**; trình cập nhật tải và cài gói đã ký rồi khởi động lại ứng dụng. Bản dựng mới chỉ khả dụng sau khi GitHub Release được phát hành; quy trình phát hành sau đó cập nhật tệp kê khai riêng cho ứng dụng này, tách biệt với các dự án khác trong kho mã đa dự án. Bản dựng đầu tiên có hỗ trợ cập nhật phải được cài thủ công; các bản Windows portable, nếu được phân phối riêng, vẫn chỉ cập nhật thủ công.

## Có gì mới trong v1.9.9-beta.2

- **Cập nhật trong ứng dụng cho các bản đã cài.** Bản cài Windows NSIS, macOS Apple Silicon và Linux có thể kiểm tra GitHub Releases, hiển thị lời nhắc cập nhật và cài gói cập nhật đã ký sau khi người dùng chọn **Update now**. Chọn **Later** để hoãn đến lần kiểm tra tiếp theo.
- **Ký gói cập nhật.** Tauri xác minh gói cập nhật bằng khóa công khai chuyên dụng. Việc này không thay thế chữ ký Windows Authenticode hoặc công chứng Apple Developer ID; cảnh báo bảo mật khi khởi chạy lần đầu vẫn có thể xuất hiện.

## Có gì mới trong v1.9.8

- **Giữ lại câu trả lời ChatGPT.** Phản hồi hợp lệ đã thu thập không còn bị báo nhầm là lỗi xác nhận gửi khi thiếu nút của tin nhắn người dùng tương ứng. Phản hồi cũ và nội dung lặp lại từ câu lệnh vẫn bị loại trừ.
- **Đọc nội dung phản hồi Claude.** Bộ điều hợp Claude v5 nhận diện bố cục phản hồi trợ lý CDS và vẫn giữ các bộ chọn cũ. Khả năng tương thích khi đã đăng nhập vẫn cần được kiểm tra trực tiếp.
- **Bảo vệ lượt tiếp theo.** Xác nhận đến trễ và lệnh gọi lại từ lượt cũ hoặc trang đã tải lại không còn làm tiêu thụ hay dừng phản hồi tiếp theo.
- **Duy trì quyền riêng tư và các phần phụ thuộc.** Các trường API key trong dữ liệu chẩn đoán được che đi, các phần phụ thuộc có lỗ hổng được cập nhật và kiểm tra cập nhật dùng kho mã hiện tại.

Cài bản cập nhật máy tính để nhận các bản sửa trong bộ máy và cầu nối; chỉ làm mới bộ điều hợp là chưa đủ. Việc kiểm tra lại khởi chạy/đăng nhập trên Windows và Apple Silicon vẫn đang chờ.

[Ghi chú phát hành v1.9.8](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.8)

## Có gì mới trong v1.9.6

- **Bố cục Chat/Work của ChatGPT.** Một số tài khoản ChatGPT hiện dùng bố cục trang mới không có các dấu mốc ứng dụng từng dựa vào để theo dõi hội thoại. Ứng dụng nay xác nhận đã gửi qua bong bóng tin nhắn của bạn, chỉ đọc câu trả lời cuối cùng và chờ hàng nút thao tác của câu trả lời trước khi hoàn tất. Các nút trên tin nhắn của bạn không bao giờ được xem là dấu hiệu câu trả lời đã xong.
- **Grok hiển thị Sign in khi chưa đăng nhập.** Trang grok.com ẩn danh hiển thị Sign in / Sign up dưới dạng liên kết và vẫn có nút gửi, nên trước đây khung thường báo Ready. Giờ đây khung hiển thị Sign in cả trên trang chủ lẫn trang yêu cầu đăng ký của Grok sau khi gửi.
- **Khung soạn thảo ChatGPT mới hơn.** Khung soạn thảo ProseMirror của ChatGPT được nhận diện khi nhập nội dung và xác định trạng thái Ready.
- **Trang bị thay thế sẽ làm bước hiện tại thất bại.** Bước đang chờ nhà cung cấp sẽ báo lỗi nếu trang của nhà cung cấp bị thay giữa lượt, thay vì âm thầm chờ hết thời gian. Việc phát hiện dựa trên `bootId` mới. Câu lệnh không được gửi lại trang thay thế vì thao tác đó có thể gửi trùng nếu lần gửi ban đầu đã thành công.
- **Đo lường thao tác điền khung soạn thảo.** Các trường thông tin `STATUS_REPORT` gồm `fill`, `fillChars` và `fillMs` chỉ chứa số lượng ký tự. Nội dung câu lệnh không bao giờ được đưa vào tải dữ liệu hoặc nhật ký sự kiện.
- **Chuyển phản hồi ChatGPT về ứng dụng.** Khi ChatGPT thay tin nhắn của bạn bằng một lượt hội thoại thu gọn, điểm neo mà quá trình thu thập dựa vào sẽ biến mất khỏi trang. Việc thu thập nay giữ điểm neo đã nhận, bỏ qua điểm neo đã tách khỏi trang và có thể đọc phản hồi không có điểm neo sau khi đã phát hiện quá trình tạo nội dung. Phản hồi đã hoàn tất trên màn hình không còn phải chờ hết thời gian của bước.
- **Đã xác nhận gửi và nhận qua Meta.** Một lượt chạy Windows trên v1.9.3 đã hoàn tất hai lượt phát biểu bàn tròn qua Meta AI. Việc dừng, đặt lại phiên mới và duy trì hồ sơ vẫn chưa được xác minh.
- **Nhận diện trạng thái đăng nhập Meta.** Khung soạn thảo hiển thị và có thể chỉnh sửa được tính là đã đăng nhập, kể cả khi trang vẫn còn nút đăng nhập hoặc chỗ giữ chỗ không hoạt động.
- **Đăng nhập Meta diễn ra ngay trong khung.** Có thể hoàn tất đăng nhập Facebook và Instagram ngay trong ứng dụng. Đăng nhập bằng trình duyệt khác không thể chuyển về hồ sơ Meta biệt lập.
- **Bộ hẹn giờ tiếp tục của Grok Heavy.** Nếu Grok khôi phục nút dừng và tiếp tục tạo nội dung mà không đổi câu trả lời trung gian, bộ hẹn giờ chờ cũ sẽ bị hủy và ứng dụng lại chờ quá trình tạo nội dung kết thúc.
- **Chọn dịch vụ AI.** Bật ít nhất hai dịch vụ trong danh mục mười hai nhà cung cấp. Meta AI được bật mặc định; Claude là dịch vụ dự phòng mặc định. Chọn các kết nối hoạt động cho mỗi quy trình: Debate, Consult và Coding bổ sung các lựa chọn khác làm bên đóng góp; Roundtable và Brainstorm cho mỗi AI được chọn một lượt trong từng vòng.
- **Biểu trưng và chẩn đoán.** Meta AI có biểu trưng riêng. Nhật ký sự kiện và gói gỡ lỗi ghi nhãn Meta AI mà không lưu câu lệnh hoặc câu trả lời.

Xem [ghi chú phát hành v1.9.6](https://github.com/TED-H-com/multi-ai-chat-desktop/releases/tag/v1.9.6).

## Ứng dụng máy tính hay tiện ích trình duyệt?

| | **Ứng dụng máy tính (dự án này)** | [**Tiện ích trình duyệt**](https://ted-h-com.github.io/multi-ai-chat/) |
|---|---|---|
| Phù hợp nhất với | Quy trình có hướng dẫn đầy đủ, xem trực tiếp nhà cung cấp tập trung, phiên cục bộ, chụp trạng thái/phát lại và tệp văn bản cục bộ | Sử dụng gọn nhẹ trong Chrome với các thẻ nhà cung cấp hiện có |
| Môi trường chạy | Ứng dụng Tauri với một hồ sơ cục bộ biệt lập cho mỗi nhà cung cấp | Thanh bên Chrome cùng các thẻ trình duyệt thông thường |
| Cài đặt | Bản phát hành cho Windows, macOS Apple Silicon hoặc Linux | [Chrome Web Store](https://chromewebstore.google.com/detail/multi-ai-chat/nomhpmmhkmolkmpkjfeainjoifkipdah), tự động cập nhật các bản đã được phê duyệt |
| Nền tảng chung | Không cần API key, dùng trang nhà cung cấp đã đăng nhập thật và hỗ trợ cộng tác nhiều nhà cung cấp | Không cần API key, dùng trang nhà cung cấp đã đăng nhập thật và hỗ trợ cộng tác nhiều nhà cung cấp |

Chọn ứng dụng máy tính nếu bạn muốn có không gian làm việc riêng và đầy đủ công cụ quy trình cục bộ. Chọn tiện ích nếu bạn muốn làm việc hoàn toàn trong Chrome.

## Tính năng của bản ứng dụng máy tính

- **Một câu hỏi, phối hợp nhiều câu trả lời.** Gửi đến các nhà cung cấp đã chọn song song hoặc để quy trình có cấu trúc chuyển kết quả giữa các vai trò được giao.
- **Tự động hóa nền đáng tin cậy.** Các khung nhà cung cấp tiếp tục hoạt động khi không được chọn; thao tác gửi liên tiếp bị từ chối sẽ được thử lại một lần và lỗi không thể khắc phục được hiển thị rõ ràng.
- **Không gian làm việc ưu tiên hội thoại.** Bản ghi hội thoại có thể mở rộng toàn cửa sổ; các thẻ nhà cung cấp giúp dễ nhận biết trang đang hoạt động và vị trí đọc hiện tại.
- **Sáu cấu hình sẵn, năm chế độ ổn định.** Gồm Free, Debate, Consult, Coding, Roundtable và cấu hình Brainstorm bổ sung, vận hành trên bộ máy quy trình đã đóng băng.
- **Vai trò có thể cấu hình.** Cấu hình mặc định có bốn vai trò, lần lượt gán Meta AI, ChatGPT, Gemini và Grok. Các vai trò chạy tuần tự có thể dùng lại nhà cung cấp; vai trò chạy song song phải dùng các nhà cung cấp riêng biệt.
- **Chọn nhà cung cấp.** Dùng hộp chọn để bật hoặc tắt dịch vụ trong danh mục; luôn có một dịch vụ đã bật ở trạng thái chờ. Hồ sơ vẫn được lưu, còn đích gửi và vai trò sẽ được điều chỉnh để dùng các nhà cung cấp đang hoạt động.
- **Tiếp nối cục bộ.** Bắt đầu hội thoại mới hoặc mở lại tối đa 30 bản ghi được lưu cục bộ. Các lượt tiếp theo được khôi phục chỉ nhận ngữ cảnh giới hạn từ chính phiên đó.
- **Đầu ra dễ đọc, giữ nguyên ý nghĩa.** Markdown ngữ nghĩa an toàn hỗ trợ tiêu đề, danh sách lồng nhau, liên kết, trích dẫn, khối mã và bảng có thể cuộn, đồng thời giữ nguyên mã nguồn công thức toán. Phản hồi chỉ có hình ảnh từ ChatGPT cũng có thể hoàn tất.
- **Công việc có thể tái lập.** Vẫn có chụp trạng thái tự chọn với các mức quyền riêng tư cố định, phát lại, điểm kiểm tra, xuất Markdown, chẩn đoán nhà cung cấp và nhật ký trong bộ nhớ đã loại trùng tối đa 2.000 sự kiện.
- **Giao diện tiếng Anh và tiếng Việt.** Chuyển giữa English và Tiếng Việt trong Cài đặt. Ngôn ngữ phản hồi tự động ưu tiên yêu cầu rõ ràng, sau đó xét câu hỏi hiện tại và hội thoại; ngôn ngữ giao diện chỉ là lựa chọn dự phòng.
- **Khởi chạy mã nguồn sẵn sàng cho tác nhân.** Tác nhân cục bộ có thể dùng các lệnh vòng đời tường minh để kiểm tra điều kiện tiên quyết và khởi chạy ứng dụng từ mã nguồn mà không cần tạo bộ cài.

## Quy trình

| Cấu hình | Luồng xử lý | Phù hợp với |
|---|---|---|
| **Free** | Các nhà cung cấp được chọn trả lời song song | So sánh nhanh và câu lệnh có hình ảnh |
| **Debate** | Các AI được chọn đảm nhiệm Luận điểm → Phản đề → Phán xét → Tổng hợp; các AI khác đóng góp trước | Kiểm tra độ vững chắc của quyết định hoặc lập luận |
| **Consult** | Hai câu trả lời độc lập cùng các AI được chọn khác → Rà soát → Câu trả lời cuối | Nghiên cứu và xin ý kiến thứ hai |
| **Coding** | Các AI được chọn thực hiện tám bước cốt lõi; các AI khác góp ý cho việc lập kế hoạch | Lập kế hoạch và rà soát phần mềm có cấu trúc |
| **Roundtable** | 5 vòng × mọi AI được chọn | Từng bước thống nhất qua phản biện về câu hỏi khó |
| **Brainstorm** | 12 vòng × mọi AI được chọn qua năm giai đoạn | Lên ý tưởng với đầy đủ ngữ cảnh, danh mục cân bằng và thử nghiệm cụ thể |

Chọn các kết nối tham gia bằng thẻ nhà cung cấp bên dưới thẻ quy trình. Quy trình có cấu trúc kiểm tra trước mọi thành phần đã chọn; nếu dịch vụ nào không khả dụng, ứng dụng sẽ nêu rõ và cho phép bạn mở/đăng nhập, đổi lựa chọn hoặc chọn chế độ khác trước khi chạy. Consult yêu cầu ít nhất hai AI được chọn. Các quy trình có cấu trúc thông thường sẽ dừng khi gặp lỗi nhà cung cấp kéo dài. Brainstorm thay vào đó tạm dừng để bạn chọn Retry, Skip hoặc Cancel.

Brainstorm được thiết kế để chạy nhiều: mỗi AI được chọn thực hiện 12 lượt, vì vậy càng nhiều thành phần thì tổng số đóng góp và thời gian chạy càng tăng. Cấu hình mặc định gồm bốn AI tạo ra 48 đóng góp và mất khoảng **45 đến 90 phút**; hãy bảo đảm mọi phiên nhà cung cấp đã chọn đều được xác thực. Luồng khôi phục đã có kiểm thử tự động; v1.9.6 chưa bổ sung kiểm tra bàn giao chậm ChatGPT↔Grok bằng tài khoản thực.

Sau khi quy trình kết thúc, tiếp tục từ khung soạn thảo phía dưới để giữ nguyên hội thoại trong ứng dụng. Chọn **New conversation** để bắt đầu với ngữ cảnh phiên mới.

## Quyền riêng tư và bảo mật

- Không cần API key, tài khoản Multi-AI Chat; không có đo lường từ xa, phân tích dữ liệu hay máy chủ lưu hội thoại.
- Câu lệnh được gửi trực tiếp đến trang nhà cung cấp bạn chọn. Các dịch vụ nhà cung cấp vẫn nhận và xử lý nội dung theo chính sách của họ.
- Cookie và hồ sơ trình duyệt của từng nhà cung cấp được lưu trong dữ liệu cục bộ của ứng dụng, không bao giờ được sao chép vào ảnh chụp trạng thái hoặc dữ liệu chẩn đoán.
- WebView nhà cung cấp từ xa không đáng tin cậy và không được cấp **bất kỳ quyền Tauri nào**. Chỉ khung điều khiển cục bộ được đóng gói mới có thể gọi lệnh ứng dụng.
- Bản cập nhật bộ điều hợp tùy chọn chỉ chứa dữ liệu JSON, được xác thực theo lược đồ và không thể mở rộng phạm vi URL nhà cung cấp/đăng nhập/SSO đã đóng gói cùng ứng dụng.
- Ảnh chụp trạng thái là tùy chọn, lưu cục bộ với các mức quyền riêng tư đi kèm: `metadata-only`, `hashes`, `prompt-text` và `full-local`. Không tự động tải lên toàn bộ hội thoại hay có kênh chia sẻ. Trình cập nhật kiểm tra thông tin bản phát hành công khai và tải gói đã ký; không gửi hội thoại hoặc thông tin xác thực nhà cung cấp.
- Gói gỡ lỗi, bản xuất Markdown và thao tác chia sẻ/phát hành chỉ chạy sau khi người dùng chủ động yêu cầu. Chẩn đoán bộ điều hợp không chứa văn bản trang, giá trị đã nhập, cookie, dữ liệu lưu trữ, truy vấn hay phân mảnh URL.

Báo cáo lỗ hổng một cách riêng tư qua [SECURITY.md](./SECURITY.md); không bao giờ đăng cookie, token, dữ liệu tài khoản, hội thoại, HTML của nhà cung cấp hoặc tệp hồ sơ cục bộ trong issue công khai. Nếu tính năng tự động hóa nhà cung cấp bị lỗi, hãy xem trước dữ liệu chẩn đoán trong ứng dụng rồi dùng biểu mẫu issue **Adapter broken**.

## Giới hạn đã biết và trạng thái kiểm chứng

- Trang nhà cung cấp có thể thay đổi mà không báo trước. Thay đổi DOM hoặc luồng đăng nhập có thể tạm thời làm hỏng thao tác nhập, gửi hoặc phát hiện hoàn tất tự động cho đến khi phát hành bản cập nhật bộ điều hợp.
- Tài khoản, gói đăng ký, hạn mức, khả năng cung cấp theo khu vực, điều khoản và thử thách bảo mật của nhà cung cấp vẫn được áp dụng. Ứng dụng không tự động hóa hoặc vượt qua các giới hạn này. Claude yêu cầu tài khoản đã xác thực; Gemini có thể cần hướng dẫn mở trình duyệt hệ thống khi gặp trang chặn Google `/sorry`; thử thách của Grok phải được giải quyết thủ công trong khung của nó.
- **Windows x64** đã có bằng chứng khởi chạy gói đã xác minh, nhưng các gói chưa được ký và có thể kích hoạt cảnh báo SmartScreen.
- **macOS Apple Silicon** mới được xác minh một phần. DMG được ký ad-hoc nhưng chưa công chứng; báo cáo thử nghiệm trên thiết bị trước đây cho biết ứng dụng mở được và đăng nhập ChatGPT, Claude, Gemini, còn Grok vẫn ở Cloudflare. Khả năng khôi phục Grok hiện tại vẫn cần kiểm tra trực tiếp trên Apple Silicon. Không có gói Intel.
- **Linux x86_64** mới chỉ được xác minh đóng gói bằng CI; chưa có báo cáo gần đây của người duy trì về khởi chạy trên thiết bị thực.
- Các thay đổi v1.9.6 mới chỉ có kiểm thử tự động, chưa được kiểm tra trực tiếp lại. Không có tài khoản Chat/Work để thử và cũng chưa ghi nhận trực tiếp trang Grok đã đăng nhập; lần kiểm tra tiếp theo cần dùng tài khoản Chat/Work gửi tự động một câu lệnh và xác nhận khung Grok đã đăng nhập vẫn ở trạng thái Ready. Kể từ 2026-09-30, ứng dụng đã cài nhận bản cập nhật bộ điều hợp Grok và ChatGPT khi khởi động và mỗi sáu giờ; tuy nhiên, các thay đổi bộ máy Chat/Work của ChatGPT cần v1.9.6. Nếu bộ máy nhà cung cấp im lặng hoặc bị treo mà trang không bị thay thế, ứng dụng vẫn chờ hết giới hạn không hoạt động 10 phút và giới hạn tuyệt đối 60 phút. Meta tiếp tục dùng `inputStrategy: "default"`. Việc dừng Meta, đặt lại phiên mới và duy trì hồ sơ vẫn chưa được xác minh; Grok Heavy cũng chưa được thử. Hồ sơ hiện tại vẫn gồm bằng chứng khởi chạy gói Windows trước đó, báo cáo đăng nhập ChatGPT/Claude/Gemini trên Apple Silicon (Grok vẫn ở Cloudflare) và đóng gói Linux chỉ qua CI. Chưa có kiểm tra khởi chạy mới trên Windows, macOS hoặc Linux cho v1.9.6.
- Đăng nhập Meta AI bằng khách, email/điện thoại hoặc Facebook/Instagram phải hoàn tất trong khung Meta. Đăng nhập ở trình duyệt khác không thể chuyển về ứng dụng.
- Ảnh chụp trạng thái/phát lại/điểm kiểm tra được duy trì để tương thích theo dạng đã phát hành. Trình cập nhật dành cho bản Windows và macOS đã cài; bản Windows portable vẫn chỉ cập nhật thủ công. Ngoài chế độ chờ Meta AI thử nghiệm, phiên bản đã đóng băng tính năng này không có kế hoạch xây dựng chợ tiện ích, trình chỉnh sửa đồ thị, mở rộng thêm nhà cung cấp, lược đồ lưu trữ mới, tác nhân terminal nhúng, lộ trình đo lường từ xa hay chương trình Developer ID/công chứng.

Xem [ma trận tương thích](./docs/COMPATIBILITY.md) dựa trên bằng chứng. Kết quả CI và kiểm thử tự động không bao giờ được coi là bằng chứng đã thử tài khoản nhà cung cấp trực tiếp hoặc thiết bị máy tính thực.

## Khởi chạy từ mã nguồn bằng tác nhân cục bộ

Mở hoặc sao chép kho mã này không tự chạy chương trình. Chỉ khởi chạy từ mã nguồn sau một lệnh vòng đời tường minh; thao tác này sẽ thực thi bản mã nguồn đã được tin cậy, các tập lệnh vòng đời của phần phụ thuộc JavaScript và tập lệnh dựng/macro thủ tục Rust, vì vậy hãy rà soát kho mã trước.

Giao diện khởi chạy mã nguồn không phụ thuộc nền tảng và được mô tả trong [`docs/AGENT-READY-SOURCE-RELEASE.md`](./docs/AGENT-READY-SOURCE-RELEASE.md) cùng [`agent-release.json`](./agent-release.json). Tác nhân cục bộ có quyền truy cập shell có thể làm theo hướng dẫn:

Các lệnh vòng đời chỉ có thể cài đặt phần phụ thuộc dự án đã khóa phiên bản, tạo mã sinh tự động và khởi chạy `tauri dev` với cấu hình DEV biệt lập, tắt trình cập nhật. Chúng không bao giờ cài/gỡ bộ công cụ trên máy chủ hoặc gói toàn cục, thay đổi `PATH` hay cài đặt bảo mật, tạo bộ cài phát hành, đọc thông tin xác thực nhà cung cấp, tải biên nhận lên hoặc hoàn tác thay đổi trên máy chủ. Tác nhân từ xa/đám mây không thể hiển thị giao diện đồ họa trên máy tính của bạn. Cố ý không hỗ trợ luồng Docker.

Các điều kiện tiên quyết thông thường gồm **Node.js ^22.13.0 || >=24.0.0**, pnpm/Corepack, Rust stable và [các điều kiện tiên quyết của Tauri 2](https://v2.tauri.app/start/prerequisites/). Lần dựng Rust đầu tiên có thể mất vài phút. Hợp đồng theo phiên bản được ghi trong [`agent-release.json`](./agent-release.json) và [`docs/AGENT-READY-SOURCE-RELEASE.md`](./docs/AGENT-READY-SOURCE-RELEASE.md).

## Phát triển

Kiến trúc khung điều khiển được chia thành ba mô-đun chính. Xem [Tài liệu tham khảo API](./docs/API_REFERENCE.md) để biết thông số chi tiết, kiểu tham số và ví dụ sử dụng dành cho nhà phát triển. Các ví dụ trong tài liệu giả định mô-đun chạy trực tiếp bên dưới `src/`.

### 1. API máy chủ (`src/host`)
Mô-đun `host` cung cấp proxy an toàn, có kiểu dữ liệu, kết nối giao diện React với backend Tauri. Đây là mô-đun **duy nhất** được phép gọi `invoke` và `listen`.
- Điều khiển vòng đời WebView (tạo, hủy, hiện, ẩn, ghim).
- Gửi lệnh thô trực tiếp đến nhà cung cấp (ví dụ: `host.provider.send`, `host.provider.fill`, `host.provider.newSession`).
- Đọc cấu hình từ `settings.json` cục bộ thông qua Tauri.

### 2. Cầu nối tự động hóa (`src/bridge`)
Mô-đun `bridge` quản lý bus thông điệp nội bộ và giao tiếp bất đồng bộ với các WebView nhà cung cấp biệt lập.
- Tiếp nhận sự kiện `document.title` gốc (gợi ý STATUS_REPORT gọn nhẹ).
- Thực hiện cơ chế thăm dò (`startBridgePull`) để lấy tải dữ liệu có thẩm quyền qua các lệnh gọi lại (`RESPONSE_CHUNK` và `RESPONSE_DONE`).
- Phân phối an toàn các cập nhật trạng thái React nội bộ, loại bỏ mọi chính sách được nhúng để bảo vệ các câu lệnh ở bước tiếp theo.

### 3. Bộ máy quy trình (`src/workflow`)
Mô-đun `workflow` điều phối mọi tương tác nhiều nhà cung cấp thông qua `runWorkflow` và bộ thực thi dạng đồ thị bên dưới.
- Áp dụng nghiêm ngặt chuỗi phụ thuộc tuần tự hoặc song song (Free, Debate, Consult, Coding, Roundtable, Brainstorm).
- Chèn các điểm kiểm tra yêu cầu người dùng xác nhận (`FILL_DRAFT`) giữa những lượt tự động.
- Tạo và ghi bản ghi `ExecutionSnapshot` xuống đĩa cho dòng thời gian Replay và gói chẩn đoán.

```sh
corepack enable # chỉ khi pnpm chưa khả dụng
pnpm install --frozen-lockfile
pnpm verify
pnpm tauri:dev
```

Các lệnh kiểm tra vòng đời hữu ích:

```sh
node scripts/agent/doctor.mjs --json
node scripts/agent/launch.mjs --dry-run --json
node scripts/agent/launch.mjs --wait --timeout-ms 600000 --json
node scripts/agent/status.mjs --json --lines 80
node scripts/agent/stop.mjs --json
```

Chỉ dấu `[MAC_AGENT] READY control-pane` đã xác minh danh tính của lần chạy hiện tại mới cho biết ứng dụng mã nguồn đã sẵn sàng. Trạng thái khi chạy và biên nhận kiểm tra trước/sau được giữ trong `.agent-runtime/` bị bỏ qua và không tự động tải lên. `pnpm tauri build` tạo gói cho nền tảng hiện tại.

Trước khi thay đổi hành vi, hãy đọc [đặc tả](./docs/SPEC.md), [kiến trúc](./docs/ARCHITECTURE.md), [hướng dẫn phát hành](./docs/RELEASE.md), [điều khoản khởi chạy mã nguồn](./docs/AGENT-READY-SOURCE-RELEASE.md) và [hướng dẫn đóng góp](./CONTRIBUTING.md). Các thay đổi bộ điều hợp phải giữ nguyên lược đồ và ranh giới URL.

## Dự án và ghi nhận đóng góp

MultiAIChat-LongLou là phần mềm theo giấy phép MIT, do **Ted Huang / TED-H** ([TED@TED-H.com](mailto:TED@TED-H.com), [ted-h.com](https://ted-h.com)) tạo ra và được [AI-Sister.com](https://ai-sister.com) tài trợ.

Xin cảm ơn những người đóng góp:

- [Rumi-3653](https://github.com/Rumi-3653) đóng góp bản sửa bộ phát hiện trạng thái chưa đăng nhập ChatGPT v7 trong [#78](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/78).
- [George Ku (`@ufgeorge`)](https://github.com/ufgeorge) báo lỗi Brainstorm bị gián đoạn do giới hạn nhà cung cấp trong [#80](https://github.com/TED-H-com/multi-ai-chat-desktop/issues/80), dẫn đến luồng khôi phục ở v1.8.6.
- [Dave Tseng (`@DaveTseng2019`)](https://github.com/DaveTseng2019) đóng góp bản sửa độ tin cậy của lớp phủ ở `v1.3.1`; cung cấp bản tái hiện chi tiết và đề xuất trong [#10](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/10), [#11](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/11) và [#12](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/12); kiểm thử hồi quy bộ tuần tự hóa trong [#14](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/14); cải tiến thử thách Grok và mở rộng vùng lấy nét trong [#39](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/39) và [#40](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/40); cùng bản ghi hội thoại toàn chiều rộng với vùng lấy nét nhà cung cấp liên kết theo thao tác cuộn trong [#51](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/51).
- [CE Lin (`@ChingEnLin`)](https://github.com/ChingEnLin) cung cấp báo cáo trạng thái nhà cung cấp trong [#41](https://github.com/TED-H-com/multi-ai-chat-desktop/issues/41) và đóng góp bản sửa bộ điều hợp ChatGPT, Gemini và Grok trong [#42](https://github.com/TED-H-com/multi-ai-chat-desktop/pull/42).
- Người dùng Windows và macOS đã chia sẻ báo cáo có thể tái hiện và nhật ký gỡ lỗi đã làm sạch, giúp cải thiện bộ cài khởi chạy lần đầu, tính năng tự động hóa nhà cung cấp, khả năng tiếp nối phiên và việc xác minh phát hành.

Chúng tôi hoan nghênh issue và pull request trong phạm vi bảo trì đã đóng băng tính năng. Hãy dùng [GitHub Issues](https://github.com/TED-H-com/multi-ai-chat-desktop/issues) cho lỗi không liên quan đến bảo mật có thể tái hiện và câu hỏi bảo trì.