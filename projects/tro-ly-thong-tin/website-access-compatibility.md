# Website Access & Anti-Bot Compatibility

Tài liệu tham khảo các framework, thư viện và dự án liên quan đến crawler, browser automation, browser fingerprint, CAPTCHA và cơ chế chống bot.

## 1. Phân loại tình huống truy cập

| Tình huống | Phương thức / đặc điểm |
|---|---|
| HTML tĩnh | HTTP client / Scrapy |
| Nội dung render bằng JavaScript | Playwright hoặc browser automation |
| RSS / Atom | RSS reader |
| Sitemap | Đọc sitemap được công bố |
| API | API connector |
| Cookie consent | Cookie consent và trạng thái phiên |
| Đăng nhập | Xác thực và phiên đăng nhập |
| Paywall | Nội dung thuê bao hoặc API |
| CAPTCHA / anti-bot challenge | CAPTCHA, JavaScript challenge và cơ chế đánh giá rủi ro |
| HTTP 429 / rate limit | Retry-After, giới hạn tốc độ và backoff |
| HTTP 403 | Phản hồi từ chối truy cập |

## 2. Framework thu thập và browser automation

| Dự án | Mô tả | GitHub |
|---|---|---|
| Scrapy | Framework crawler HTTP, scheduler, middleware, retry và throttling | https://github.com/scrapy/scrapy |
| Playwright | Tự động hóa trình duyệt, hỗ trợ trang JavaScript | https://github.com/microsoft/playwright |
| Crawl4AI | Crawl và trích xuất nội dung theo định dạng thuận tiện cho LLM | https://github.com/unclecode/crawl4ai |
| Crawlee | Framework crawler, quản lý request queue, session và browser | https://github.com/apify/crawlee |
| Firecrawl | Crawl và trích xuất nội dung web | https://github.com/firecrawl/firecrawl |
| Selenium | Điều khiển trình duyệt qua WebDriver | https://github.com/SeleniumHQ/selenium |
| Puppeteer | Điều khiển Chrome / Chromium | https://github.com/puppeteer/puppeteer |

## 3. Anti-detection browser và browser fingerprint

| Dự án | Mô tả | GitHub |
|---|---|---|
| Camoucat (trước đây là Camoufox) | Trình duyệt Firefox tùy biến, tập trung vào browser fingerprint và browser automation | https://github.com/daijro/camoufox |
| Patchright | Bản tùy biến dựa trên Playwright | https://github.com/Kaliiiiiiiiii-Vinyzu/patchright |
| undetected-chromedriver | ChromeDriver tùy biến cho browser automation | https://github.com/ultrafunkamsterdam/undetected-chromedriver |
| Nodriver | Điều khiển trình duyệt Chromium qua CDP | https://github.com/ultrafunkamsterdam/nodriver |
| Botasaurus | Framework browser automation và web scraping | https://github.com/omkarcloud/botasaurus |
| Scrapling | Framework scraping với các cơ chế fetch và session | https://github.com/D4Vinci/Scrapling |

## 4. CAPTCHA solver và tự động xử lý challenge

| Dự án | Mô tả / loại CAPTCHA được công bố hỗ trợ | GitHub |
|---|---|---|
| PyPasser | Thư viện Python; README công bố hỗ trợ reCAPTCHA V2/V3, GeeTest V4, Lemin, Cloudflare Turnstile, ARCaptcha và một số anti-bot wall | https://github.com/xHossein/PyPasser |
| CaptchaKraken | CAPTCHA solver dùng browser automation và mô hình thị giác; README công bố hỗ trợ reCAPTCHA image, GeeTest và một số CAPTCHA khác. Giấy phép hiện ghi Source-Available License | https://github.com/CaptchaKraken/CaptchaKraken |
| hcaptcha-challenger | Dự án Python nghiên cứu xử lý hCaptcha challenge bằng mô hình đa phương thức | https://github.com/QIN2DIM/hcaptcha-challenger |
| Buster | Extension hỗ trợ reCAPTCHA audio challenge bằng speech recognition | https://github.com/dessant/buster |
| ddddocr | OCR và nhận dạng một số dạng CAPTCHA hình ảnh | https://github.com/sml2h3/ddddocr |
| 2Captcha Python | Client Python kết nối dịch vụ giải CAPTCHA 2Captcha | https://github.com/2captcha/2captcha-python |

## 5. Challenge-handling và proxy/browser service

| Dự án | Mô tả | GitHub |
|---|---|---|
| FlareSolverr | Proxy server sử dụng Selenium và trình duyệt để xử lý một số Cloudflare / DDoS-GUARD challenge. README hiện ghi CAPTCHA solver chưa hoạt động | https://github.com/FlareSolverr/FlareSolverr |
| Trawl | Scraping engine self-hosted; README công bố xử lý một số JavaScript challenge và CAPTCHA như Cloudflare, Turnstile, reCAPTCHA, hCaptcha và GeeTest | https://github.com/germondai/trawl |

## 6. Dịch vụ CAPTCHA

| Dịch vụ | Website |
|---|---|
| 2Captcha | https://2captcha.com/ |
| CapSolver | https://www.capsolver.com/ |
| NopeCHA | https://nopecha.com/ |

## 7. Proxy và quản lý phiên

| Dự án / dịch vụ | Mô tả | Liên kết |
|---|---|---|
| Crawlee | Quản lý session và proxy trong crawler | https://github.com/apify/crawlee |
| Bright Data Python SDK | SDK Python cho dịch vụ dữ liệu và proxy của Bright Data | https://github.com/brightdata/brightdata-python |
