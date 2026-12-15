# Website Access & Anti-Bot Compatibility

Tài liệu nghiên cứu kỹ thuật về khả năng truy cập website cho phân hệ **Trợ lý thông tin**. Đây là tài liệu khảo sát giải pháp, chưa phải danh sách thư viện đã được cài đặt hoặc kiểm thử trong dự án.

## 1. Mục tiêu

Website Access & Compatibility chịu trách nhiệm đánh giá khả năng truy cập của từng nguồn, chọn phương thức đọc phù hợp, ghi nhận hạn chế và chuyển sang nguồn thay thế khi không thể truy cập hợp lệ.

Các mục tiêu cụ thể:

- Phân biệt trang HTML tĩnh, trang cần JavaScript và nội dung được tải qua API công khai.
- Phát hiện redirect, lỗi mạng, HTTP 401/403/429, yêu cầu đăng nhập, paywall và challenge.
- Ghi nhận robots.txt, điều khoản sử dụng, giấy phép, giới hạn tốc độ và trạng thái truy cập của từng nguồn.
- Ghi nhận nguồn không truy cập được để báo cáo thể hiện rõ giới hạn độ bao phủ.

## 2. Phân loại tình huống truy cập

| Tình huống | Phương thức / đặc điểm cần khảo sát |
|---|---|
| HTML tĩnh | HTTP client / Scrapy |
| Nội dung render bằng JavaScript | Playwright hoặc browser automation |
| RSS / Atom | RSS reader |
| Sitemap | Đọc sitemap được công bố |
| API chính thức / API công khai có điều khoản phù hợp | Dùng API và tuân thủ quota |
| Cookie consent | Xử lý cookie consent và trạng thái phiên |
| Đăng nhập bắt buộc | Xác thực bằng tài khoản và phiên đăng nhập |
| Paywall / nội dung thuê bao | Truy cập nội dung theo mô hình thuê bao hoặc API |
| CAPTCHA / anti-bot challenge | Nhận diện challenge; khảo sát cơ chế xử lý và các phương án truy cập |
| HTTP 429 / rate limit | Xử lý Retry-After, điều chỉnh tốc độ và backoff |
| HTTP 403 / chặn truy cập | Phân tích phản hồi 403, cơ chế chặn và trạng thái truy cập |

## 3. Nhóm framework thu thập và browser automation

Đây là các thành phần nền tảng cho crawler và browser automation.

| Dự án | Vai trò | GitHub |
|---|---|---|
| Scrapy | Framework crawler HTTP, scheduler, middleware, retry và throttling | https://github.com/scrapy/scrapy |
| Playwright | Tự động hóa trình duyệt, hỗ trợ trang JavaScript | https://github.com/microsoft/playwright |
| Crawl4AI | Crawl và trích xuất nội dung theo định dạng thuận tiện cho LLM | https://github.com/unclecode/crawl4ai |
| Crawlee | Framework crawler, quản lý request queue, session và browser | https://github.com/apify/crawlee |
| Firecrawl | Dịch vụ / mã nguồn mở hỗ trợ crawl và trích xuất nội dung web | https://github.com/firecrawl/firecrawl |

Không cần triển khai đồng thời mọi framework. Chọn một crawler HTTP chính và một browser automation phù hợp; đánh giá bằng bộ website thử nghiệm được phép.

## 4. Nhóm anti-detection và challenge-handling cần khảo sát trong lab

Các dự án sau liên quan đến browser fingerprint, tự động hóa trình duyệt hoặc xử lý challenge.

| Dự án | Mô tả ở mức tổng quan | GitHub |
|---|---|---|
| Camoufox | Trình duyệt Firefox tùy biến, nghiên cứu browser fingerprint | https://github.com/daijro/camoufox |
| Patchright | Bản tùy biến dựa trên Playwright | https://github.com/Kaliiiiiiiiii-Vinyzu/patchright |
| undetected-chromedriver | ChromeDriver tùy biến cho browser automation | https://github.com/ultrafunkamsterdam/undetected-chromedriver |
| Nodriver | Điều khiển trình duyệt Chromium qua CDP | https://github.com/ultrafunkamsterdam/nodriver |
| FlareSolverr | Proxy/browser service xử lý một số trang challenge; không phải giải pháp truy cập phổ quát | https://github.com/FlareSolverr/FlareSolverr |
| Scrapling | Framework scraping có các cơ chế fetch và session nâng cao; cần rà soát kỹ phạm vi sử dụng | https://github.com/D4Vinci/Scrapling |

