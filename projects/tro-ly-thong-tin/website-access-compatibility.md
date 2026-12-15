# Website Access & Anti-Bot Compatibility

Tài liệu nghiên cứu kỹ thuật về khả năng truy cập website cho phân hệ **Trợ lý thông tin**. Đây là tài liệu khảo sát giải pháp, chưa phải danh sách thư viện đã được cài đặt hoặc kiểm thử trong dự án.

> **Ranh giới sử dụng:** Chỉ thu thập dữ liệu khi có quyền và trong phạm vi điều khoản của nguồn. Không dùng các kỹ thuật trong tài liệu này để vượt đăng nhập, paywall, CAPTCHA, lệnh chặn hoặc giới hạn truy cập có chủ đích của bên thứ ba. Các công cụ anti-detection/challenge-handling chỉ được khảo sát trong môi trường thử nghiệm do mình sở hữu hoặc được ủy quyền.

## 1. Mục tiêu

Website Access & Compatibility chịu trách nhiệm đánh giá khả năng truy cập của từng nguồn, chọn phương thức đọc phù hợp, ghi nhận hạn chế và chuyển sang nguồn thay thế khi không thể truy cập hợp lệ.

Các mục tiêu cụ thể:

- Phân biệt trang HTML tĩnh, trang cần JavaScript và nội dung được tải qua API công khai.
- Phát hiện redirect, lỗi mạng, HTTP 401/403/429, yêu cầu đăng nhập, paywall và challenge.
- Tôn trọng robots.txt, điều khoản sử dụng, giấy phép, giới hạn tốc độ và chỉ dẫn của nhà xuất bản.
- Không tìm cách né hoặc tự động hóa việc vượt kiểm soát truy cập.
- Ghi nhận nguồn không truy cập được để báo cáo thể hiện rõ giới hạn độ bao phủ.

## 2. Phân loại tình huống truy cập

| Tình huống | Cách xử lý hợp lệ |
|---|---|
| HTML tĩnh | HTTP client / Scrapy |
| Nội dung render bằng JavaScript | Playwright hoặc browser automation trên trang được phép truy cập |
| RSS / Atom | RSS reader |
| Sitemap | Đọc sitemap được công bố |
| API chính thức / API công khai có điều khoản phù hợp | Dùng API và tuân thủ quota |
| Cookie consent | Áp dụng lựa chọn cookie phù hợp; không giả mạo sự đồng ý |
| Đăng nhập bắt buộc | Dùng tài khoản và quyền truy cập được cấp; không né xác thực |
| Paywall / nội dung thuê bao | Dùng thuê bao, API hoặc giấy phép; không gỡ paywall |
| CAPTCHA / anti-bot challenge | Dừng tự động, yêu cầu cấp phép/allowlist hoặc dùng nguồn thay thế |
| HTTP 429 / rate limit | Tôn trọng Retry-After, giảm tốc độ và backoff |
| HTTP 403 / chặn truy cập | Dừng truy cập nguồn đó, ghi nhận và xin phép; không đổi IP/fingerprint để né chặn |

## 3. Nhóm framework thu thập và browser automation

Đây là các thành phần nền tảng cho crawler thông thường, không phải công cụ bảo đảm vượt cơ chế bảo vệ.

| Dự án | Vai trò | GitHub |
|---|---|---|
| Scrapy | Framework crawler HTTP, scheduler, middleware, retry và throttling | https://github.com/scrapy/scrapy |
| Playwright | Tự động hóa trình duyệt, hỗ trợ trang JavaScript | https://github.com/microsoft/playwright |
| Crawl4AI | Crawl và trích xuất nội dung theo định dạng thuận tiện cho LLM | https://github.com/unclecode/crawl4ai |
| Crawlee | Framework crawler, quản lý request queue, session và browser | https://github.com/apify/crawlee |
| Firecrawl | Dịch vụ / mã nguồn mở hỗ trợ crawl và trích xuất nội dung web | https://github.com/firecrawl/firecrawl |

Không cần triển khai đồng thời mọi framework. Chọn một crawler HTTP chính và một browser automation phù hợp; đánh giá bằng bộ website thử nghiệm được phép.

## 4. Nhóm anti-detection và challenge-handling cần khảo sát trong lab

Các dự án sau có liên quan đến browser fingerprint, tự động hóa trình duyệt hoặc xử lý challenge. Chúng có thể được dùng để nghiên cứu cách hệ thống phòng vệ hoạt động trong môi trường kiểm thử được ủy quyền; không đưa vào luồng crawl báo chí để né chặn.

| Dự án | Mô tả ở mức tổng quan | GitHub |
|---|---|---|
| Camoufox | Trình duyệt Firefox tùy biến, nghiên cứu browser fingerprint | https://github.com/daijro/camoufox |
| Patchright | Bản tùy biến dựa trên Playwright | https://github.com/Kaliiiiiiiiii-Vinyzu/patchright |
| undetected-chromedriver | ChromeDriver tùy biến cho browser automation | https://github.com/ultrafunkamsterdam/undetected-chromedriver |
| Nodriver | Điều khiển trình duyệt Chromium qua CDP | https://github.com/ultrafunkamsterdam/nodriver |
| FlareSolverr | Proxy/browser service xử lý một số trang challenge; không phải giải pháp truy cập phổ quát | https://github.com/FlareSolverr/FlareSolverr |
| Scrapling | Framework scraping có các cơ chế fetch và session nâng cao; cần rà soát kỹ phạm vi sử dụng | https://github.com/D4Vinci/Scrapling |

**Lưu ý:** Tên gọi hoặc mô tả của dự án không chứng minh rằng công cụ hoạt động với mọi website. Khả năng tương thích thay đổi theo thời gian và theo nhà cung cấp anti-bot. Không sử dụng để vượt CAPTCHA, paywall, đăng nhập hoặc lệnh từ chối truy cập của nhà xuất bản.

