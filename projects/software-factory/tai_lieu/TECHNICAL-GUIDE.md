# Hướng dẫn kỹ thuật Software Factory — MultiAIChat và Junie MCP Broker

> Phần MultiAIChat phản ánh snapshot rà soát ngày 2026-12-09 (phiên bản `1.9.9-beta.5`; mã nguồn hiện nằm trong `multi-ai-chat-desktop[RELEASE]`). Phần Junie MCP Broker được cập nhật ngày 2026-12-10 và mô tả một PoC điều phối cục bộ riêng, không phải runtime của desktop app. Tài liệu giải thích cơ chế kỹ thuật và bằng chứng triển khai, không thay thế README, hướng dẫn sử dụng hay tài liệu Headless QA.

## Cách đọc trạng thái và bằng chứng

- **Đang dùng**: được gọi trong luồng ứng dụng hoặc cấu hình build hiện hành.
- **Đã có, chưa xác minh trực tiếp**: có code, kiểm thử tổng hợp hoặc cấu hình; chưa có bằng chứng trên thiết bị/người dùng cuối.
- **Chỉ CI**: workflow được cấu hình để kiểm tra hoặc đóng gói; không tự chứng minh ứng dụng đã chạy thành công trên máy người dùng.
- **Chưa triển khai / không thấy bằng chứng**: không tìm thấy đường thực thi hiện hành trong mã/workflow đã khảo sát.

Mã nguồn và cấu hình được ưu tiên hơn bản thiết kế cũ. [`PROJECT_STATE.md`](../multi-ai-chat-desktop[RELEASE]/PROJECT_STATE.md) ghi nhận ngày 2026-12-07 rằng beta `.3` đã phát hành và beta `.5` là candidate; điều này không xác nhận beta `.5` đã được publish. [`docs/COMPATIBILITY.md`](../multi-ai-chat-desktop[RELEASE]/docs/COMPATIBILITY.md) có lịch sử kiểm tra theo từng thời điểm; các ghi nhận lịch sử không phải bằng chứng mới cho mọi provider hoặc phiên bản.

## Danh mục kỹ thuật

| Nhóm | Kỹ thuật | Tình trạng theo mã nguồn |
|---|---|---|
| Desktop | Tauri 2, Rust, native child WebView và IPC | Đang dùng |
| Giao diện | React, TypeScript, Vite, pnpm | Đang dùng |
| AI providers | WebView phiên riêng, adapter JSON, DOM automation | Đang dùng; độ tương thích tùy provider và chưa đồng đều |
| Vận chuyển dữ liệu | Tín hiệu tiêu đề nhỏ + callback pull/outbox cho nội dung lớn | Đang dùng |
| Điều phối | Đồ thị workflow có vai trò, phụ thuộc, fan-out và kiểm tra trước | Đang dùng |
| Lưu trữ | localStorage, tệp JSON cục bộ, WebView profile, snapshot tùy chọn | Đang dùng; dữ liệu hội thoại có thể chứa nội dung riêng tư |
| QA | Vitest, Node test, Rust unit tests, TypeScript/ESLint/Clippy | Đang dùng; phần lớn kiểm tra provider là mô phỏng |
| CI/phát hành | GitHub Actions ở gốc DevForge; release matrix đa nền tảng | Đã cấu hình; trạng thái từng lần chạy phải kiểm tra riêng |
| Agent | doctor/audit/launch/status/stop/verify và Agent Skills | Có code; không phải sandbox hay đảm bảo auto-discovery |
| Điều phối phiên Junie | Junie MCP Broker (Node.js, SQLite), dispatcher CLI tùy chọn, dashboard local chỉ đọc | PoC cùng máy; không điều khiển panel IDE và không sandbox worker |
| Security scanning | `pnpm audit`, `cargo audit`, Dependency Review | Được ghi nhận trong hồ sơ QA lịch sử của `Dev_Forge-`; không thấy job này trong workflow gốc DevForge hiện tại |

## Dòng thời gian: từ checkout đến cập nhật ứng dụng

Đây là trục chính của tài liệu: mỗi chặng giải thích thứ tự kỹ thuật mà developer hoặc ứng dụng gặp khi đi qua vòng đời. Các chương sau mở rộng cơ chế, file liên quan, cách kiểm tra và giới hạn; không phải các bước tự động chạy tất cả trong một lệnh.