**Lưu ý:** Tên gọi hoặc mô tả của dự án không chứng minh rằng công cụ hoạt động với mọi website. Khả năng tương thích thay đổi theo thời gian và theo nhà cung cấp anti-bot.

## 5. CAPTCHA và dịch vụ giải CAPTCHA

Một số dịch vụ thương mại có API xử lý CAPTCHA, ví dụ:

- 2Captcha: https://2captcha.com/
- CapSolver: https://www.capsolver.com/
- NopeCHA: https://nopecha.com/

Đây không phải các thư viện mã nguồn mở tương đương nhau; một số cung cấp dịch vụ bên ngoài và tính phí.

## 6. Proxy và quản lý phiên

Proxy, session và cookie được sử dụng trong quản lý phiên, định tuyến mạng và cấu hình môi trường truy cập.

- Crawlee: https://github.com/apify/crawlee
- Bright Data SDK / dịch vụ dữ liệu: https://github.com/brightdata/brightdata-python

Các kỹ thuật proxy rotation, IP rotation và fingerprint rotation là những chủ đề cần khảo sát riêng về cơ chế, hiệu quả, chi phí và khả năng tương thích.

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

Access Policy Checker ghi nhận phương thức truy cập, trạng thái phản hồi và các giới hạn của nguồn để phục vụ điều phối crawler.

## 8. Metadata cần lưu cho mỗi nguồn

- `source_id`, tên nguồn, domain và URL chính thức.
- RSS / sitemap / API endpoint được công bố (nếu có).
- Phương thức truy cập và cấu hình tương ứng.
- robots.txt đã kiểm tra, thời điểm kiểm tra và điều khoản/giấy phép liên quan.
- Rate limit, khoảng nghỉ tối thiểu và Retry-After.
- Loại trang: static HTML, JavaScript, API, RSS hoặc sitemap.
- Trạng thái gần nhất: accessible, needs_auth, paywalled, challenge, forbidden, rate_limited, unavailable.
- Thời điểm kiểm tra, lỗi, số lần retry và hành động tiếp theo.
- Thông tin tài khoản, giấy phép hoặc cấu hình truy cập nếu có.

Không lưu cookie, mật khẩu hoặc token truy cập trong log hay kho dữ liệu nội dung. Bí mật phải được quản lý qua secret manager / biến môi trường bảo mật.

## 9. Retry và xử lý trạng thái truy cập

- Lỗi mạng tạm thời: retry có giới hạn, exponential backoff và jitter.
- HTTP 429: ghi nhận Retry-After, điều chỉnh tốc độ và theo dõi phản hồi.
- HTTP 401/403: phân loại trạng thái xác thực hoặc từ chối truy cập.
- CAPTCHA/challenge: nhận diện, phân loại và ghi nhận cơ chế challenge.
- Paywall: nhận diện hình thức giới hạn nội dung và phương thức truy cập.
- robots.txt và điều khoản nguồn: lưu trạng thái, phạm vi và điều kiện liên quan.
- Mọi lần truy cập phải có giới hạn concurrency, timeout, dung lượng và ngân sách request.

## 10. Kế hoạch thử nghiệm

1. Tạo bộ trang mẫu: HTML tĩnh, JavaScript rendering, redirect, cookie consent, rate limit và CAPTCHA mô phỏng.
2. Đo tỷ lệ trích xuất thành công, độ chính xác nội dung, thời gian, RAM/CPU và số request.
3. Đo cách crawler phản ứng với 401/403/429, paywall và challenge.
4. Kiểm tra log, provenance và khả năng tái hiện lỗi.
5. Chọn công cụ theo kết quả đo, giấy phép phần mềm, chi phí và khả năng bảo trì.

## 11. Tiêu chí lựa chọn

- Giấy phép mã nguồn và điều kiện sử dụng.
- Hoạt động ổn định, lịch sử cập nhật và mức độ bảo trì.
- Hỗ trợ Python / Docker / Linux và môi trường triển khai dự kiến.
- Khả năng giới hạn tốc độ, retry, timeout và concurrency.
- Khả năng quan sát qua log/metrics.
- Độ chính xác trích xuất và khả năng lưu nguồn gốc.

## 12. Trạng thái

Tài liệu này là bản khảo sát và thiết kế. Chưa có công cụ nào trong danh sách được tích hợp, cài đặt hoặc kiểm thử trong DevForge. Trước khi chọn công nghệ, cần kiểm tra README, giấy phép, hoạt động bảo trì và thử nghiệm.