## 5. CAPTCHA và dịch vụ giải CAPTCHA

Một số dịch vụ thương mại có API xử lý CAPTCHA, ví dụ:

- 2Captcha: https://2captcha.com/
- CapSolver: https://www.capsolver.com/
- NopeCHA: https://nopecha.com/

Đây không phải các thư viện mã nguồn mở tương đương nhau; một số cung cấp dịch vụ bên ngoài và tính phí. Không tích hợp chúng để tự động vượt CAPTCHA trên website báo chí bên thứ ba. Với nguồn của dự án, phương án mặc định là dừng, ghi nhận challenge và xin quyền truy cập hoặc chuyển sang nguồn thay thế. Chỉ nghiên cứu luồng CAPTCHA trong ứng dụng thử nghiệm do nhóm sở hữu hoặc được ủy quyền.

## 6. Proxy và quản lý phiên

Proxy, session và cookie có các ứng dụng hợp lệ như kiểm thử từ nhiều vùng mạng được cấp phép, quản lý phiên người dùng đã xác thực và phân phối tải trong hệ thống của chính mình.

- Crawlee: https://github.com/apify/crawlee
- Bright Data SDK / dịch vụ dữ liệu: https://github.com/brightdata/brightdata-python

Không dùng proxy rotation, IP rotation hoặc fingerprint rotation để né rate limit, lệnh chặn hay giới hạn địa lý/đăng nhập của website. Khi nhận 429/403 hoặc challenge, cần dừng hoặc giảm tải theo chính sách của nguồn.

## 7. Kiến trúc đề xuất

```text
Source Registry
      |
      v
Access Policy Checker
      |
      v
Capability Detection
      |
      +--> RSS / Atom Reader
      +--> Official API Connector
      +--> Sitemap Reader
      +--> HTTP Fetcher / Scrapy
      +--> Playwright (authorized JS pages)
      |
      v
Content Extraction & Normalization
      |
      v
Deduplication + Provenance
      |
      v
Evidence Store
      |
      v
Research / Analysis Agents
```

Access Policy Checker phải chạy trước crawler. Browser automation không phải nhánh dự phòng để vượt challenge; nếu website từ chối truy cập thì hệ thống ghi nhận trạng thái và dừng.

## 8. Metadata cần lưu cho mỗi nguồn

- `source_id`, tên nguồn, domain và URL chính thức.
- RSS / sitemap / API endpoint được công bố (nếu có).
- Phương thức truy cập được phép và căn cứ cấp quyền.
- robots.txt đã kiểm tra, thời điểm kiểm tra và điều khoản/giấy phép liên quan.
- Rate limit, khoảng nghỉ tối thiểu và Retry-After.
- Loại trang: static HTML, JavaScript, API, RSS hoặc sitemap.
- Trạng thái gần nhất: accessible, needs_auth, paywalled, challenge, forbidden, rate_limited, unavailable.
- Thời điểm kiểm tra, lỗi, số lần retry và hành động tiếp theo.
- Người/đơn vị cấp quyền hoặc thông tin giấy phép nếu có.

Không lưu cookie, mật khẩu hoặc token truy cập trong log hay kho dữ liệu nội dung. Bí mật phải được quản lý qua secret manager / biến môi trường bảo mật.

## 9. Chính sách retry và dừng

- Lỗi mạng tạm thời: retry có giới hạn, exponential backoff và jitter.
- HTTP 429: tôn trọng Retry-After; giảm tốc độ; không đổi IP để tiếp tục né giới hạn.
- HTTP 401/403: không retry lặp lại; đánh dấu cần xác thực/quyền truy cập.
- CAPTCHA/challenge: dừng tự động và chuyển sang trạng thái cần xử lý thủ công hoặc xin phép.
- Paywall: không tìm cách trích xuất phần nội dung bị khóa.
- robots.txt hoặc điều khoản không cho phép: không crawl phần bị hạn chế.
- Mọi lần truy cập phải có giới hạn concurrency, timeout, dung lượng và ngân sách request.

## 10. Kế hoạch thử nghiệm

Chỉ thử trên website nội bộ, môi trường staging hoặc website có văn bản cho phép kiểm thử.

1. Tạo bộ trang mẫu: HTML tĩnh, JavaScript rendering, redirect, cookie consent, rate limit và CAPTCHA mô phỏng.
2. Đo tỷ lệ trích xuất thành công, độ chính xác nội dung, thời gian, RAM/CPU và số request.
3. Kiểm tra crawler có dừng đúng khi gặp 401/403/429, paywall hoặc challenge.
4. Kiểm tra log, provenance và khả năng tái hiện lỗi.
5. Chọn công cụ theo kết quả đo, giấy phép phần mềm, chi phí và khả năng bảo trì.

## 11. Tiêu chí lựa chọn

- Giấy phép mã nguồn và điều kiện sử dụng.
- Hoạt động ổn định, lịch sử cập nhật và mức độ bảo trì.
- Hỗ trợ Python / Docker / Linux và môi trường triển khai dự kiến.
- Khả năng giới hạn tốc độ, retry, timeout và concurrency.
- Khả năng quan sát qua log/metrics.
- Độ chính xác trích xuất và khả năng lưu nguồn gốc.
- Không phụ thuộc vào kỹ thuật né cơ chế bảo vệ website.

## 12. Trạng thái

Tài liệu này là bản khảo sát và thiết kế. Chưa có công cụ nào trong danh sách được tích hợp, cài đặt hoặc kiểm thử trong DevForge. Trước khi chọn công nghệ, cần kiểm tra README, giấy phép, hoạt động bảo trì và thử nghiệm trong môi trường được phép.