| Thứ tự | Mốc | Điều xảy ra | Chương tham khảo |
|---|---|---|---|
| 0 | Chuẩn bị workspace | Agent kiểm tra prerequisite; developer cài dependency theo lockfile. Không có sandbox tự động cho mã đang checkout. | [Agent lifecycle](#9-agent-lifecycle-skills-và-sử-dụng-cicloud), [toolchain](#2-react-typescript-vite-node-và-pnpm) |
| 1 | Build frontend và injected engine | TypeScript được kiểm tra, Vite đóng gói control pane, esbuild tạo script provider mà Rust nhúng vào WebView. | [Frontend/build](#2-react-typescript-vite-node-và-pnpm) |
| 2 | Khởi chạy desktop | Tauri mở `main`, đọc settings, tạo child WebView/profile và kiểm soát capability/navigation. | [Tauri/IPC](#1-tauri-2-webview-và-ipc), [state](#6-state-persistence-và-dữ-liệu-riêng-tư) |
| 3 | Mở provider | Rust chọn adapter bundled/cache/remote đã validate; trang provider tải trong WebView riêng, engine dò composer/login/challenge. | [Provider/DOM](#3-tích-hợp-provider-bằng-webview-và-adapter-dom) |
| 4 | Gửi câu hỏi và điều phối | Preflight xác nhận role/provider; graph chạy step có thứ tự, song song hoặc theo điều kiện; timeout/recovery bảo vệ lượt chạy. | [Workflow](#5-workflow-graph-timeout-retry-và-replay) |
| 5 | Thu nhận phản hồi | DOM observer tạo status/chunk; title truyền tín hiệu nhỏ, callback pull lấy nội dung lớn theo batch rồi ACK. | [Bridge](#4-bridge-tín-hiệu-tiêu-đề-và-callback-pull) |
| 6 | Lưu và chẩn đoán | Hội thoại/settings/profile lưu cục bộ; snapshot chỉ persist theo opt-in/redaction; debug bundle được tạo có chủ đích. | [Persistence](#6-state-persistence-và-dữ-liệu-riêng-tư), [security](#10-bảo-mật-và-ranh-giới-tin-cậy) |
| 7 | Thay đổi mã và chạy QA | Workflow chọn phạm vi, chạy lint/typecheck/test/Rust/security theo cấu hình; report phân biệt bằng chứng đạt, lỗi, bỏ qua và chưa xác minh. | [QA timeline](#7-kiểm-thử-và-bảo-đảm-chất-lượng) |
| 8 | Gắn tag và phát hành | CI kiểm tra version, chạy gate/build platform, ký updater artifact, tạo Draft; maintainer publish để cập nhật manifest. | [Release](#8-ci-build-và-phát-hành) |
| 9 | Sau phát hành | Updater báo bản mới cho app đã cài; tương thích provider/platform phải tiếp tục được xác minh bằng evidence mới. | [Release](#8-ci-build-và-phát-hành), [khoảng trống](#13-khoảng-trống-và-điểm-cần-maintainer-xác-minh) |

### Dòng sự kiện chi tiết: một lượt prompt đi qua các tiến trình

Sơ đồ sau mô tả một lượt gửi tuần tự điển hình. Tín hiệu trạng thái và tải phản hồi lớn là hai luồng vận chuyển khác nhau; phản hồi chỉ được xem là hoàn tất khi luồng dữ liệu lớn mang `RESPONSE_DONE` quay lại.

```mermaid
sequenceDiagram
  actor User as Người dùng
  participant UI as React control pane
  participant Graph as Workflow executor
  participant Wait as sendAndWait / response waiter
  participant Host as host.* / Tauri IPC / Rust
  participant Page as Provider WebView
  participant Engine as Injected engine + bridge
  participant DOM as DOM của provider

  User->>UI: Gửi câu hỏi / bắt đầu workflow
  UI->>Graph: Graph + roles + settings
  Graph->>Graph: Validate graph, preflight, tạo context/snapshot
  Graph->>Wait: runStep(prompt)
  Wait->>Wait: reserve turn, đăng ký waiter, bật awaiting/pull
  Wait->>Host: provider.send(SEND_MESSAGE)
  Host->>Page: provider_eval qua command được kiểm tra
  Page->>Engine: dispatch message vào bridge
  Engine->>DOM: Tìm composer, nhập prompt, gửi
  DOM-->>Engine: Thay đổi trạng thái và nội dung phản hồi
  Engine-->>Host: STATUS_REPORT trong title frame nhỏ
  Host-->>UI: bridge://msg, gồm bootId/seq và bulkReady
  UI->>Host: eval callback: peekOutbox()
  Host->>Engine: Lấy batch response chunk / RESPONSE_DONE
  Engine-->>UI: Batch message theo thứ tự
  UI->>UI: Deduplicate, publish messages theo mid
  UI-->>Graph: Waiter resolve khi publish RESPONSE_DONE
  UI->>Host: ACK high-water mid sau khi publish
  Graph->>Graph: Ghi output, đánh giá edge và chọn node tiếp theo
```

`sendAndWait()` tạo waiter **trước** `host.provider.send()`. Thứ tự này tránh race khi provider phản hồi rất nhanh hoặc phát tín hiệu đồng bộ trong lúc lệnh gửi đang hoàn tất. `bootId` gắn dữ liệu vào một document cụ thể; khi WebView reload/đổi boot, waiter cũ bị từ chối thay vì nhận nhầm dữ liệu của document mới. `seq` loại tín hiệu title trùng/lạc thứ tự, còn `mid` xác nhận batch đã được control pane tiêu thụ. Control pane publish/dedupe batch rồi mới gửi ACK; waiter nhận `RESPONSE_DONE` có thể resolve trước khi lệnh ACK kết thúc.

### Dòng thời gian bằng chứng và tài liệu

| Ngày/mốc | Bằng chứng | Cách diễn giải |
|---|---|---|
| 2026-07-03 | `docs/ARCHITECTURE.md` ghi lại các quyết định kiến trúc lịch sử | Hữu ích để hiểu lý do thiết kế; không dùng làm bằng chứng rằng mọi quyết định còn đúng hiện tại. |
| 2026-12-07 | `PROJECT_STATE.md` ghi beta `.3` đã phát hành, beta `.5` là candidate | Không chứng minh beta `.5` đã publish hoặc updater đã chạy trên máy người dùng. |
| 2026-12-08 | [`headless-qa-system.md`](./headless-qa-system.md#L1-L15) ghi PR #106 và các run trong repository `IamLongLou/Dev_Forge-` | Là hồ sơ QA lịch sử của repository tên cũ; không được gán các kết quả đó cho workflow gốc hiện tại của `IamLongLou/DevForge`. Chi tiết đã được tích hợp ở chương QA bên dưới. |
| 2026-12-09 | Đối chiếu subtree project v2 với `origin/main` của DevForge; mã project không có khác biệt trong lần khảo sát | Đây là thời điểm snapshot của tài liệu, không đảm bảo trạng thái remote sau ngày này. |

### Chặng vận hành chi tiết

#### Chặng 0 — Chuẩn bị môi trường và workspace

Agent có thể chạy `pnpm agent:doctor` để kiểm tra toolchain, `pnpm agent:audit` để ghi nhận runtime/artifact, rồi `pnpm install --frozen-lockfile` để cài đúng dependency của lockfile. Doctor không tự cài host toolchain; launch script có thể cài dependency Node nếu thiếu `node_modules`, nhưng không cài Rust hay thay đổi security policy. Đây là quy ước lifecycle, không phải sandbox: lệnh chạy trong repository vẫn có quyền của user/runner.

#### Chặng 1 — Biên dịch UI và script provider

`pnpm typecheck` và `pnpm lint` kiểm tra frontend; `pnpm build:injected` bundling `injected/bootstrap.ts` và `injected/engine.ts` thành browser script trong `src-tauri/gen/injected`. Vite đóng gói `src/` vào `dist`; bundle đó chưa phải executable desktop. Rust build dùng injected asset đã tạo nên khi chạy Tauri cần `beforeDevCommand`/`beforeBuildCommand` sinh asset trước.

#### Chặng 2 — Khởi động host native

`pnpm tauri:dev` mở Tauri control window `main`; Rust chuẩn hóa/đọc `settings.json`, tính provider đang active và quản lý lifecycle lock. Khi người dùng mở provider, app xác minh control window, provider active và bounds, sau đó tạo `ai-<provider>` WebView với `data_directory` riêng. Capability của main không tự lan sang child WebView. Điều này tách profile/DOM provider khỏi quyền gọi command của control pane.

#### Chặng 3 — Chuẩn bị trang provider và adapter

Bundled adapter là baseline; cache/remote overlay có thể nâng version. Ứng dụng fetch JSON qua HTTPS (timeout 30 giây, giới hạn 64 KiB), parse và validate provider/schema/URL scope trước khi thay overlay và đẩy adapter mới vào engine đang chạy. Refresh chạy lúc startup rồi mỗi 6 giờ. Network error hoặc validation failure giữ adapter đang có và phát notice thay vì tải JavaScript engine mới. Upstream adapter source hiện vẫn `TED-H-com/multi-ai-chat-desktop`; cần phân biệt repository code host với repository dữ liệu adapter.

Khi trang load, engine dò selector login/composer/response, nhận diện challenge, dùng strategy adapter để nhập/gửi. `MutationObserver` phát hiện thay đổi DOM; status định kỳ và backup polling xử lý các lần thay đổi mà observer không nắm được. Các timing/selector khác nhau giữa provider; đây là DOM automation phụ thuộc website, không phải API contract ổn định.

#### Chặng 4 — Tạo và chạy workflow

Frontend dựng graph theo mode/role/preset; preflight kiểm tra node refs, provider active, sendability và policy trùng provider. Executor chọn node theo edge/condition và nhóm song song, gọi `runStep()` để dựng prompt; `sendAndWait()` đăng ký waiter và bật trạng thái awaiting trước khi gửi qua `host.provider.send`. Khi response hoàn tất, output được liên kết với node để đánh giá edge/condition và chọn bước kế tiếp. Workflow có thể kiểm tra draft ở human checkpoint: người dùng chọn confirm, native-edit hoặc skip; đây là điểm dừng chủ đích, không phải retry tự động.

#### Chặng 5 — Thu nhận response, timeout và recovery

Engine phát response chunk và DONE từ DOM đã quan sát/serialize. Status nhỏ đi qua title frame; nội dung lớn được control pane pull từ outbox và ACK, tránh phụ thuộc việc nhét response vào `document.title`. Waiter dùng inactivity 10 phút và absolute timeout 60 phút; request mới/page reload có thể supersede waiter cũ. Sau lỗi send có thể phục hồi, step thử lại một lần; timeout/provider error cho người dùng Retry/Skip/Cancel. Cancel phát abort, dọn waiter và gọi stop provider; kết quả lỗi cần xem event/UI chứ không chỉ `{ok}`.

#### Chặng 6 — Lưu phiên và tạo chẩn đoán

Hội thoại cập nhật localStorage, settings/profile/snapshot/checkpoint lưu trong app data/WebView data directory. Snapshot mặc định tắt; bật lên mới lưu payload đã redacted và giới hạn retention 50. Event log ở bộ nhớ giữ tối đa 2.000 event; debug bundle dùng allowlist cấu hình và chi tiết status, còn report adapter là structural snapshot có preview và cap kích thước. Đây không phải telemetry lên server; người dùng vẫn cần xem nội dung export trước khi chia sẻ.

#### Chặng 7 — Thay đổi code và chạy QA

Đầu tiên chạy `pnpm verify` theo scope thích hợp: static → frontend/agent/QA tests → integration; với Rust chạy tests, fmt và Clippy theo lệnh/workflow tương ứng. Security scanning chỉ được coi là có khi workflow thực sự gọi scanner; trong cấu hình DevForge hiện tại không thấy scanner cho v2. Root `multi-ai-chat-dev-ci.yml` gọi Headless QA cho `[DEV]`; project v2 có release verifier riêng khi đẩy tag, không phải PR CI. Chi tiết thiết kế QA lịch sử, phạm vi `affected/full`, security jobs và trạng thái được tích hợp ở mục 7 bên dưới; không trộn kết quả lịch sử với kết quả của workflow hiện tại.

#### Chặng 8 — Tạo release và cập nhật ứng dụng

Maintainer tạo tag phiên bản; job verify cài dependency và chạy `pnpm verify`. Nếu verify đạt, matrix từng OS mới cài dependency, parse/validate tag và inject phiên bản, chạy Rust tests/Clippy rồi build bundle/updater đã ký. CI tạo Draft Release, không tự publish. Maintainer rà installer/signature rồi publish; job sau publish đưa `latest.json` vào updater channel. App đã cài kiểm tra khi khởi động và cho người dùng cài bản cập nhật. Portable ZIP cập nhật thủ công; người dùng từ endpoint cũ cần cài thủ công một lần theo release guide.

#### Chặng 9 — Theo dõi sau phát hành

Build thành công chỉ chứng minh các bước build trên runner; tiếp tục theo dõi `docs/COMPATIBILITY.md`, issue về adapter, phiên bản OS/WebView và updater run. Đăng nhập/gửi/nhận trên dịch vụ thật, GPU/driver, notarization và update trên máy người dùng cần bằng chứng riêng, không suy ra từ CI xanh.

## 1. Tauri 2, WebView và IPC

### Khái niệm và nguyên lý

Tauri ghép giao diện web với một tiến trình host native. Tauri 2 không nhúng một browser engine riêng: ứng dụng dùng WebView hệ điều hành. Frontend gửi lệnh có tên qua IPC; phần Rust đăng ký handler, xác thực lệnh và gọi API native. Capability là tập quyền cụ thể gắn với cửa sổ/webview, không phải quyền tự động của mọi trang được mở.

### Ứng dụng trong MultiAIChat

- Webview `main` hiển thị giao diện điều khiển. Rust tạo thêm child webviews có nhãn `ai-<provider>` cho trang AI; đây là lớp native nên React phải đồng bộ bounds/vị trí với kích thước pane. `host/index.ts` đổi CSS pixel sang physical pixel theo `devicePixelRatio`; Rust kiểm tra bounds hữu hạn và nằm trong miền số hợp lệ trước khi tạo view.
- API `host.*` tập trung các lệnh Tauri như `provider_open`, `provider_eval`, `settings_set`, snapshot và export. UI gọi adapter TypeScript này thay vì tự rải `invoke` khắp component.
- `src-tauri/src/lib.rs` đăng ký các command, plugin dialog/process và updater (updater chỉ được khởi tạo ở build cấu hình phù hợp). Các command nhạy cảm gọi `ensure_control_webview`, vì capability là một lớp giới hạn chứ không thay thế kiểm tra ở handler.
- Mỗi provider được mở trong profile riêng tại thư mục dữ liệu ứng dụng `webviews/<provider>`. Profile giữ trạng thái trang/cookie cục bộ; không có API import/export cookie.

### Timeline mở một provider và vai trò của Rust

1. Control pane đo vùng hiển thị bằng CSS pixel; `host/index.ts` nhân `devicePixelRatio` để gửi bounds theo physical pixel.
2. Command `provider_open` xác minh caller là `main`, kiểm tra bounds và adapter tồn tại, khóa lifecycle provider rồi xác nhận provider đang được bật/không phải standby. Nếu child WebView đã tồn tại, nó được hiện lại và cập nhật bounds; nếu chưa, native host tạo profile directory `webviews/<provider>` và đặt trạng thái `creating`.
3. Rust tạo child WebView `ai-<provider>` với adapter, host allowlist, script khởi tạo có phạm vi và cấu hình browser. `on_navigation` chỉ cho phép URL app/SSO nằm trong scope; URL ngoài scope bị chặn, phát `nav://blocked`, rồi có thể mở bằng browser hệ thống. Đây là chính sách điều hướng, không phải SSO tự động hay API để đọc credential.
4. Khi document bắt đầu tải lại, bridge state reset để response của document trước không thể ghép với lượt mới. Với Grok, code chủ động trì hoãn bridge: trang challenge không bị probe/eval; chỉ title tín hiệu tích cực đã xác nhận app document mới cho phép host thử cài bridge. Đây là xử lý tương thích challenge và không tự giải challenge.

Rust ở đây là **native orchestration layer**, không phải nơi gọi trực tiếp model: `#[tauri::command]` định nghĩa biên IPC; `serde`/`serde_json` chuyển payload; Tokio chạy command bất đồng bộ và refresh network; `reqwest` dùng TLS Rustls cho adapter. Các adapter bundled/cache/override nằm trong state trong process; lock bảo vệ thao tác cạnh tranh như thay standby trong lúc mở provider. `settings_set` chuẩn hóa và serialize toàn bộ JSON, ghi file tạm trước, đóng các WebView không còn hoạt động, rồi mới thay file đích theo cơ chế platform (`MoveFileExW` replace/write-through trên Windows, `rename` trên nền tảng khác). Đây giảm nguy cơ để lại JSON dở dang, nhưng **không mã hóa** dữ liệu và không phải database transaction đa tệp.

### Cấu hình, vận hành và giới hạn

Đọc [`tauri.conf.json`](../multi-ai-chat-desktop[RELEASE]/src-tauri/tauri.conf.json#L6-L64), [`capabilities/default.json`](../multi-ai-chat-desktop[RELEASE]/src-tauri/capabilities/default.json#L1-L40), [`src-tauri/src/lib.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/lib.rs#L9-L62), [`webviews.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/webviews.rs#L1095-L1185), [`settings.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/settings.rs#L331-L437), [`Cargo.toml`](../multi-ai-chat-desktop[RELEASE]/src-tauri/Cargo.toml#L18-L31) và [`src/host/index.ts`](../multi-ai-chat-desktop[RELEASE]/src/host/index.ts#L47-L167). Chạy mã nguồn bằng `pnpm tauri:dev`; thao tác này cần toolchain native, không chỉ Node.

Capability mặc định chỉ áp dụng `webviews: ["main"]`; child WebView của provider không được cấp Tauri capability. Điều hướng của provider và SSO được Rust so với URL/host đã đóng gói; URL HTTP(S) ngoài phạm vi bị chặn và có thể mở bằng browser hệ thống. Đây là giới hạn điều hướng theo policy ứng dụng, không phải cách vượt qua đăng nhập hay challenge của nhà cung cấp.

Production CSP nằm trong `tauri.conf.json`: `default-src 'self'`, `connect-src` cho IPC và `api.github.com`, giới hạn `img-src`, còn `style-src` cho phép `'unsafe-inline'`. `devCsp` là `null`; do đó không được tuyên bố dev có cùng CSP với bản đóng gói. CSP này áp dụng cho giao diện điều khiển đóng gói, không biến trang provider từ xa thành nội dung đáng tin cậy.

**Ưu điểm:** tận dụng native windowing/profile và quyền Tauri có phạm vi hẹp; giao diện vẫn dùng công cụ web thông dụng. **Giới hạn:** hành vi WebView phụ thuộc WebView2/WKWebView/WebKitGTK và hệ điều hành; native child view cần quản lý layout/lifecycle riêng; quyền `provider-eval` vẫn là một năng lực nhạy cảm cần tiếp tục review.

## 2. React, TypeScript, Vite, Node và pnpm

### Khái niệm và ứng dụng

React dùng component và hooks để tái tạo giao diện theo state; TypeScript kiểm tra kiểu trước runtime nhưng kiểu bị xóa khi biên dịch, nên không thay thế kiểm tra dữ liệu runtime. Vite cung cấp dev server/HMR và production bundler; pnpm khóa phiên bản dependency bằng manifest và lockfile.

`src/main.tsx` mount `App` dưới `React.StrictMode`, `I18nProvider` và error boundary. State giao diện hiện dùng React hooks/context; `zustand` có trong `package.json` nhưng không tìm thấy import trong `src`, nên không xem Zustand là state manager đang hoạt động. State nghiệp vụ tồn tại ở React component, các module workflow và các lớp persistence cụ thể; không có một store toàn cục duy nhất.

Project ghim `pnpm@11.0.0`, hỗ trợ Node `^22.13.0 || >=24.0.0`, React 18, TypeScript 5.7, Vite 6 và Vitest 4. Native crate yêu cầu Rust 1.94, ghim Tauri `2.13.0` và `tauri-build 2.8.0`; Tauri CLI là `2.13.0`, updater plugin là `2.14.1`. Chỉ có `pnpm-lock.yaml` được theo dõi cho project v2. `pnpm install --frozen-lockfile` buộc manifest khớp lockfile, phù hợp CI; khi lệch, install phải dừng thay vì âm thầm cập nhật dependency.

### Pipeline

`tauri.conf.json` gọi `pnpm build:injected && pnpm dev` khi chạy dev và `pnpm build:injected && pnpm build` khi build. `build:injected` dùng esbuild tạo bootstrap/engine JavaScript từ TypeScript để Rust có thể đưa script đã đóng gói vào child WebView. `pnpm build` chỉ build frontend Vite, không phải build bộ cài native.

Lệnh tham khảo: `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint`, `pnpm build:injected`, `pnpm build`, `pnpm tauri:dev`. Cấu hình Vite đặt port `1420`, `strictPort: true`, và bỏ qua thư mục build Rust khi watch.

**Ưu điểm:** lockfile tái lập dependency; TypeScript bắt được một lớp sai hợp đồng; chia riêng frontend/native giúp phát triển nhanh. **Giới hạn:** typecheck không xác minh DOM trang bên thứ ba; `vite build` không chứng minh app Tauri khởi chạy; phiên bản dependency khai báo không chứng minh package được dùng trong mọi source path.

Tham chiếu: [`package.json`](../multi-ai-chat-desktop[RELEASE]/package.json#L1-L60), [`vite.config.ts`](../multi-ai-chat-desktop[RELEASE]/vite.config.ts#L1-L19), [`src/main.tsx`](../multi-ai-chat-desktop[RELEASE]/src/main.tsx#L1-L17), [`src-tauri/build.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/build.rs#L1-L35).

## 3. Tích hợp provider bằng WebView và adapter DOM

### Khái niệm và nguyên lý

Thay vì gọi API model bằng API key, MultiAIChat mở website của provider trong WebView có profile riêng và thao tác trên DOM của trang đã đăng nhập. Adapter là dữ liệu mô tả URL, selector cho composer/nút gửi/phản hồi, detector đăng nhập/đang trả lời, strategy nhập/gửi và timing. Engine JavaScript được đóng gói trong ứng dụng; adapter không phải mã JavaScript tùy ý.

### Cách triển khai

- `adapters/schema.json` giới hạn các trường và enum; `scripts/check-adapters.mjs` kiểm tra cấu trúc, provider và một số giá trị seed được kỳ vọng.
- `injected/engine.ts` tìm các selector theo thứ tự, nhập nội dung bằng strategy phù hợp (ví dụ ProseMirror/Quill), kích hoạt nút gửi/Enter, đọc status và theo dõi thay đổi DOM bằng `MutationObserver`/poll fallback. Selector cần điều chỉnh khi provider đổi markup.
- `injected/responseSerializer.ts` chuyển DOM kết quả sang text/Markdown, có xử lý danh sách, bảng, block code, link và công thức. Bản đọc DOM cuối là nguồn ưu tiên; cache streaming chỉ là fallback khi node phản hồi biến mất.
- Rust tải adapter JSON qua HTTPS lúc khởi động và làm mới định kỳ 6 giờ; trước khi áp dụng, kiểm tra schema/version/provider, giới hạn kích thước, URL app/login/match/SSO không được vượt phạm vi adapter đã đóng gói. Cache cục bộ cho phép dùng adapter đã lưu khi mạng lỗi. Selector/strategy/timing có thể thay đổi; binary engine không được tải lại.

### Timeline cập nhật adapter, fail-closed

| Thứ tự | Bước | Điều kiện áp dụng / fallback |
|---|---|---|
| 1 | Nạp adapter bundled trong binary; khi refresh, thử hydrate file cache từ app data. | Cache chỉ được dùng nếu parse được, schema hợp lệ, provider khớp và URL scope vẫn nằm trong bundled scope. |
| 2 | Rust tạo HTTPS request với timeout 30 giây; response bị giới hạn 64 KiB trước khi parse. | HTTP/network/size error không xóa adapter đang dùng; refresh định kỳ chạy best-effort. |
| 3 | Deserialize JSON và validate schema v1/v2, selector/strategy/timing/URL, identity provider và adapter version. | Adapter sai định dạng, sai provider hoặc mở rộng app/login/match/SSO URL bị từ chối. |
| 4 | Chỉ khi version được chấp nhận, ghi cache bằng atomic replace, cập nhật override trong process rồi push cấu hình mới vào engine đang mở. | Không tải JavaScript engine từ nguồn ngoài; phần có thể cập nhật là dữ liệu adapter đã qua validator. |
| 5 | Phát `adapter://notice` cho UI về cập nhật hoặc lỗi. | Khi lỗi, engine/bundled/cache hợp lệ hiện tại được giữ; notice không chứng minh selector mới hoạt động trên trang thật. |

Refresh tự động gọi một lượt lúc startup rồi mỗi 6 giờ; các provider được tuần tự hóa bằng refresh lock. URL nguồn mặc định hiện là raw GitHub của `TED-H-com/multi-ai-chat-desktop`, không phải thư mục source của DevForge. Việc dùng HTTPS, kích thước giới hạn và URL-scope validation giảm bề mặt rủi ro nhưng adapter JSON không có chữ ký độc lập; nếu upstream bị chiếm quyền, attacker vẫn có thể thay selector/strategy trong host scope đã được cho phép.

### Trạng thái và giới hạn

Có 13 provider trong `shared/constants.ts` và schema adapter; chỉ một phần được bật mặc định. Số lượng provider trong registry không phải bằng chứng đăng nhập hoặc gửi/nhận đã hoạt động. [`docs/COMPATIBILITY.md`](../multi-ai-chat-desktop[RELEASE]/docs/COMPATIBILITY.md) phân biệt kiểm thử selector, kiểm thử tổng hợp và trải nghiệm trực tiếp theo provider/nền tảng; các adapter mới có thể chỉ là cấu hình ban đầu, chưa xác minh.

Trang provider là nội dung từ xa không đáng tin cậy; DOM selector dễ hỏng khi provider đổi giao diện. Người dùng phải tự xác thực và tuân theo giới hạn/quy định của provider. Ứng dụng không tự động vượt paywall, login, rate limit hay challenge; challenge được nhận diện/chặn thay vì bypass.

Nguồn: [`adapters/schema.json`](../multi-ai-chat-desktop[RELEASE]/adapters/schema.json#L1-L154), [`scripts/check-adapters.mjs`](../multi-ai-chat-desktop[RELEASE]/scripts/check-adapters.mjs#L1-L32), [`src-tauri/src/adapters.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/adapters.rs#L71-L74), [`src-tauri/src/adapters.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/adapters.rs#L252-L313), [`src-tauri/src/adapters.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/adapters.rs#L616-L643), [`src-tauri/src/adapters.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/adapters.rs#L662-L728), [`src-tauri/src/lib.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/lib.rs#L19-L24), [`injected/engine.ts`](../multi-ai-chat-desktop[RELEASE]/injected/engine.ts#L630-L642), [`injected/responseSerializer.ts`](../multi-ai-chat-desktop[RELEASE]/injected/responseSerializer.ts#L29-L76).

## 4. Bridge: tín hiệu tiêu đề và callback pull

### Nguyên lý

Trang provider không có quyền gọi trực tiếp command Tauri. Bootstrap trong trang gửi tín hiệu nhỏ bằng frame được mã hóa vào `document.title`; Rust nhận title callback, xác thực cấu trúc/sequence/action rồi emit event tới `main`. Kênh title chỉ chấp nhận `STATUS_REPORT`, không dùng để chuyển nội dung hội thoại lớn.

Nội dung lớn nằm trong outbox của bridge JavaScript. Control pane gọi `provider_eval_with_callback` để `peekOutbox()`, kiểm tra `bootId`/message id (`mid`), phát message đúng thứ tự rồi ACK high-water mark bằng `ackBulk()`. Khi pull thất bại, frontend thử lại một lần sau 1 giây; lỗi tiếp tục được đánh dấu degraded. `bootId`, `seq`, epoch và dedupe bảo vệ khỏi callback cũ khi trang reload.

### Vận hành và giới hạn

`startBridgePull()` đăng ký một subscription có reference count; poll 500 ms chỉ chạy khi đang chờ phản hồi hoặc có dữ liệu bulk. Frame title có prefix codec `MAC1` và giới hạn 900 ký tự; batch pull tối đa 1 MiB, còn outbox tối đa 10 MiB. Nếu một entry đơn vượt giới hạn batch, payload có thể bị rút gọn và đánh dấu `truncated`; khi outbox tràn, bridge bỏ chunk trước, và nếu không còn chunk để bỏ thì đánh dấu degraded. Watchdog 5 giây sau tín hiệu DONE có thể thử pull lần cuối rồi phát lỗi bridge degraded nếu không lấy được dữ liệu.

Không có WebSocket/local server giữa provider và control pane; transport là Tauri IPC do host điều khiển. Cơ chế này tránh phụ thuộc CORS/CSP của trang provider, nhưng vẫn phụ thuộc callback WebView và vòng đời document. [`bridge.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/bridge.rs#L10-L86), [`src/bridge/pull.ts`](../multi-ai-chat-desktop[RELEASE]/src/bridge/pull.ts#L6-L92), [`src/bridge/pull.ts`](../multi-ai-chat-desktop[RELEASE]/src/bridge/pull.ts#L163-L215), [`src/bridge/pull.ts`](../multi-ai-chat-desktop[RELEASE]/src/bridge/pull.ts#L277-L301), [`injected/bootstrap.ts`](../multi-ai-chat-desktop[RELEASE]/injected/bootstrap.ts#L25-L95) là nguồn cho giới hạn, codec, ACK và watchdog.

## 5. Workflow graph, timeout, retry và replay

### Điều phối

Workflow khai báo role, step, prompt builder, output reference, edge, điều kiện và fan-out thay vì để từng chế độ là một chuỗi handler độc lập. `validateGraph()` kiểm tra builder/ref/loop và va chạm provider trước thực thi. Executor chọn các node sẵn sàng theo edge; node trong cùng `parallelGroup` chạy song song. Các graph hiện tại cụ thể hóa kiểu điều phối như sau:

| Graph | Pattern trong mã | Kỹ thuật và giới hạn cần hiểu |
|---|---|---|
| `Free` | Một `fanout` tạo node cho từng target, join `all`; `errorPolicy: swallow`. | Có thể trả kết quả từng provider dù một provider lỗi; kết quả không phải một hội thoại chia sẻ context giữa các provider. |
| `Consult` | Hai câu trả lời đầu ở `parallelGroup: initial`; reviewer so sánh output; summary nhận câu hỏi, hai output và review. | Reviewer chỉ chạy khi ít nhất một câu trả lời đầu không mang dấu lỗi/skip theo condition của edge; hai lượt đầu không có phụ thuộc dữ liệu lẫn nhau. |
| `Debate` | `pro → con → judge → summary`; mỗi prompt sau tham chiếu output trước. | Luồng tuần tự có dataflow tường minh, không phải bốn model cùng quan sát một bộ nhớ chung. |
| `Coding` | Planner spec → spec review → coder v1 → code review → tester analysis → coder v2 → acceptance → final coder. | “Tester” phân tích/đề xuất test trong prompt; graph này không tự chạy code do AI tạo hay thay thế test suite của repository. |
| `Roundtable` | Năm vòng, mỗi speaker nối tiếp người trước; graph được tái tạo theo số participant, mỗi output được append vào history. | Thứ tự tuần tự giúp các speaker sau nhận được lịch sử trước đó; prompt tăng theo chiều dài lịch sử. |
| `Brainstorm` | Số vòng lấy từ `BRAINSTORM_ROUND_COUNT`; thứ tự speaker xoay qua các vòng, output được tích lũy vào history và speaker cuối tổng hợp. | Prompt gọi lịch sử trước là nội dung không đáng tin cậy; đây là hướng dẫn prompt cho model, không phải sandbox hay cơ chế chống prompt injection có thể bảo đảm.

Trong tất cả pattern, output model được chuyển thành văn bản prompt ở bước sau. Validator điều khiển cấu trúc graph và tham chiếu dữ liệu, không kiểm chứng sự thật của nội dung AI.

Preflight kiểm tra role có provider đang hoạt động và trạng thái provider có thể gửi, đồng thời có thể từ chối các role bị gán trùng. Free có error policy bỏ qua lỗi riêng provider; graph tuần tự thường dừng và cleanup các bước đang chạy. Brainstorm bật flow phục hồi provider error đặc biệt.

Human checkpoint dùng waiter theo `nodeId`, phát draft ra UI, rồi chờ một trong ba quyết định `confirm`, `native-edit` hoặc `skip`. Abort workflow và bridge `CANCEL_WORKFLOW` reject checkpoint đang chờ để graph không treo sau khi người dùng hủy.

### Timeout và phục hồi

`waitForResponse.ts` timeout theo hai giới hạn: 10 phút không có hoạt động provider và 60 phút tuyệt đối cho một lượt; tín hiệu thinking/chunk làm mới đồng hồ không hoạt động nhưng không vượt giới hạn tuyệt đối. `runStep()` chỉ retry một lần đối với nhóm send rejection có thể phục hồi (đợi 1.5 giây). Timeout hoặc lỗi provider sau đó mở lựa chọn Retry/Skip/Cancel; Retry dừng provider và reset pull state, Skip ghi dấu bỏ qua, Cancel abort và dọn waiter. Thứ tự action theo request ID để dialog cũ không điều khiển nhầm bước mới.

`runWorkflow()` trả `{ok:true}` cả sau khi bắt lỗi thực thi và emit system error; do đó không nên diễn giải `ok` đơn lẻ là mọi bước thành công. Hãy xem workflow status/error event và trạng thái trên UI. Preflight failure là kết quả `{ok:false, preflight}` riêng.

### Snapshot, replay và checkpoint

Executor ghi snapshot trong bộ nhớ: graph/version, provider role map, adapter versions, prompt/output references và human edits. Chỉ ghi snapshot xuống tệp khi bật `snapshotPersistence`; mặc định là `false`. Các mức redaction: `metadata-only`, `hashes`, `prompt-text`, `full-local`. `full-local` giữ văn bản prompt/output ở máy cục bộ; nội dung không được mã hóa bởi lớp redaction. Tệp snapshot được giới hạn tối đa 50.

Replay kiểm tra JSON/schema, graph ID/version, dữ liệu khả dụng và preflight; replay không phải ghi hình trình duyệt, cũng không đảm bảo kết quả model lặp lại giống hệt. Session checkpoint khác snapshot: nó ghi graph/version, SHA-256 câu hỏi, step index, timestamps và pending checkpoint node để thông báo gián đoạn; không chứa transcript và không tự động tiếp tục lại workflow từ provider.

Nguồn: [`src/workflow/index.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/index.ts#L45-L121), [`src/workflow/graph/freeGraph.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/freeGraph.ts#L3-L29), [`consultGraph.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/consultGraph.ts#L17-L118), [`debateGraph.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/debateGraph.ts#L4-L85), [`codingGraph.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/codingGraph.ts#L4-L163), [`roundtableGraph.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/roundtableGraph.ts#L5-L100), [`brainstormGraph.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/brainstormGraph.ts#L5-L105), [`shared/constants.ts`](../multi-ai-chat-desktop[RELEASE]/shared/constants.ts#L251-L283), [`src/workflow/graph/validator.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/validator.ts#L44-L68), [`src/workflow/graph/executor.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/graph/executor.ts#L87-L157), [`src/workflow/sendAndWait.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/sendAndWait.ts#L14-L34), [`src/workflow/waitForResponse.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/waitForResponse.ts#L6-L10), [`src/workflow/snapshot/persistence.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/snapshot/persistence.ts#L7-L24), [`src/workflow/snapshot/redact.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/snapshot/redact.ts#L13-L72), [`src/workflow/snapshot/replay.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/snapshot/replay.ts#L65-L111), [`src/workflow/sessionCheckpoint.ts`](../multi-ai-chat-desktop[RELEASE]/src/workflow/sessionCheckpoint.ts#L6-L69), [`src-tauri/src/snapshots.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/snapshots.rs#L8-L90).

## 6. State, persistence và dữ liệu riêng tư

| Dữ liệu | Nơi lưu/cách xử lý | Lưu ý |
|---|---|---|
| Cài đặt | `settings.json` trong app data; Rust normalize giá trị và ghi atomically qua tệp tạm + replace | Bao gồm language, provider enable/standby, layout và snapshot preference; không phải credential vault |
| Hội thoại | `window.localStorage`, khóa `multi-ai-chat:conversation-sessions:v1`; lưu nội dung user và AI, tối đa 30 phiên | Không mã hóa ở lớp ứng dụng; quota có thể loại phiên cũ nhất; xóa/đổi máy cần xử lý dữ liệu cục bộ riêng |
| Cookie/profile provider | Tauri/WebView user-data folder riêng theo provider | Chứa session đăng nhập và dữ liệu site; không commit/đính kèm debug bundle |
| Snapshot workflow | Tệp trong app data, opt-in, redaction tier lựa chọn; tối đa 50 | `full-local` có prompt/response; redaction không đồng nghĩa encryption |
| Session checkpoint | Một JSON trong app data, hash câu hỏi và metadata tiến trình | Không phải bản sao hội thoại hoặc công cụ resume đầy đủ |
| Event log/debug bundle | Event log trong bộ nhớ, cap 2.000; debug bundle chỉ gồm trường cấu hình allowlist, provider status và log đã sanitize | Không phải telemetry server; vẫn nên kiểm tra file trước khi chia sẻ |

`SECURITY.md` ghi rõ không có backend tài khoản hay máy chủ hội thoại. Network vẫn được dùng để tải trang provider, cập nhật adapter và kiểm tra updater; báo cáo lỗi adapter mở issue GitHub sau khi người dùng xem preview. Các nhật ký không cần nội dung hội thoại để làm chẩn đoán và module event log loại bỏ các key nhạy cảm thường gặp, nhưng không nên coi việc lọc là cam kết rằng mọi dữ liệu tùy biến đều vô hại.

Nguồn: [`src/ui/conversationSessions.ts`](../multi-ai-chat-desktop[RELEASE]/src/ui/conversationSessions.ts#L4-L35), [`src/ui/conversationSessions.ts`](../multi-ai-chat-desktop[RELEASE]/src/ui/conversationSessions.ts#L262-L325), [`src/App.tsx`](../multi-ai-chat-desktop[RELEASE]/src/App.tsx#L590-L622), [`src-tauri/src/settings.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/settings.rs#L48-L84), [`src-tauri/src/settings.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/settings.rs#L400-L437), [`src-tauri/src/session_checkpoint.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/session_checkpoint.rs#L5-L64), [`src/diagnostics/eventLog.ts`](../multi-ai-chat-desktop[RELEASE]/src/diagnostics/eventLog.ts#L12-L85), [`src/diagnostics/debugBundle.ts`](../multi-ai-chat-desktop[RELEASE]/src/diagnostics/debugBundle.ts#L12-L80), [`src/diagnostics/debugBundle.ts`](../multi-ai-chat-desktop[RELEASE]/src/diagnostics/debugBundle.ts#L88-L97), [`SECURITY.md`](../multi-ai-chat-desktop[RELEASE]/SECURITY.md#L28-L38).

## 7. Kiểm thử và bảo đảm chất lượng

### Lệnh và phạm vi

`pnpm verify` chạy theo [`scripts/verify.mjs`](../multi-ai-chat-desktop[RELEASE]/scripts/verify.mjs#L5-L20):

1. `pnpm build:injected`
2. `pnpm typecheck` (`tsc --noEmit`)
3. `pnpm lint` (`eslint .`)
4. `node scripts/check-adapters.mjs`
5. `pnpm build` (Vite frontend)
6. `pnpm test:unit`, `pnpm agent:verify`, `pnpm qa:verify`, rồi `pnpm test:integration`

`test:unit` bỏ qua `src/__tests__/e2e/**`; `test:integration` chạy thư mục này. Dù tên thư mục là `e2e`, các ví dụ đã kiểm tra dùng Vitest, mocked `host`/`runStep`, static rendering và dữ liệu tổng hợp; chúng không đăng nhập provider hoặc điều khiển WebView thật. Rust dùng `cargo test --manifest-path src-tauri/Cargo.toml --lib`; Clippy dùng `cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings`. `cargo fmt -- --check` được nêu trong quy trình phát hành nhưng không nằm trong `pnpm verify` hoặc workflow root đã khảo sát.

Lệnh kiểm tra native trên máy dev: `pnpm tauri:dev`. Đây là bước khác với `pnpm build`: nó cần Rust/native dependencies và có thể mở cửa sổ desktop. Không lệnh nào phía trên tự kiểm chứng toàn bộ provider trên tài khoản thật.

### QA statuses và desktop smoke

Root [`headless-qa.yml`](../../../.github/workflows/headless-qa.yml) đặt `PROJECT_PATH` là `projects/software-factory/multi-ai-chat-desktop[DEV]`, không phải project v2. Workflow này có job scope, adapter, frontend, Rust/Clippy matrix và desktop smoke Windows; smoke chờ marker READY của control pane, không phải test nhìn giao diện hoặc login/send/receive provider. Report root chuyển job success/failure/other thành `PASS`/`FAIL`/`SKIPPED` và ghi `UNVERIFIED` riêng cho live provider, updater trên thiết bị.

#### Trigger và phạm vi của workflow gốc hiện tại

| Trigger | Chế độ được gửi | Hệ quả |
|---|---|---|
| PR | `affected` cùng `base_sha` của base PR | Job `scope` phân loại thay đổi trong project `[DEV]`; chạy adapter/frontend/Rust/smoke theo nhóm bị ảnh hưởng. |
| Push lên `main` | `affected`, nhưng không truyền `base_sha` | Workflow con xem thiếu base SHA là full QA; không phải scope diff tối ưu. |
| `workflow_dispatch` | Người vận hành chọn `affected` hoặc `full` (mặc định `full`); base SHA tùy chọn | Không có SHA nghĩa là chạy full. `desktop-smoke` hiện phụ thuộc full/app-affected và frontend thành công; không có input opt-in riêng như pipeline QA lịch sử. |
| Release v2 tag | Không gọi workflow Headless QA này | Root [`multi-ai-chat-release.yml`](../../../.github/workflows/multi-ai-chat-release.yml#L17-L50) kiểm tra v2 riêng; không được dùng report của `[DEV]` làm bằng chứng test release v2. |

Workflow gốc hiện cấp `contents: read`, checkout với `persist-credentials: false`, cài dependency theo lockfile; frontend chạy `pnpm verify`, còn Rust matrix chạy `pnpm agent:verify`, `pnpm build:injected`, Rust unit tests và Clippy với `CARGO_BUILD_JOBS=2`. Job `report` ghi GitHub Step Summary dạng Markdown, không phải JSON artifact; kết quả cancel được tính `FAIL`, còn trạng thái không success/failure khác được trình bày `SKIPPED`. Job report chỉ trả lỗi khi có job `failure`/`cancelled`, nên một workflow xanh vẫn có thể chứa suite `SKIPPED`; đọc từng dòng summary thay vì chỉ nhìn badge. Report ghi riêng live provider và cài updater trên thiết bị là `UNVERIFIED`. Đây là định nghĩa của file workflow hiện tại, không phải trạng thái một lần chạy cụ thể. Xem [`headless-qa.yml`](../../../.github/workflows/headless-qa.yml#L1-L216) và [`multi-ai-chat-dev-ci.yml`](../../../.github/workflows/multi-ai-chat-dev-ci.yml#L1-L16).

Trong project v2, `scripts/qa/report.mjs` có model `PASS`, `FAIL`, `UNVERIFIED`, `SKIPPED` và kiểm tra reason/required. Tuy nhiên `package.json` chỉ đăng ký `qa:verify` để chạy Node tests; không có script báo cáo này trong workflow root v2. Test báo cáo xác minh cách phân loại dữ liệu tổng hợp, không xác minh đã chạy security scanner.

**Không thấy** job root chạy CodeQL, `pnpm audit`, `cargo audit` hoặc dependency review cho project v2. `.github/dependabot.yml` và `.github/workflows/ci.yml` nằm lồng dưới project v2; GitHub Actions/Dependabot của monorepo chỉ nạp cấu hình ở `.github` gốc. Workflow gốc v2 chủ yếu là release-triggered; vì thế không nên gọi nó là CI pull request của mọi thay đổi v2.

Phần dưới đây tích hợp các cơ chế, lịch sử và giới hạn quan trọng từ hồ sơ [`headless-qa-system.md`](./headless-qa-system.md); tài liệu gốc được giữ làm provenance đầy đủ. Vì hồ sơ QA đó ghi repository `IamLongLou/Dev_Forge-` còn workflow hiện tại ở đây thuộc `IamLongLou/DevForge`, các kết quả lịch sử được đánh dấu riêng, không dùng thay cho CI hiện hành.

### Dòng thời gian Headless QA trong hồ sơ lịch sử

Headless QA là cách chạy phần lớn cổng kiểm tra trên GitHub-hosted runners thay vì buộc máy developer mở Tauri/WebView cho mọi lần kiểm tra. “Headless” không có nghĩa hoàn toàn không có kiểm thử desktop: hồ sơ cũ có một Windows desktop smoke opt-in. Các giai đoạn sau được ghi trong tài liệu ngày 2026-12-08; PR/run dưới đây thuộc repository tên cũ `Dev_Forge-`, không phải một lần chạy mới của DevForge hiện tại.

| Giai đoạn lịch sử | Sự kiện và kết quả được ghi trong hồ sơ | Ý nghĩa kỹ thuật |
|---|---|---|
| 1. Audit repository | Phát hiện project nằm trong monorepo; GitHub Actions chỉ tự nạp `.github/workflows` ở gốc, nên workflow lồng trong project không tạo PR gate cho repository đó. | Xác định đúng root workflow và tránh nhầm cấu hình có file với workflow thực sự chạy. |
| 2. Chốt phạm vi | Thêm workflow gốc riêng cho project; hỗ trợ `affected`/`full`, QA được gọi ở full trước build phát hành, smoke desktop chỉ bật khi cần; advisor là tư vấn chỉ đọc. | Chia rõ kiểm tra thường ngày, gate phát hành và thao tác GUI đắt hơn. |
| 3. Kiểm tra local trước CI | Hồ sơ ghi `pnpm qa:verify` 31/31, `pnpm agent:verify` 22/22, adapter check, `actionlint`, `git diff --check` đạt ở lượt chốt đó. | Bằng chứng cho helper/workflow tại thời điểm triển khai, không phải kết quả kiểm thử mới của working tree này. |
| 4. CI đầu tiên thất bại thật | Run [47954444644](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47954444644) cho biết static, frontend, integration và Rust đạt, nhưng `security`/`report` thất bại vì audit dependency. | Giữ FAIL hiển thị và điều tra dependency; không tắt audit để làm xanh. |
| 5. Sửa dependency và mở URL | Hồ sơ ghi nâng `cross-spawn`/`minimatch`, đồng bộ một số Tauri dependencies; thay `tauri-plugin-opener` bằng wrapper `external_opener` dùng crate `open`, với giới hạn scheme và unit tests. | Xử lý advisory và vẫn giữ ranh giới URL; đây là lịch sử thay đổi code, không phải bằng chứng mọi browser/OS mở URL thực tế. |
| 6. Xử lý Rust audit | Hồ sơ ghi xử lý `RUSTSEC-2026-0543` cho `chrono` bằng ngoại lệ hẹp, chỉ khi crate không có trong đồ thị build mọi target/feature; nếu đồ thị đổi thì guard làm job fail. | Ngoại lệ phụ thuộc điều kiện, không tương đương ignore tùy ý; phải rà lại khi lockfile/feature thay đổi. |
| 7. Dependency Review | Review ban đầu thiếu dependency graph; theo ghi nhận, PO bật GitHub Dependency Graph, sau đó review chạy được và GitHub bật security alerts. | Đây là cài đặt repository được ghi trong hồ sơ cũ, không chứng minh setting vẫn đang bật trong repository DevForge hiện tại. |
| 8. Smoke và lần PR cuối | Run [47965309780](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47965309780) có `desktop-smoke` SUCCESS vì cửa sổ DEV xuất hiện, nhưng toàn workflow FAIL ở `security`/`report`; PR #106 run [47973739845](https://github.com/IamLongLou/Dev_Forge-/actions/runs/47973739845) được ghi SUCCESS và PR merge ngày 2026-12-08. | Kết quả một job không thay thế kết quả workflow; smoke không gọi IPC. Tài liệu cũ ghi merge commit `b71fe989...`. |
| 9. Bằng chứng còn thiếu | Release-tag thật chưa được kích hoạt; desktop smoke bị SKIPPED trong PR cuối; IPC, provider thật, GPU/driver máy người dùng và updater install thực chưa chứng minh. | Thành công PR không có nghĩa mọi luồng runtime hoặc phát hành đã được xác nhận. |

### Luồng job, bằng chứng và giới hạn trong thiết kế QA cũ

Hồ sơ mô tả pipeline theo trình tự `changes` → `release-metadata` (khi có tag) → `static` → `frontend`/`integration`/`rust` → `security` → desktop smoke tùy chọn → QA advisor tùy điều kiện → `report`. Job `changes` chọn `affected` hoặc `full`; job này chỉ phân loại phạm vi, không kiểm tra chất lượng. Các trigger lịch sử gồm PR, push có path filter, dispatch thủ công chọn phạm vi và tùy chọn `desktop_smoke`, cùng workflow-call từ release ở chế độ `full` kèm tag. `affected` giảm job không liên quan; nó không thể đổi kết quả FAIL thành PASS.

| Job trong hồ sơ cũ | Công việc và bằng chứng dự kiến | Không chứng minh |
|---|---|---|
| `release-metadata` | So version tag với `package.json`, `tauri.conf.json`, `Cargo.toml`. | Không tạo tag, build hay publish. |
| `static` | Build injected, TypeScript, ESLint, adapter schema và Vite production build; tạo injected bundle ngắn hạn cho Rust job. | Không mở desktop hoặc xác nhận selector/provider còn tương thích. |
| `frontend` | Unit/component tests và `agent:verify`, `qa:verify`. | Không đăng nhập dịch vụ AI thật. |
| `integration` | Graph/host/session tests dùng mock và dữ liệu tổng hợp. | Không phải end-to-end qua Tauri runtime/WebView/provider network. |
| `rust` | `cargo fmt -- --check`, `cargo test --lib`, `cargo clippy --all-targets -- -D warnings` trên Windows, macOS, Ubuntu. | Không phải xác nhận app đã cài/chạy trên thiết bị người dùng. |
| `security` | `pnpm audit`, `cargo audit --deny warnings` có guard ngoại lệ Chrono, và Dependency Review khi PR đổi dependency. | Không dự đoán lỗ hổng tương lai hoặc chứng minh code an toàn tuyệt đối. |
| `desktop-smoke` | Opt-in trên runner Windows; build DEV và đợi cửa sổ có tên mong đợi xuất hiện. | Không gọi IPC, không login provider, không đo GPU/driver/độ ổn định máy local. |
| `qa-advisor` | Khi có lỗi và đủ điều kiện, nhận trạng thái job + log đã giới hạn/lọc để gợi ý hướng kiểm tra. | Không có quyền ghi/sửa code; output là giả thuyết, phải được người/agent kiểm tra rồi chạy lại test. |
| `report` | JSON artifact và GitHub summary; phân biệt status bắt buộc/tùy chọn. | Không biến trạng thái thiếu bằng chứng thành PASS. |

Workflow lịch sử có path filter, concurrency hủy run cũ cùng nhóm, timeout riêng mỗi job, pnpm/Cargo cache và ma trận Rust tối đa 2 runner song song. Artifact injected được lưu 1 ngày, log lỗi đã lọc tối đa 7 ngày; giới hạn này áp dụng cho artifact, không xóa dữ liệu trong checkout hoặc dữ liệu provider trên máy người dùng. Hồ sơ cũng ghi hai thiếu sót lúc đó: chưa đặt `maxWorkers` cho Vitest và `CARGO_BUILD_JOBS` cho Cargo; `max-parallel: 2` chỉ hạn chế runner matrix, không giới hạn tiến trình biên dịch trong runner.

### Trạng thái report trong thiết kế QA cũ

| Trạng thái | Nghĩa chính xác trong helper | Cách đọc |
|---|---|---|
| `PASS` | Job/check đã chạy thành công. | Chỉ chứng minh scope của job đó. |
| `FAIL` | Job/check đã chạy và thất bại. | Xem log đúng job, sửa nguyên nhân, chạy lại; không bỏ qua vì job khác PASS. |
| `UNVERIFIED` | Check bắt buộc bị skip/cancel/không rõ kết quả, hoặc đề xuất advisor chưa được kiểm chứng. | Thiếu evidence, không được coi là PASS. |
| `SKIPPED` | Check không bắt buộc trong scope này và có lý do. | Không lỗi nhưng cũng không chứng minh hành vi. Chạy full/opt-in nếu cần evidence. |

Quy tắc tổng hợp trong `scripts/qa/report.mjs` của hồ sơ cũ: bất kỳ FAIL nào làm tổng thể FAIL; không có FAIL nhưng check bắt buộc chưa PASS thì UNVERIFIED; PASS chỉ khi mọi check bắt buộc PASS; không có check bắt buộc thì tổng thể SKIPPED. Khi desktop smoke được yêu cầu, IPC có thể được giữ UNVERIFIED dù startup smoke PASS, vì smoke không gọi command Tauri. Đây là khác biệt quan trọng giữa kết quả job và mức độ bao phủ.

### Quyền, log và cách vận hành được ghi nhận

Hồ sơ cũ mô tả QA workflow mặc định chỉ đọc (`contents: read`, PR dùng `pull-requests: read`), checkout `persist-credentials: false`, Actions pin SHA, không đưa cookie/profile/transcript/API key vào test/artifact. Log lỗi được giới hạn dòng/ký tự và lọc một số mẫu token/secret/private key trước upload; đó là giảm rủi ro chứ không bảo đảm nhận diện mọi bí mật. Advisor chỉ chạy trên lỗi, không chạy cho PR fork nếu thiếu secret, cần `COPILOT_GITHUB_TOKEN`, và không tự sửa hoặc chạy lại. Release giữ riêng secret ký và quyền ghi artifact.

Theo hướng dẫn cũ, developer có thể mở Actions để kiểm tra report, dùng `affected` cho thay đổi thường ngày, chọn `full` trước mốc quan trọng, chỉ bật `desktop_smoke` khi cần startup evidence; khi lỗi thì đọc log/artifact đã lọc, không chia sẻ dữ liệu nhạy cảm, coi advisor là giả thuyết. Runner cloud tiết kiệm CPU/RAM local cho các job đó nhưng chịu quota/billing GitHub; IDE, app local và trình duyệt xem Actions vẫn chạy trên máy người dùng. Không dùng tag phát hành thật để thử workflow nếu chưa được phê duyệt và chưa chuẩn bị dọn Draft/tag.

### Đối chiếu Headless QA hiện hành trong DevForge

Phần lịch sử phía trên được tích hợp từ tài liệu cũ, nhưng **không mô tả đúng toàn bộ workflow gốc hiện tại**:

- [`headless-qa.yml`](../../../.github/workflows/headless-qa.yml#L1-L48) hiện chạy cho `workflow_dispatch`/`workflow_call` và đặt `PROJECT_PATH` là `projects/software-factory/multi-ai-chat-desktop[DEV]`. Nó có adapter, frontend, Rust/Clippy matrix (Windows/macOS/Ubuntu, `CARGO_BUILD_JOBS=2`), Windows startup smoke và report; không có job `security`, `Dependency Review` hay `qa-advisor` như pipeline lịch sử. Workflow gọi `pnpm verify` nhưng không truyền giới hạn Vitest worker tường minh.
- [`multi-ai-chat-dev-ci.yml`](../../../.github/workflows/multi-ai-chat-dev-ci.yml#L1-L16) gọi Headless QA cho PR và push `main`, chế độ `affected`; trên push không có base SHA nên workflow con chạy full theo điều kiện của nó.
- V2 có `.github/workflows/ci.yml` và `.github/dependabot.yml` lồng trong project; GitHub không nạp chúng như cấu hình gốc của monorepo. V2 release workflow ở gốc là [`multi-ai-chat-release.yml`](../../../.github/workflows/multi-ai-chat-release.yml#L1-L18): tag trigger, `pnpm verify`, Rust tests/Clippy trong build matrix; không thấy security/dependency-review job trong workflow này.
- V2 `scripts/qa/report.mjs` vẫn hiện thực model bốn trạng thái và có unit tests, nhưng `package.json` chỉ đưa `qa:verify` vào lệnh verify; không có bằng chứng hiện tại rằng report/advisor workflow lịch sử đang chạy trong DevForge.

Vì vậy, run PR #106 và các kết quả `pnpm audit`/Cargo audit/Dependency Review ở repository `Dev_Forge-` cần được xem là **bằng chứng lịch sử được tài liệu cũ ghi lại**, không phải trạng thái CI hiện tại hay xác nhận scanner đang chạy hôm nay. Xem [`headless-qa-system.md`](./headless-qa-system.md#L1-L15) để giữ provenance và lịch sử đầy đủ.

## 8. CI, build và phát hành

Workflow phát hành ở [`multi-ai-chat-release.yml`](../../../.github/workflows/multi-ai-chat-release.yml#L1-L18) chỉ chạy verify/build khi đẩy tag `multi-ai-chat-desktop-v*`; job verify chạy `pnpm verify`, còn matrix build chạy Rust tests/Clippy trước khi đóng gói. Matrix gồm Windows, macOS Apple Silicon, macOS Intel và Linux; `max-parallel: 1` chạy lần lượt để hạn chế tài nguyên. Quy trình cụ thể:

```mermaid
flowchart LR
  TAG[Push version tag] --> VERIFY[Install frozen deps + pnpm verify]
  VERIFY --> MATRIX[OS build matrix + Rust tests/Clippy]
  MATRIX --> SIGN[Require updater signing secret]
  SIGN --> DRAFT[Build signed bundles + latest.json + Draft Release]
  DRAFT --> REVIEW[Maintainer reviews installers/signatures]
  REVIEW --> PUBLISH[Manual Publish release]
  PUBLISH --> EVENT[release.published event]
  EVENT --> MANIFEST[Copy latest.json to updater manifest tag]
  MANIFEST --> APP[Installed app checks feed at startup]
```

Tag được parse và validate thành version rồi workflow inject vào `package.json`, `tauri.conf.json`, `[package].version` trong `Cargo.toml` trên runner; các sửa này là workspace của CI, không sửa tag source. Thiếu `TAURI_SIGNING_PRIVATE_KEY` thì bước build fail trước khi đóng gói. Build sinh NSIS `.exe` + updater signature, Windows portable ZIP (cập nhật thủ công), macOS `.dmg`/`.app.tar.gz`/`.sig`, Linux `.AppImage`, và `latest.json`; macOS artifact được mount/kiểm chữ ký app. Tag chỉ tạo Draft; job `publish-updater-manifest` chỉ chạy sau sự kiện `release.published` để tải `latest.json` từ tag version và cập nhật release manifest `multi-ai-chat-desktop-updates`. Việc này tách gate đọc/kiểm thử khỏi job build có quyền `contents: write` và secret ký. Chi tiết ở [`multi-ai-chat-release.yml`](../../../.github/workflows/multi-ai-chat-release.yml#L17-L175) và [`multi-ai-chat-release.yml`](../../../.github/workflows/multi-ai-chat-release.yml#L224-L256).

`tauri.conf.json` cấu hình bundle NSIS, DMG và AppImage, bật `createUpdaterArtifacts`, dùng download bootstrapper cho WebView2 trên Windows và signing identity ad-hoc trên macOS. Workflow kiểm tra chữ ký app trong DMG; điều này không tương đương Developer ID/notarization. `scripts/pack-portable.mjs` đóng gói Windows ZIP có marker `PORTABLE`; gói portable cập nhật thủ công và cần WebView2 Evergreen Runtime.

Updater đã đăng ký endpoint GitHub và public key; UI kiểm tra lúc khởi động, báo trạng thái/download progress, cài rồi relaunch. Private key chỉ nằm trong local ignored file và GitHub Actions Secret. Chữ ký bắt buộc xác minh artifact, nhưng endpoint JSON vẫn có version/URL metadata; Tauri CLI 2.12 giới thiệu `requireSignedVersion` để đối chiếu version thông báo với trusted comment được ký. Project ghim CLI 2.13.0 và plugin updater 2.14.1, nhưng `tauri.conf.json` hiện không khai báo `requireSignedVersion` tường minh; cần maintainer xác minh schema/default và bật policy phù hợp trước khi tuyên bố metadata version được ràng buộc bằng chữ ký. Chữ ký updater cũng không xác nhận danh tính nhà phát hành hệ điều hành.

**Không suy diễn thành công từ workflow tồn tại.** `PROJECT_STATE.md` ghi bằng chứng release build `1.9.9-beta.2` và GitHub run lịch sử; không phải bằng chứng cho candidate `beta.5`. Ma trận tương thích ghi Windows x64 có bằng chứng sử dụng, macOS Apple Silicon mới xác minh một phần và Linux chủ yếu là CI tại lần ghi tương ứng. Hãy đọc trạng thái theo ngày trong [`docs/COMPATIBILITY.md`](../multi-ai-chat-desktop[RELEASE]/docs/COMPATIBILITY.md) và kiểm tra run/release mới nhất trước khi phát hành.

## 9. Agent lifecycle, Skills và sử dụng CI/cloud

Project cung cấp `pnpm agent:doctor`, `agent:audit`, `agent:launch`, `agent:status`, `agent:stop`, `agent:verify`. Doctor chỉ kiểm tra prerequisite và không cài toolchain. Launch hỗ trợ `--dry-run`/`--wait`, lock trạng thái runtime, có thể chạy `pnpm install --frozen-lockfile` khi thiếu `node_modules`, ghi log/receipt vào `.agent-runtime`; stop xác minh danh tính tiến trình trước khi dừng và từ chối trạng thái/tiến trình không xác định. Audit mặc định chỉ đọc; `--write` ghi receipt. Đây là guardrails cho lifecycle script, không phải sandbox cô lập repository hoặc lệnh AI.

Source development lane yêu cầu Node `^22.13.0 || >=24.0.0`, pnpm/Corepack, stable Rust và graphical session. Windows cần Visual Studio C++ Build Tools cùng WebView2; macOS cần Xcode Command Line Tools; Linux cần WebKitGTK 4.1 development libraries, `pkg-config` và X11/Wayland session. Đây là điều kiện cho chạy từ source, không phải điều kiện cài release app; lifecycle scripts chỉ báo thiếu và dừng, không cài system tools.

#### Timeline an toàn cho source launch

| Thứ tự | Lệnh/điểm kiểm tra | Điều cần biết |
|---|---|---|
| 1 | `node scripts/agent/audit.mjs --phase before --write --json` | Ghi receipt cục bộ trước thao tác; không upload tự động. |
| 2 | `pnpm agent:doctor --json` | Kiểm tra Node/pnpm/Rust và prerequisite native; thiếu tool thì báo chính xác rồi dừng, không cài host toolchain. |
| 3 | `node scripts/agent/launch.mjs --dry-run --json` (nếu cần) | Báo kế hoạch/prerequisite, không tạo hoặc sửa runtime state. |
| 4 | `node scripts/agent/launch.mjs --wait --timeout-ms 600000 --json` | Dùng lock chống hai lần launch; có thể cài locked Node dependencies vào project, build injected assets và chạy Tauri dev với identity riêng, updater bị tắt. `accepted`/PID không đồng nghĩa giao diện sẵn sàng. |
| 5 | Kiểm tra `ready` và marker `[MAC_AGENT] READY control-pane` của đúng launch segment | Chỉ marker mới trong log hiện tại chứng minh React control pane đã mount; không chứng minh cửa sổ foreground hay provider đăng nhập. |
| 6 | `node scripts/agent/status.mjs --json`, sau đó `node scripts/agent/audit.mjs --phase after --write --json` | Đọc trạng thái/receipt và so side effects khai báo; đây không phải hash đệ quy hay inventory toàn OS. |
| 7 | `node scripts/agent/stop.mjs --json` chỉ khi được yêu cầu | Chỉ kết thúc process tree xác minh được là của runner/repository này; trạng thái sai/foreign process bị từ chối. |

| Runtime state | Nghĩa | Hệ quả khi đọc kết quả |
|---|---|---|
| `not_started` | Chưa có launcher state | Chưa yêu cầu app chạy. |
| `building` | Launcher đúng identity còn sống, nhưng chưa có marker READY | Không báo app ready. |
| `ready` | Marker hiện tại đã được phát và process còn sống | Control pane ready theo contract, không chứng minh UI được nhìn thấy hay provider hoạt động. |
| `failed` / `exited` | Build/runtime lỗi hoặc process đã dừng | Xem log đúng launch; không tái sử dụng trạng thái cũ như success. |
| `invalid_state` / `foreign_process` | JSON/identity/PID/log sai contract hoặc PID không còn thuộc runner | Fail closed; không kill process hoặc xóa trạng thái tùy tiện. |

Lệnh tuân thủ exit code `0` success, `1` prerequisite/runtime/operation failure, `2` usage/contract lỗi, `3` timeout chờ READY. Source launch thực thi dependency lifecycle scripts và Rust build scripts/procedural macros từ checkout, nên phải review source trước khi chạy. Các side effects khai báo gồm `node_modules/`, `src-tauri/gen/injected/`, `src-tauri/target/`, `.agent-runtime/` và user caches pnpm/Cargo; provider profile chỉ được tạo khi app mở provider. Contract chủ ý **không có Docker lane**: app cần desktop session, native WebView và local profile; container không tự cung cấp các thành phần đó.

`.agents/skills` là nguồn canonical, `.junie/skills` là mirror Junie; `pnpm skills:sync-junie` đồng bộ các skill đích. `AGENTS.md`, `.junie/guidelines.md` và README skill hướng dẫn cách phát hiện/chọn skill; tài liệu hướng dẫn không thể bắt mọi client AI tự động nạp skill hay thực thi được lệnh slash/MCP không có trong runtime.

GitHub-hosted runners cung cấp máy Windows/macOS/Linux cho build/test matrix và giúp không cần cài mọi toolchain nền tảng trên một máy local. Đây là offload cho kiểm tra/đóng gói; ứng dụng và thao tác provider vẫn chạy trên máy người dùng. Contract source-release chủ ý không có Docker lane; không thấy cloud runtime xử lý hội thoại, remote desktop agent hay dịch vụ thực thi lệnh từ xa được triển khai trong project v2. Chạy app local vẫn cần Node/pnpm, Rust và native prerequisites phù hợp.

Nguồn: [`package.json`](../multi-ai-chat-desktop[RELEASE]/package.json#L10-L30), [`agent-release.json`](../multi-ai-chat-desktop[RELEASE]/agent-release.json#L20-L48), [`agent-release.json`](../multi-ai-chat-desktop[RELEASE]/agent-release.json#L81-L147), [`docs/AGENT-READY-SOURCE-RELEASE.md`](../multi-ai-chat-desktop[RELEASE]/docs/AGENT-READY-SOURCE-RELEASE.md#L34-L44), [`docs/AGENT-READY-SOURCE-RELEASE.md`](../multi-ai-chat-desktop[RELEASE]/docs/AGENT-READY-SOURCE-RELEASE.md#L71-L138), [`scripts/agent/doctor.mjs`](../multi-ai-chat-desktop[RELEASE]/scripts/agent/doctor.mjs#L20-L39), [`scripts/agent/audit.mjs`](../multi-ai-chat-desktop[RELEASE]/scripts/agent/audit.mjs#L24-L69), [`scripts/agent/launch.mjs`](../multi-ai-chat-desktop[RELEASE]/scripts/agent/launch.mjs#L40-L111), [`scripts/agent/stop.mjs`](../multi-ai-chat-desktop[RELEASE]/scripts/agent/stop.mjs#L23-L62), [`docs/agent-skills/README.md`](../multi-ai-chat-desktop[RELEASE]/docs/agent-skills/README.md#L1-L23), [`AGENTS.md`](../multi-ai-chat-desktop[RELEASE]/AGENTS.md#L1-L7).

## 10. Bảo mật và ranh giới tin cậy

1. **Control vs provider:** chỉ `main` nhận capability; provider pages là origin từ xa và không có command/file/shell quyền Tauri. Các command Rust tiếp tục xác minh calling webview. Lệnh mở URL từ Settings chỉ nhận HTTPS; đường điều hướng provider ngoài scope chỉ có thể mở HTTP/HTTPS bằng browser hệ thống; provider navigation/SSO vẫn so với scope được đóng gói.
2. **DOM injection:** engine thao tác trên DOM trang provider để nhập prompt và đọc phản hồi; do chạy cùng document, thay đổi DOM/provider có thể làm hỏng adapter và trang có thể thay đổi bất ngờ. Challenge được nhận biết và chặn; app không giả mạo hoặc vượt cơ chế bảo vệ.
3. **CSP:** production CSP giới hạn nguồn kết nối/ảnh theo cấu hình; `style-src 'unsafe-inline'` là ngoại lệ hiện có. Dev CSP tắt. CSP của control pane không lọc script riêng của website provider.
4. **Dữ liệu:** hội thoại localStorage và profile chứa thông tin riêng tư; snapshot `full-local` giữ văn bản. Debug bundle/export là thao tác chủ động của người dùng, nhưng cần rà soát trước khi gửi ra ngoài. Không commit profile/cookie/transcript/API key.
5. **Adapter update:** JSON tải qua HTTPS được validate schema/version và không được mở rộng URL scope; không thấy chữ ký riêng cho file adapter. HTTPS và schema validation giảm rủi ro nhưng không bảo vệ khỏi upstream bị chiếm quyền hoặc selector độc hại trong scope được phép.
6. **Updater:** public key verification không thay thế Authenticode hoặc Apple notarization; cần đối chiếu `requireSignedVersion` như phần trên.

Nguồn chính sách: [`SECURITY.md`](../multi-ai-chat-desktop[RELEASE]/SECURITY.md#L28-L38), [`tauri.conf.json`](../multi-ai-chat-desktop[RELEASE]/src-tauri/tauri.conf.json#L25-L64), [`capabilities/default.json`](../multi-ai-chat-desktop[RELEASE]/src-tauri/capabilities/default.json#L1-L38), [`adapters.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/adapters.rs#L341-L360), [`settings.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/settings.rs#L451-L489), [`external_opener.rs`](../multi-ai-chat-desktop[RELEASE]/src-tauri/src/external_opener.rs#L3-L30), [`docs/RELEASE.md`](../multi-ai-chat-desktop[RELEASE]/docs/RELEASE.md#L30-L38).

## 11. Quan hệ giữa các kỹ thuật

```mermaid
flowchart LR
  UI[React control pane] --> HOST[host.* TypeScript adapter]
  HOST --> IPC[Tauri IPC]
  IPC --> RUST[Rust commands and WebView lifecycle]
  RUST --> CHILD[Provider child WebView]
  ADAPTER[Bundled engine + validated JSON adapter] --> CHILD
  CHILD --> DOM[Provider DOM: status and response]
  DOM --> HINT[Small document.title frame]
  HINT --> RUST
  RUST --> EVENT[Tauri event to main]
  EVENT --> BUS[Frontend bridge bus]
  DOM --> OUTBOX[Bounded response outbox]
  BUS --> PULL[eval_with_callback peek / ACK]
  OUTBOX --> PULL
  PULL --> BUS
  BUS --> GRAPH[Validated workflow graph]
  GRAPH --> CHILD
  GRAPH --> SNAP[In-memory snapshot]
  SNAP -->|opt-in + redaction| STORE[Local snapshot files]
```

## 12. Bảng đối chiếu kỹ thuật ↔ nguồn triển khai

| Kỹ thuật | Nguồn chính |
|---|---|
| Tauri config, CSP, updater | `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`, `src-tauri/src/lib.rs`, `.github/workflows/multi-ai-chat-release.yml` |
| Child WebView, profile, navigation policy | `src-tauri/src/webviews.rs`, `src-tauri/src/adapters.rs`, `src-tauri/src/settings.rs` |
| IPC boundary | `src/host/index.ts`, `src-tauri/src/lib.rs`, `src-tauri/build.rs`, `src-tauri/capabilities/default.json` |
| React/TS/Vite/pnpm | `src/main.tsx`, `src/App.tsx`, `package.json`, `vite.config.ts`, `pnpm-lock.yaml` |
| DOM adapters and injection | `adapters/*.json`, `adapters/schema.json`, `injected/bootstrap.ts`, `injected/engine.ts`, `injected/responseSerializer.ts`, `scripts/check-adapters.mjs` |
| Bridge transport | `src-tauri/src/bridge.rs`, `src/bridge/pull.ts`, `src/bridge/bus.ts`, `injected/bootstrap.ts` |
| Workflow graph/recovery | `src/workflow/graph/*.ts`, `src/workflow/stepRunner.ts`, `src/workflow/waitForResponse.ts`, `src/workflow/stepTimeout.ts` |
| Persistence/privacy | `src/ui/conversationSessions.ts`, `src-tauri/src/settings.rs`, `src/workflow/snapshot/*`, `src-tauri/src/snapshots.rs`, `src/diagnostics/*` |
| QA and build | `scripts/verify.mjs`, `src/__tests__/**`, `src-tauri/src/**` tests, `.github/workflows/*` |
| Agent lifecycle/Skills | `scripts/agent/*`, `agent-release.json`, `AGENTS.md`, `.junie/guidelines.md`, `.agents/skills`, `.junie/skills` |
| Junie MCP Broker | `../junie-mcp-broker/broker.mjs`, `dispatcher.mjs`, `dashboard.mjs`, `broker.test.mjs`, `README.md` |

## 13. Khoảng trống và điểm cần maintainer xác minh

- **Tính tương thích provider:** có 13 cấu hình không đồng nghĩa 13 provider đã qua đăng nhập, gửi, nhận, hoàn tất trên thiết bị thật. Giữ các trạng thái theo từng provider/platform trong `docs/COMPATIBILITY.md`; chạy test bằng tài khoản thử, không chứa dữ liệu nhạy cảm.
- **CI v2 pull request:** workflow release gốc kích hoạt theo tag; workflow Headless QA gốc nhắm `[DEV]`; `.github` lồng trong v2 không được nạp tự động. Cần xác nhận đây là chủ đích hay cần CI root riêng cho v2.
- **Security scanning:** `scripts/qa/report.mjs` có trường phân loại audit/dependency review, nhưng hiện chưa thấy workflow gốc v2 chạy các scanner đó. Không được diễn giải test reporter là đã quét dependency.
- **Updater signed version:** `tauri.conf.json` có `pubkey` và endpoint nhưng không có `requireSignedVersion` tường minh; xác minh schema/default thực tế của version Tauri CLI/plugin ghim trước khi tăng mức tuyên bố integrity.
- **GitHub upstream references:** remote adapter mặc định và nút báo lỗi adapter còn trỏ `TED-H-com/multi-ai-chat-desktop`; manifest updater hiện trỏ `IamLongLou/DevForge`. Script tạo `README-portable.txt` còn đường dẫn release `Dev_Forge-`, trong khi `docs/RELEASE.md` mô tả việc chuyển kênh sang DevForge. Có thể là chủ đích giữ upstream adapter community; chủ repo cần xác nhận và cập nhật đồng bộ nếu không còn đúng.
- **Độ mới tài liệu:** `docs/ARCHITECTURE.md` là ADR ngày 2026-07-03 có các quyết định/giới hạn lịch sử; `PROJECT_STATE.md` cập nhật 2026-12-07; `COMPATIBILITY.md` chứa nhiều bằng chứng theo ngày. Ưu tiên code/config và ngày evidence, không ghép các đoạn lịch sử thành một trạng thái hiện hành.
- **Nền tảng:** workflow có thể compile/package trên macOS/Linux nhưng không tương đương smoke trực tiếp trên thiết bị. macOS hiện ad-hoc, chưa notarize; Linux được ghi nhận chủ yếu là CI trong ma trận tương thích.
- **Cô lập Agent:** lifecycle script xác minh runtime do script khởi chạy nhưng không sandbox mã đã checkout và không rollback thay đổi app/server. Agent Skills là hướng dẫn; quyền thực thi thực tế phụ thuộc host/OS.

## 14. Junie MCP Broker: điều phối Junie cục bộ

Broker là dịch vụ MCP Node.js độc lập với ứng dụng Tauri. Các phiên Junie kết nối qua `stdio` và chia sẻ task, trạng thái worker, câu hỏi, tiến độ và kết quả trong một SQLite cục bộ; mặc định trên Windows là `%LOCALAPPDATA%\DevForge\JunieMcpBroker\broker.sqlite`. Yêu cầu Node.js `22.13.0+` có `node:sqlite`; broker không gửi prompt đến dịch vụ AI từ riêng nó, không đồng bộ dữ liệu giữa máy và không điều khiển panel IDE đang mở.

### Luồng manager và worker

1. Manager gọi `manager_create_plan` để lưu orchestration và 1–12 task con ở trạng thái `proposed`.
2. Manager trình bày kế hoạch cho người dùng. Sau khi nhận đồng ý rõ ràng trong chat, manager mới gọi `manager_approve_plan`; broker chuyển task con sang `approved` để worker có thể nhận.
3. Worker cập nhật tiến độ, có thể hỏi manager, rồi nộp kết quả vào broker. Manager đang hoạt động có thể chờ cập nhật, trả lời câu hỏi và lưu bản tổng hợp cuối bằng `manager_complete_orchestration`.
4. Chấp nhận kết quả không tự merge/publish code. Worker không được dùng broker để approve kết quả hay triển khai thay owner.

Đây là **workflow gate**, không phải cơ chế xác thực: broker không thể biết người dùng có thật sự đồng ý trong chat hay không, và tool `manager_approve_plan` không thay thế kiểm soát quyền ở tầng hệ điều hành. Panel manager phải còn chạy để tự trả lời câu hỏi và tổng hợp; broker không đánh thức nó. Một kế hoạch có tối đa 12 task con; worker heartbeat mỗi 15 giây và được xem là online trong vòng 45 giây gần nhất.

### Dispatcher Junie CLI

`dispatcher.mjs` là tùy chọn: nó thăm dò task đã duyệt và khởi chạy **tiến trình Junie CLI mới**, không gửi việc vào panel Junie Lite đang mở. Model ID phải được chỉ định tường minh; workspace riêng và cờ `--acknowledge-cli-terminal-access` cũng bắt buộc. Cờ này chỉ xác nhận người vận hành đã đọc cảnh báo, không giới hạn quyền của CLI, không tắt terminal tools và không tạo sandbox.

Junie CLI non-interactive có thể sử dụng terminal tools độc lập với RustRover; hộp xác nhận lệnh của IDE không áp dụng cho worker CLI. Worktree riêng chỉ tách file, không ngăn truy cập credential hay quyền OS. Vì vậy không bật dispatcher tự động trong workspace có dữ liệu nhạy cảm nếu chưa chạy worker trong môi trường cách ly ở cấp hệ điều hành. Trên Windows, dispatcher gọi `.bat`/`.cmd` qua `cmd.exe` với `shell: false` để tránh cảnh báo Node `DEP0190`.

### Dashboard và bằng chứng

`npm run dashboard` mở dashboard chỉ đọc tại loopback, mặc định `http://127.0.0.1:4317`; giao diện tự làm mới mỗi 5 giây để hiển thị orchestration, workers, câu hỏi, kết quả và bản tổng hợp đã lưu. Endpoint chỉ nhận `GET`, không duyệt task, chạy lệnh, gửi thông báo hay đánh thức manager. Nếu manager chưa tổng hợp, dashboard vẫn cho xem kết quả worker đã nộp.

Chạy kiểm thử broker bằng `npm test` từ `junie-mcp-broker`. Test bao phủ trạng thái task, luồng MCP, kế hoạch manager, dispatcher và dashboard; test không thay thế xác minh quota, đăng nhập, hành vi provider hay quyền thực tế của Junie CLI trên máy người dùng.

Nguồn triển khai: [`README.md`](../junie-mcp-broker/README.md), [`broker.mjs`](../junie-mcp-broker/broker.mjs), [`dispatcher.mjs`](../junie-mcp-broker/dispatcher.mjs), [`dashboard.mjs`](../junie-mcp-broker/dashboard.mjs), [`broker.test.mjs`](../junie-mcp-broker/broker.test.mjs).

## 15. Tài liệu tham khảo chính thức

Các nguồn sau giải thích nguyên lý chung; cách triển khai MultiAIChat được dẫn bằng đường dẫn mã nguồn phía trên.

- [Tauri security model](https://v2.tauri.app/security/), [capabilities](https://v2.tauri.app/security/capabilities/), [CSP](https://v2.tauri.app/security/csp/), [updater plugin](https://v2.tauri.app/plugin/updater/), [Tauri CLI release notes](https://v2.tauri.app/release/tauri-cli/), [configuration reference](https://v2.tauri.app/reference/config/).
- [Tauri `WebviewBuilder` API](https://docs.rs/tauri/latest/tauri/webview/struct.WebviewBuilder.html).
- [Rust Book](https://doc.rust-lang.org/book/), [`cargo test`](https://doc.rust-lang.org/cargo/commands/cargo-test.html), [Clippy](https://doc.rust-lang.org/clippy/), [Tokio](https://tokio.rs/tokio/tutorial), [Serde](https://serde.rs/), [reqwest](https://docs.rs/reqwest/latest/reqwest/).
- [React: state](https://react.dev/learn/state-a-components-memory), [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [Node.js](https://nodejs.org/docs/latest/api/), [Vite guide](https://vite.dev/guide/), [esbuild](https://esbuild.github.io/), [Vitest guide](https://vitest.dev/guide/).
- [pnpm install and frozen lockfile](https://pnpm.io/cli/install).
- [MDN `MutationObserver`](https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver), [Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API).
- [Microsoft WebView2 user-data folder](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/user-data-folder).
- [GitHub Actions workflow syntax and token permissions](https://docs.github.com/actions/using-workflows/workflow-syntax-for-github-actions), [dependency review](https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/about-dependency-review).
- [Junie Lite](https://junie.jetbrains.com/docs/junie-lite.html), [Junie headless mode](https://junie.jetbrains.com/docs/junie-headless.html), [Junie CLI parameters](https://junie.jetbrains.com/docs/parameters.html).
