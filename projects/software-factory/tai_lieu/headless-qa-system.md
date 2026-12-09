# Headless QA cho MultiAIChat: từ yêu cầu đến vận hành

> **Mốc thông tin:** 8/12/2026. Tài liệu này giải thích hệ thống QA trong repository `IamLongLou/Dev_Forge-`, thuộc dự án `projects/software-factory/multi-ai-chat-desktop-v2`. PR [#106](https://github.com/IamLongLou/Dev_Forge-/pull/106) đã merge vào `main` lúc `2026-12-08 03:10 UTC`, merge commit `b71fe9897698232d960c4228b57a479ca900f091`.

## Tóm tắt cho PO

**Kết quả:** Headless QA đã được triển khai và nhập vào `main`; cổng kiểm tra PR cuối cùng đạt. Các bước kiểm tra chuyển từ máy cục bộ sang runner do GitHub quản lý; chế độ kiểm tra đầy đủ cũng được đặt trước bước build bản phát hành.

- Lần chạy PR cuối [47973739845](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47973739845) có kết quả tổng thể **SUCCESS**: kiểm tra tĩnh, giao diện, tích hợp giả lập, Rust trên Windows/macOS/Ubuntu, bảo mật và Dependency Review đều thành công.
- Kiểm thử khởi chạy desktop là bước tùy chọn. Lần chạy riêng [47965309780](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47965309780) xác nhận **cửa sổ DEV hiển thị**, nhưng toàn quy trình vẫn **FAIL** vì job `security` và `report` khi ấy chưa đạt. Không nhầm “smoke thành công” với “toàn lần chạy thành công”.
- Kiểm thử desktop bị **SKIPPED** trong lần chạy PR cuối vì không được yêu cầu ở sự kiện PR. IPC/Tauri command, đăng nhập provider thật, GPU trên máy người dùng và hành vi updater **chưa được chứng minh** bởi các kiểm tra này.
- QA không có quyền phát hành, triển khai, ghi mã hay dùng khóa ký. Quy trình phát hành vẫn tách riêng và chỉ tạo Draft; người duy trì phải xem xét rồi tự publish.
- QA advisor là tùy chọn, chỉ tư vấn dựa trên lỗi và log đã giới hạn/lọc; nó không sửa mã và không tự biến bước kiểm tra thất bại thành đạt.

**Cách hiểu quan trọng:** “Headless” nghĩa là các kiểm tra thông thường không mở ứng dụng Tauri/WebView trên máy cục bộ. Điều này không có nghĩa mọi tương tác giao diện/desktop đã được mô phỏng đầy đủ.

## 1. Vấn đề ban đầu và tiêu chí thành công

Master Task yêu cầu một hệ thống kiểm định độc lập cho agent viết mã: tự chạy kiểm tra, phân loại kết quả, lưu bằng chứng và giúp tìm nguyên nhân lỗi mà không cần khởi chạy ứng dụng desktop trên PC. Các ràng buộc chính là ưu tiên đám mây, tận dụng kiểm thử/script sẵn có, giới hạn tài nguyên, dùng dữ liệu tổng hợp, không tạo repository mới và tuyệt đối không để QA tự phát hành.

### Vì sao phải audit trước khi sửa

Ban đầu có vẻ đã có CI ở thư mục project, nhưng repository thực là monorepo. GitHub Actions chỉ tự nhận workflow trong `.github/workflows/` ở **gốc repository**; workflow nằm dưới thư mục project không tự chạy như workflow gốc. Ở gốc monorepo, lúc kiểm toán chỉ có workflow về giấy phép và phát hành. Vì vậy phải tạo một workflow gốc dành riêng cho MultiAIChat thay vì giả định CI lồng đã bảo vệ PR.

Việc kiểm toán cũng phân biệt “đã có kiểm thử” với “đã kiểm tra ứng dụng thật”:

- Dự án đã có kiểm thử đơn vị/thành phần, kiểm thử Rust và kiểm tra hợp đồng cho script agent.
- Một số kiểm thử mang tên integration/e2e dùng dữ liệu tổng hợp và host/WebView giả lập; chúng kiểm tra ranh giới và luồng dữ liệu, không đăng nhập hay gửi prompt tới dịch vụ AI thật.
- Trước đó, `pnpm verify` chưa bao gồm toàn bộ Vite production build và Rust tests/format/Clippy cần thiết cho cổng QA mới.
- Build/kiểm thử khởi chạy desktop có giá trị riêng, nhưng không nên chạy nặng trên mọi commit hoặc trên PC người dùng.

### Vì sao phải giữ Release và Updater tách biệt

Workflow phát hành có trách nhiệm khác QA: build các gói, dùng bí mật ký, tạo Draft Release và chỉ cập nhật updater manifest sau khi người duy trì publish. Nếu QA được quyền ghi release asset hoặc dùng khóa ký thì một workflow kiểm thử có thể vô tình trở thành đường phát hành. Vì vậy QA chỉ đọc mã nguồn và chạy kiểm tra; workflow phát hành tái sử dụng kết quả full QA nhưng giữ riêng các bước build/ký/publish.

## 2. Lịch sử triển khai và các vấn đề đã xử lý

| Giai đoạn | Việc đã làm | Tại sao / kết quả |
|---|---|---|
| 1. Kiểm toán | Kiểm tra cấu trúc monorepo, kiểm thử, script, workflow, ký gói và updater. Xác nhận repository chính là `IamLongLou/Dev_Forge-` (dấu gạch nối). | Tránh tạo workflow ở thư mục sai hoặc nhầm cây ứng dụng cục bộ với repository monorepo. Clone làm việc được tạo tại `D:\Dev_Forge-headless-qa`; không tạo repository GitHub mới. |
| 2. Chốt phạm vi | Chọn một workflow QA ở gốc; có chế độ `affected/full`; full QA được gọi trước build phát hành. QA advisor chỉ tư vấn, không tự sửa. Kiểm thử desktop là tùy chọn. | Những lựa chọn này giữ QA gọn, quyền hẹp và không biến nó thành agent tự động có quyền ghi. |
| 3. Triển khai và kiểm tra cục bộ | Thêm workflow, script điều phối `pnpm verify`, báo cáo trạng thái, xử lý log và kiểm thử các script QA. | Cục bộ: `pnpm qa:verify` 31/31, `pnpm agent:verify` 22/22, kiểm tra adapter, `actionlint` và `git diff --check` đạt ở lần chốt trước khi chạy trên đám mây. Đây là bằng chứng cho script/workflow QA, không thay thế CI đám mây. |
| 4. CI đầu tiên báo đỏ | Lần chạy [47954444644](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47954444644): kiểm tra tĩnh, frontend, integration và Rust đều đạt; `security`/`report` thất bại do kiểm toán dependency. | Đây là phát hiện thật, không bị đổi thành PASS hoặc bỏ qua bằng cách tắt audit. Báo cáo ban đầu ghi nhận advisory JavaScript và nhiều phát hiện Rust, trong đó có cảnh báo crate chưa được bảo trì. |
| 5. Sửa dependency JavaScript/Rust | Nâng các dependency có bản vá như `cross-spawn` và `minimatch`, đồng bộ một số phiên bản Tauri/updater/dialog và sửa lint mới phát sinh. Các commit liên quan gồm `a6da6be` và `481eaf5`. | Mục tiêu là xử lý advisory đã có bản sửa và vẫn giữ chức năng; các thay đổi được kiểm tra bằng kiểm thử, fmt, Clippy và ma trận trên đám mây. |
| 6. Xử lý advisory Rust còn lại | Thay `tauri-plugin-opener` bằng lớp bao `external_opener` dùng crate `open`, giữ danh sách scheme HTTP/HTTPS được phép; xử lý riêng `RUSTSEC-2026-0543` cho `chrono` bằng ngoại lệ hẹp. Các commit liên quan gồm `7ff9250`, `b6e9d9b` và `06bb29c`. | `chrono` còn trong lockfile qua tích hợp tùy chọn nhưng không có trong đồ thị build hiện tại. Workflow kiểm tra đồ thị mọi target/feature trước khi bỏ qua đúng advisory đó; nếu `chrono` trở thành dependency đang build, guard làm job fail. Các cảnh báo khác vẫn bị `cargo audit --deny warnings` chặn. |
| 7. Dependency Review đỏ | Dependency Review chưa có đồ thị để so sánh dependency của PR. | Theo phê duyệt của PO, bật Dependency Graph trong GitHub; thao tác này đồng thời bật Dependabot security alerts. Không cần nới quy tắc workflow. |
| 8. Xác minh cuối và merge | Lần chạy PR cuối [47973739845](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47973739845) thành công; PR #106 được nhập vào `main`. | Merge commit là `b71fe989...`. Kiểm thử desktop bị bỏ qua trong lần chạy PR này theo đúng thiết kế tùy chọn, không phải lỗi bị che. |

### Một lần chạy cần đọc đúng ngữ cảnh

Lần chạy kiểm thử khởi chạy desktop [47965309780](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47965309780) là ví dụ quan trọng: job `desktop-smoke` **SUCCESS**, nhưng toàn workflow **FAILURE** vì `security` và `report` vẫn đỏ ở thời điểm đó. Bằng chứng chỉ nói ứng dụng DEV được build và cửa sổ `MultiAIChat [DEV]` xuất hiện trong 30 giây trên runner Windows do GitHub quản lý. Nó không nói `security` đã đạt và cũng không chứng minh IPC hoạt động.

Khi bật smoke, report còn thêm `Desktop smoke: IPC` thành bước bắt buộc nhưng gắn `UNVERIFIED`, vì smoke hiện chỉ mở cửa sổ chứ không gọi IPC. Do đó report tổng thể không thể là `PASS` nếu chưa có kiểm thử IPC, ngay cả khi job `desktop-smoke` báo `SUCCESS`; đây là giới hạn được báo rõ, không phải bằng chứng rằng IPC bị hỏng.

## 3. Kiến trúc: luồng nào chạy khi nào

Mã workflow QA gốc là `.github/workflows/multi-ai-chat-desktop-v2-qa.yml`; tệp workflow không được đưa vào bản xuất theo danh sách hiện tại. Đường đi tổng quát:

```mermaid
flowchart TD
  T[Push / Pull request / Dispatch / Release gọi workflow] --> C[changes: chọn affected hay full]
  C --> M[release-metadata: kiểm tra tag và version nếu có]
  M --> S[static]
  S --> F[frontend tests]
  S --> I[synthetic integration]
  F --> R[Rust tests, fmt, Clippy: tối đa 2 hệ điều hành cùng lúc]
  I --> R
  C --> D[security: audit và Dependency Review theo phạm vi]
  F --> W[desktop-smoke: chỉ dispatch thủ công và opt-in]
  R --> W
  D --> A[qa-advisor: tùy điều kiện, chỉ đọc]
  W --> A
  R --> A
  C --> P[report: JSON, summary và kết luận]
  M --> P
  S --> P
  F --> P
  I --> P
  R --> P
  D --> P
  W --> P
  A --> P
```

Workflow có bốn cách khởi chạy:

1. **Pull request:** chạy khi thay đổi tệp thuộc dự án hoặc tệp workflow liên quan.
2. **Push branch:** dùng bộ lọc đường dẫn tương tự để phát hiện thay đổi trong dự án.
3. **Chạy thủ công:** người vận hành chọn `affected` hoặc `full`; có thể bật `desktop_smoke`.
4. **Gọi workflow:** workflow phát hành gọi QA ở chế độ `full` và truyền tag cần xác minh.

Ở chế độ `affected`, bộ lọc đường dẫn chỉ kích hoạt nhóm kiểm tra liên quan; thay đổi workflow hoặc yêu cầu full sẽ chạy toàn bộ. Ở chế độ `full`, các nhóm kiểm tra bắt buộc đều phải chạy. Phạm vi này chỉ giảm công việc không liên quan, không biến một bước kiểm tra thất bại thành thành công.

### Kiểm soát tài nguyên và artifact

- Nhóm `concurrency` được tách theo pull request hoặc ref; lần chạy mới cho cùng nhóm hủy lần chạy cũ (`cancel-in-progress: true`) để tránh giữ runner chạy trùng.
- Mỗi job có timeout riêng, từ 5 đến 40 phút tùy khối lượng. Ma trận Rust gồm ba hệ điều hành nhưng `max-parallel: 2`, nên tối đa hai runner Rust chạy cùng lúc.
- pnpm dùng cache theo `pnpm-lock.yaml`; Cargo cache registry/git theo hệ điều hành và `Cargo.lock`. Các job cài package bằng `pnpm install --frozen-lockfile` để tránh tự cập nhật lockfile trong CI.
- Bundle injected chỉ lưu 1 ngày để chuyển từ build tĩnh sang job Rust; log đã lọc chỉ được tải khi có lỗi và lưu tối đa 7 ngày; report cũng có artifact riêng.
- **Giới hạn còn thiếu so với Master Task:** `vitest run` hiện không đặt `maxWorkers` và job Cargo không đặt `CARGO_BUILD_JOBS`. `max-parallel: 2` chỉ giới hạn số runner Rust chạy đồng thời, không giới hạn số tiến trình biên dịch bên trong từng runner. Vì vậy yêu cầu giới hạn worker Vitest và Cargo build jobs chưa hoàn tất; các tác vụ chỉ chạy trên runner đám mây nên không tạo tải nền trên PC người dùng.

### Các job và điều chúng chứng minh

| Job | Việc thực hiện | Không chứng minh |
|---|---|---|
| `changes` | Xác định tệp thay đổi, loại ảnh hưởng và phạm vi `affected/full`. | Không kiểm tra chất lượng ứng dụng. |
| `release-metadata` | Khi được gọi với tag phát hành, so phiên bản tag với `package.json`, `tauri.conf.json` và `Cargo.toml`. | Không tạo tag, build installer hay publish. |
| `static` | `build:injected`, TypeScript `typecheck`, ESLint, kiểm tra adapter schema và Vite `build`. Tạo artifact injected để job Rust sử dụng. | Không khởi chạy desktop hay xác nhận các trang provider còn giữ nguyên DOM/selector. |
| `frontend` | Kiểm thử đơn vị/thành phần và `agent:verify`, `qa:verify` thông qua phạm vi của `pnpm verify`. | Không sử dụng tài khoản AI thật hoặc xác nhận WebView thật. |
| `integration` | Chạy kiểm thử tổng hợp ở các ranh giới workflow/host/session theo dữ liệu giả lập và mô phỏng hiện có. | Không phải kiểm thử đầu-cuối qua Tauri runtime, WebView thật, mạng provider hoặc tài khoản thật. |
| `rust` | Trên `windows-latest`, `macos-latest`, `ubuntu-latest`: `cargo fmt -- --check`, `cargo test --lib`, `cargo clippy --all-targets -- -D warnings`. Tối đa 2 job trong ma trận chạy song song. | Không thay thế kiểm tra ứng dụng đã cài trên thiết bị người dùng. |
| `security` | `pnpm audit`, `cargo audit --deny warnings` (ngoại lệ duy nhất có kiểm tra bảo vệ cho `RUSTSEC-2026-0543`) và Dependency Review khi PR có thay đổi dependency. | Không chứng minh dependency tương lai không thể phát sinh lỗ hổng. |
| `desktop-smoke` | Chỉ trên runner Windows do GitHub quản lý khi chạy thủ công và bật tùy chọn: build DEV không đóng gói, mở tiến trình và kiểm tra tên/cửa sổ. | Không gọi Tauri IPC; không đăng nhập provider; không đo GPU/nhiệt/độ ổn định trên máy cục bộ. |
| `qa-advisor` | Khi có lỗi và đủ điều kiện, gửi trạng thái cùng log đã giới hạn/lọc cho mô hình tư vấn chỉ đọc. | Không sửa mã, chạy lại kiểm thử hay xác nhận đề xuất là đúng. |
| `report` | Tổng hợp kết quả job thành JSON tải xuống tên `headless-qa-report` và bảng Markdown trong phần tóm tắt của GitHub Actions; phân biệt bước bắt buộc, không bắt buộc, bỏ qua và chưa xác minh. | Không thể làm một bước thiếu bằng chứng thành PASS. |

### Vì sao truyền artifact injected giữa static và Rust

Phần injected được đóng gói trước trong job `static`, sau đó truyền cho job Rust qua artifact tạm có thời hạn lưu ngắn. Nhờ vậy Rust có đầu vào cần thiết để biên dịch/kiểm thử mà không phải cài và chạy Tauri desktop ở job frontend. Đây là artifact kiểm thử nội bộ, không phải installer hay artifact phát hành; nó có tên riêng và không ghi vào thư mục phát hành.

## 4. Cách đọc báo cáo

Script [`report.mjs`](projects/software-factory/multi-ai-chat-desktop-v2/scripts/qa/report.mjs) dùng bốn trạng thái chuẩn:

| Trạng thái | Nghĩa | Cách PO nên hiểu |
|---|---|---|
| `PASS` | Bước kiểm tra đã chạy và thành công. | Chỉ là bằng chứng cho phạm vi cụ thể của bước đó. |
| `FAIL` | Bước kiểm tra đã chạy và báo lỗi. | Cần xem log, sửa nguyên nhân rồi chạy lại; không merge chỉ vì các job khác đạt. |
| `UNVERIFIED` | Bước bắt buộc bị bỏ qua/hủy, không có kết quả rõ ràng, hoặc chỉ có lời khuyên chưa được xác minh. | Không coi là PASS; cần tìm lý do thiếu bằng chứng. |
| `SKIPPED` | Bước không bắt buộc trong phạm vi này và có lý do cụ thể. | Không phải lỗi, nhưng cũng không phải PASS. Nếu cần bằng chứng thì chạy full hoặc bật kiểm thử khởi chạy tương ứng. |

Kết luận tổng hợp là `FAIL` nếu có bất kỳ bước kiểm tra nào thất bại. Nếu không có FAIL nhưng còn bước bắt buộc chưa PASS thì kết quả là `UNVERIFIED`; chỉ khi mọi bước bắt buộc đạt mới là `PASS`. Nếu không có bước bắt buộc nào trong phạm vi, kết quả tổng hợp là `SKIPPED`. Bước tùy chọn bị bỏ qua có lý do vẫn được ghi `SKIPPED`. Vì vậy, Actions màu xanh không có nghĩa mọi bước tùy chọn đều chạy; hãy đọc báo cáo JSON và phần tóm tắt để xem từng trạng thái.

## 5. Bảo mật, quyền hạn và cách ly phát hành

### Quyền của workflow QA

- Workflow QA mặc định không cấp quyền ghi; các job chỉ cần `contents: read`, và job cần đọc PR dùng `pull-requests: read`.
- Checkout tắt lưu credential (`persist-credentials: false`); các GitHub Actions được pin theo SHA thay vì chỉ dùng tag có thể thay đổi.
- Không tải cookie, profile WebView, transcript thật hoặc API key vào test/artifact. Test thông thường dùng dữ liệu tổng hợp.
- Log lỗi được giới hạn số dòng/ký tự và lọc một số mẫu token, secret, password/private key trước khi đưa vào artifact. Đây là lớp giảm rủi ro, không bảo đảm nhận diện mọi dữ liệu nhạy cảm; không được chủ động ghi bí mật vào log.
- Artifact log lỗi được lưu 7 ngày; artifact injected nội bộ được lưu 1 ngày. Không dùng chung đường dẫn/tên artifact với installer hoặc updater manifest.

### QA advisor: trợ lý chẩn đoán, không phải agent tự sửa

PO đã chọn **chỉ tư vấn**. Advisor không có công cụ chỉnh sửa, không có quyền ghi repository và không có vòng tự sửa. Nếu được bật, nó nhận trạng thái job và trích đoạn log đã xử lý; prompt yêu cầu đề xuất nguyên nhân/việc kiểm tra. Kết quả advisor vẫn là `UNVERIFIED` cho đến khi một người hoặc agent viết mã thực hiện sửa và chạy lại kiểm thử liên quan.

Advisor chỉ chạy khi có bước kiểm tra thất bại; pull request từ fork không được nhận secret. Muốn dùng suy luận AI cần cấu hình secret `COPILOT_GITHUB_TOKEN`; secret không phải điều kiện để kiểm thử/QA thông thường đạt. Không có bằng chứng trong PR pass rằng advisor đã phân tích lỗi; khi không cần chẩn đoán, nó được bỏ qua có lý do.

### Release/Updater vẫn là một đường riêng

Mã workflow phát hành gốc là `.github/workflows/multi-ai-chat-desktop-v2-release.yml`; tệp workflow không được đưa vào bản xuất theo danh sách hiện tại. Workflow này gọi lại QA dùng chung ở chế độ full trong job `verify`. Chỉ khi `verify` thành công job build mới tiếp tục. Các job build phát hành vẫn là nơi có quyền ghi release artifact và sử dụng secret ký; QA không nhận khóa ký.

Build theo tag tạo **Draft Release**, không tự publish. Chỉ khi người duy trì bấm publish mới chạy job sao chép `latest.json` sang updater release riêng. QA không tạo tag, release, installer, không sửa updater endpoint/manifest và không triển khai. Đây là cách giữ ranh giới “kiểm định” khác “phát hành”.

**Chưa thử kích hoạt thật bằng release tag** trong bằng chứng của PR #106. Vì tag có thể dẫn tới build ký và Draft Release, không nên dùng tag sản phẩm để thử workflow nếu chưa được PO cho phép và chưa chuẩn bị quy trình dọn Draft/tag.

## 6. Các thay đổi dependency và rủi ro được xử lý

Việc làm cho cổng bảo mật đạt không phải bằng cách hạ mức cảnh báo:

1. **JavaScript:** cập nhật các dependency có advisory, gồm `cross-spawn` và `minimatch`, bằng override/phiên bản đã vá và cập nhật lockfile. Kiểm toán vẫn giữ mức tối thiểu `moderate`.
2. **Tauri/Rust:** đồng bộ một số phiên bản Tauri API/CLI/build/updater/dialog và Rust dependency để loại các dependency có advisory; cập nhật MSRV theo dependency mới. Kiểm thử Rust, fmt và Clippy chạy trên ba hệ điều hành.
3. **Mở URL ngoài:** thay `tauri-plugin-opener` bằng crate `open` qua module [`external_opener.rs`](projects/software-factory/multi-ai-chat-desktop-v2/src-tauri/src/external_opener.rs). Các nơi chỉ cho phép HTTPS vẫn kiểm tra HTTPS; mở trang web provider chỉ cho HTTP/HTTPS. Có unit tests cho việc từ chối scheme khác. Điều này giữ ràng buộc an toàn scheme, nhưng CI không chứng minh mọi trình duyệt/OS thật đều mở URL như mong muốn.
4. **Chrono:** `RUSTSEC-2026-0543` không có phiên bản đã vá tại thời điểm xử lý và crate còn trong lockfile qua tích hợp tùy chọn. Ngoại lệ chỉ đúng advisory đó; workflow kiểm tra trước rằng `chrono` không xuất hiện trong đồ thị build mọi target/feature. Nếu đồ thị thay đổi, bước kiểm tra phải fail để PO xem xét lại.
5. **Dependency Review:** cần GitHub Dependency Graph để action so sánh dependency của PR. Sau khi PO cho phép, bật graph đã làm Dependency Review hoạt động; GitHub đồng thời bật Dependabot security alerts. Đây là cấu hình repository, không phải thay đổi mã QA.

Các cập nhật dependency là thay đổi sản phẩm/build thật, không chỉ là tài liệu QA. Vì thế chúng được xác minh qua CI và đưa vào cùng PR; tác vụ này không tạo bản phát hành.

## 7. Bằng chứng, giới hạn và việc chưa xác minh

### Đã có bằng chứng

- PR [#106](https://github.com/IamLongLou/Dev_Forge-/pull/106) đã được nhập vào `main`; lần chạy PR cuối [47973739845](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47973739845) **SUCCESS**.
- Trong lần chạy cuối, kiểm tra tĩnh, frontend, tích hợp giả lập, bảo mật/Dependency Review và Rust trên Windows/macOS/Ubuntu đều thành công. `desktop-smoke` bị bỏ qua đúng vì lần chạy PR không bật kiểm thử tùy chọn.
- Lần chạy desktop riêng [47965309780](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47965309780) có job smoke **SUCCESS**, cửa sổ DEV xuất hiện; toàn lần chạy vẫn **FAIL** ở security/report trong khi xử lý dependency. Ngoài ra, report giữ IPC ở `UNVERIFIED` vì smoke hiện chỉ kiểm tra startup/window.
- Kiểm thử workflow/helper mới chạy cục bộ ở lượt triển khai: `pnpm qa:verify` 31/31, `pnpm agent:verify` 22/22, kiểm tra adapter, `actionlint` và `git diff --check` đạt. Đây là kết quả tại thời điểm đó; không được hiểu là mọi kiểm thử trong mọi dự án của monorepo đều đã chạy trên máy cục bộ.

### Chưa được chứng minh

- Luồng release-tag thật, installer đã ký, Draft Release, publish và updater manifest không được kích hoạt trong PR #106.
- Smoke chỉ kiểm tra startup/window. Tauri IPC, các thao tác UI quan trọng qua cửa sổ, đăng nhập provider, gửi/nhận nội dung với dịch vụ AI và thay đổi DOM/selector của từng trang chưa được kiểm thử trên WebView thật.
- Giới hạn worker theo đúng yêu cầu tài nguyên chưa hoàn tất: chưa cấu hình `maxWorkers` cho Vitest hoặc `CARGO_BUILD_JOBS` cho Cargo; xem mục “Kiểm soát tài nguyên và artifact”.
- Không đo ổn định GPU/driver hay kiểm tra phần cứng PC người dùng. Runner Windows trên đám mây không mô phỏng chính xác Lenovo/GPU cá nhân.
- QA advisor không tự sửa; không có bằng chứng nó đưa ra chẩn đoán đã được xác nhận trong lần chạy PR đạt. Cấu hình token và giới hạn/quyền của secret cần PO quản lý trong GitHub.
- Kết quả của kiểm thử tổng hợp/giả lập không chứng minh tích hợp thật với dịch vụ bên ngoài.

Các mục trên không làm mất giá trị của headless CI; chúng xác định chính xác ranh giới của bằng chứng để tránh diễn giải một kết quả xanh quá rộng.

## 8. Cách PO sử dụng và xử lý tình huống

### Dùng Headless QA cho thay đổi thường ngày

1. Khi thay đổi mã nguồn, đẩy branch lên GitHub hoặc mở/cập nhật pull request để workflow tự chạy theo sự kiện và bộ lọc đường dẫn đã cấu hình. Không cần khởi chạy cửa sổ Tauri hay chạy toàn bộ QA trên laptop chỉ để kích hoạt CI.
2. Trong **Actions**, mở lần chạy tương ứng và xem job `report`; xác nhận các bước bắt buộc là `PASS`, đồng thời đọc lý do của mọi bước `SKIPPED` hoặc `UNVERIFIED`. Nếu có lỗi, mở đúng job và log liên quan thay vì chỉ dựa vào màu xanh/đỏ tổng thể.
3. Khi bạn cung cấp liên kết hoặc kết quả CI, tôi đối chiếu lỗi với các thay đổi và dùng nó để khoanh vùng nguyên nhân. Gợi ý từ `qa-advisor` chỉ là giả thuyết; cần sửa nguyên nhân trong phạm vi được duyệt rồi để CI chạy lại để xác minh.

Các job chạy trên GitHub-hosted runners, nên CPU, RAM và tài nguyên build/test của runner được dùng thay cho laptop. IDE, agent làm việc trong workspace, cửa sổ MultiAIChat và trình duyệt để xem Actions vẫn chạy trên máy bạn; nếu tự chạy QA local thì các lệnh đó vẫn dùng CPU/RAM laptop. Việc dùng Actions chịu quota/chính sách billing của GitHub—hãy kiểm tra mức sử dụng tài khoản/repository, không mặc định cloud compute miễn phí hoặc không giới hạn.

### Chạy full QA thủ công

Trong GitHub, mở **Actions → MultiAIChat Desktop V2 Headless QA → Run workflow**:

1. Chọn nhánh cần kiểm tra.
2. Chọn `full` trước mốc quan trọng hoặc khi cần bằng chứng toàn diện; chọn `affected` cho vòng lặp thường ngày nếu chỉ muốn chạy các nhóm liên quan đến tệp đã đổi.
3. Chỉ bật `desktop_smoke` khi cần xác nhận ứng dụng DEV mở cửa sổ trên runner Windows. Bước này build desktop và có thể tốn thời gian hơn.
4. Mở job `report`, xem JSON/phần tóm tắt và xác nhận từng bước bắt buộc là `PASS`; đọc riêng mọi `SKIPPED`/`UNVERIFIED`.

### Khi lần chạy báo lỗi

1. Mở đúng job báo lỗi trước, không nhìn màu tổng thể rồi đoán nguyên nhân.
2. Đọc log job; nếu có artifact lỗi, tải bản đã giới hạn/lọc (được lưu ngắn hạn). Không tải hoặc chia sẻ log có thể chứa dữ liệu nhạy cảm ở nơi công khai.
3. Với dependency/bảo mật, xác định advisory và chuỗi dependency; không thêm ignore mới chỉ để làm xanh. Ngoại lệ Chrono hiện tại có guard riêng và phải được xem xét lại nếu đồ thị đổi.
4. Nếu advisor có khuyến nghị, coi đó là giả thuyết. Sửa trong phạm vi được duyệt, chạy lại kiểm thử đúng phạm vi rồi full gate khi cần.
5. Không chuyển một `SKIPPED` thành PASS bằng cách bỏ bước kiểm tra; nếu cần bằng chứng, chạy đúng sự kiện kích hoạt hoặc nhờ người có quyền xử lý cấu hình.

### Trước khi phát hành

Workflow phát hành được thiết kế để gọi full QA trước build khi đẩy tag, nhưng việc gọi qua sự kiện phát hành **chưa được xác nhận bằng một lần chạy release thật**. Trước khi tạo tag thật, người duy trì cần xem `docs/RELEASE.md`, xác nhận tag/phiên bản, secret ký và hậu quả tạo Draft. Không dùng tag production như một phép thử vô hại.

## 9. Bản đồ mã nguồn cần biết

| Tệp | Vai trò |
|---|---|
| `.github/workflows/multi-ai-chat-desktop-v2-qa.yml` | Workflow QA gốc, không được đưa vào bản xuất theo danh sách hiện tại. |
| `.github/workflows/multi-ai-chat-desktop-v2-release.yml` | Workflow phát hành gốc, không được đưa vào bản xuất theo danh sách hiện tại. |
| [`scripts/verify.mjs`](projects/software-factory/multi-ai-chat-desktop-v2/scripts/verify.mjs) | Chọn lệnh theo phạm vi `static`, `frontend`, `integration` hoặc `all`. |
| [`package.json`](projects/software-factory/multi-ai-chat-desktop-v2/package.json) | Định nghĩa các lệnh `test:unit`, `test:integration`, `verify` và dependencies; hiện Vitest chưa có giới hạn worker rõ ràng. |
| [`vite.config.ts`](projects/software-factory/multi-ai-chat-desktop-v2/vite.config.ts) | Cấu hình Vitest/Vite hiện có; hiện chưa đặt `maxWorkers`. |
| [`scripts/qa/report.mjs`](projects/software-factory/multi-ai-chat-desktop-v2/scripts/qa/report.mjs) | Quy tắc phân loại và tổng hợp `PASS/FAIL/UNVERIFIED/SKIPPED`, gồm IPC chưa xác minh trong desktop smoke. |
| [`scripts/qa/advisor-input.mjs`](projects/software-factory/multi-ai-chat-desktop-v2/scripts/qa/advisor-input.mjs) | Giới hạn log, che một số mẫu thông tin nhạy cảm và tạo ngữ cảnh tư vấn. |
| [`scripts/qa/tests/`](projects/software-factory/multi-ai-chat-desktop-v2/scripts/qa/tests/) | Kiểm thử đơn vị cho report, dữ liệu vào advisor và kế hoạch chạy verify. |
| [`src-tauri/src/external_opener.rs`](projects/software-factory/multi-ai-chat-desktop-v2/src-tauri/src/external_opener.rs) | Mở URL qua hệ điều hành với danh sách scheme được phép sau khi thay opener plugin. |
| [`docs/RELEASE.md`](projects/software-factory/multi-ai-chat-desktop-v2/docs/RELEASE.md) | Quy trình phát hành thủ công, các gói và yêu cầu kiểm tra trước publish. |

## Thuật ngữ ngắn

- **Headless:** kiểm tra không mở giao diện desktop trong luồng thông thường.
- **Affected scope:** chọn job theo loại tệp đã thay đổi.
- **Full scope:** chạy toàn bộ bộ kiểm tra bắt buộc.
- **Synthetic/mock:** dữ liệu giả lập hoặc host giả; không gọi dịch vụ/tài khoản AI thật.
- **IPC:** giao tiếp giữa frontend và backend Tauri.
- **Updater manifest:** dữ liệu để ứng dụng đã cài tìm phiên bản cập nhật; không đồng nghĩa với báo cáo QA.
- **Gate:** tập hợp điều kiện bắt buộc phải đạt trước một bước như merge hoặc build phát hành.

## 10. Trạng thái và việc còn lại

- **P0 — DONE:** workflow QA gốc đã merge; PR gate chạy được trên GitHub-hosted runners; report phân biệt trạng thái; full QA được nối trước build phát hành; không trao quyền phát hành cho QA.
- **P1 — DONE:** các advisory có bản vá đã được xử lý; ngoại lệ Chrono có kiểm tra fail-closed; Dependency Review hoạt động sau khi bật Dependency Graph; PR #106 có run cuối SUCCESS.
- **P1 — OPEN:** giới hạn cụ thể `maxWorkers`/`CARGO_BUILD_JOBS` chưa cấu hình; đây là thiếu sót còn lại so với yêu cầu tối ưu tài nguyên ban đầu.
- **P1 — UNVERIFIED:** release-tag flow chưa chạy thật; IPC chưa được smoke-test; cấu hình/sử dụng secret advisor chưa có bằng chứng trong lần PR đạt. Không coi các mục này là PASS.
- **P2 — NOT STARTED:** kiểm thử đầu-cuối qua WebView thật/provider thật không nằm trong Headless QA thông thường; nếu cần phải thiết kế riêng, dùng tài khoản thử nghiệm phù hợp và được PO duyệt.

---

**Nguyên tắc vận hành:** dùng báo cáo làm bằng chứng có phạm vi, không phải giấy bảo đảm tuyệt đối. `PASS` có nghĩa bước kiểm tra tương ứng đã chạy thành công; `SKIPPED` và `UNVERIFIED` vẫn là những việc chưa được chứng minh.