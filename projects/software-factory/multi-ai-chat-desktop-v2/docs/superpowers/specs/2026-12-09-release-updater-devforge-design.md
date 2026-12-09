# Cấu hình updater release trên DevForge

## Ý định

Giữ `multi-ai-chat-desktop-v2` trong monorepo `DevForge` làm nguồn duy nhất để build các bản phát hành MultiAIChat. Bản `multi-ai-chat-desktop[DEV]` tiếp tục là bản thử nghiệm/backup riêng, không được thay đổi hoặc promote trong công việc này. Khi có release mới, người dùng cài bản mới từ DevForge; các phiên bản đã cài từ feed cũ cần cài thủ công một lần để chuyển sang updater endpoint mới.

## Mục tiêu và ngoài phạm vi

- Bản release dùng Tauri Updater với artifacts ký bằng minisign và endpoint của `DevForge`.
- Tạo signed bundles cùng `latest.json` cho Windows NSIS, macOS và Linux; chỉ đưa manifest cập nhật đến người dùng sau khi Owner publish Draft Release.
- Giữ nguyên updater public key hiện có; private key chỉ được đọc từ GitHub Actions Secret `TAURI_SIGNING_PRIVATE_KEY`.
- Không đồng bộ tính năng từ DEV sang v2, không sửa bất kỳ file nào trong thư mục DEV, không publish release thật trong lần triển khai cấu hình này.
- Không tạo khóa mới, không thiết lập bridge sang repository `Dev_Forge-`, không đổi app identifier, và không bật updater cho DEV/portable.

## Hiện trạng và ràng buộc

- `src-tauri/tauri.conf.json` của v2 đã có `createUpdaterArtifacts`, public key, endpoint, Rust updater plugin, frontend updater và capability cần thiết. Endpoint hiện tại vẫn trỏ `IamLongLou/Dev_Forge-`.
- Workflow hiện có nằm ở `projects/software-factory/multi-ai-chat-desktop-v2/.github/workflows/release.yml`; GitHub Actions chỉ chạy workflow dưới `.github/workflows` ở gốc repository. DevForge hiện chưa có thư mục workflow gốc.
- Workflow con hiện build thủ công, tạo Draft Release nhưng không đưa `latest.json` vào release; phần comment cũng nói updater-manifest đã bị loại. Tài liệu release lại mô tả một luồng manifest ở root nhưng luồng đó chưa có trong repository.
- GitHub có tag manifest `multi-ai-chat-desktop-updates` ở repository `Dev_Forge-`, chưa có ở `DevForge`. Người dùng chọn chuyển host sang `DevForge` và chấp nhận cài thủ công một lần cho bản cài hiện tại; không cần token để ghi vào repository cũ.
- `src-tauri/updater.key` không có trong checkout v2. Không đọc hoặc tạo private key; trước khi chạy release, Owner phải thiết lập GitHub Secret ở `DevForge` với private key tương ứng public key đang có. Workflow cần dừng rõ ràng nếu secret trống.
- Mọi thay đổi sẽ ở branch riêng và qua Pull Request; không merge hoặc publish release nếu không có phê duyệt riêng.

## Các hướng đã cân nhắc

1. **Tauri Action ở root monorepo — được chọn:** build và ký artifacts theo từng target, tạo `latest.json` cùng Draft Release, rồi khi release được publish sao chép manifest tới tag cố định `multi-ai-chat-desktop-updates` trong cùng repository. Dùng hỗ trợ updater chính thức và tránh tự ghép JSON nhiều nền tảng.
2. **Tự build và ghép manifest:** giữ `pnpm tauri build` nhưng thêm logic tự tổng hợp URL/chữ ký Windows/macOS/Linux. Kiểm soát chi tiết hơn, nhưng tăng mã tùy chỉnh và nguy cơ manifest thiếu/sai entry; không chọn.
3. **Giữ feed `Dev_Forge-`:** tương thích liền mạch với bản cài hiện có, nhưng trái lựa chọn chuyển release/feed sang DevForge và cần quyền ghi chéo repository; không chọn.

## Thiết kế

- Đổi endpoint updater trong `src-tauri/tauri.conf.json` sang `https://github.com/IamLongLou/DevForge/releases/download/multi-ai-chat-desktop-updates/latest.json`; giữ nguyên public key và bật tạo updater artifacts.
- Thêm workflow thực thi tại `.github/workflows/multi-ai-chat-release.yml` ở root DevForge. Workflow nhận tag `multi-ai-chat-desktop-v*`, làm việc trong `projects/software-factory/multi-ai-chat-desktop-v2`, chạy kiểm tra và build các target Windows, macOS Apple Silicon/Intel, Linux. Pin Tauri Action bằng commit SHA; yêu cầu `TAURI_SIGNING_PRIVATE_KEY`; không dùng cấu hình hoặc feature DEV.
- Workflow tạo Draft Release có updater bundles, chữ ký và `latest.json`; Draft không tự được publish. Giới hạn các build cùng release chạy tuần tự để action hợp nhất metadata platform vào cùng manifest.
- Khi Owner publish versioned release, job `release: published` chỉ chấp nhận tag `multi-ai-chat-desktop-v*`, lấy `latest.json` từ release đó rồi tạo/cập nhật asset `latest.json` trên release tag cố định `multi-ai-chat-desktop-updates` trong DevForge. Dùng `GITHUB_TOKEN` chỉ với quyền `contents: write`; không cần PAT hoặc quyền sang repo cũ.
- Cập nhật `docs/RELEASE.md` để mô tả đúng workflow root, kênh manifest, điều kiện Secret, bước duyệt/publish và migration thủ công một lần. Workflow `.github` lồng trong project được giữ nguyên; nó không phải workflow đang chạy trong monorepo.
- Thêm test hợp đồng tĩnh cho endpoint, signing/artifact settings, tag trigger, secret guard, draft gate và bước phát hành manifest sau khi publish. Không thay đổi test hoặc cấu hình trong bản DEV.

## Kiểm chứng

- Chạy test hợp đồng mới trước implementation và xác nhận thất bại vì endpoint/workflow hiện thiếu hoặc sai; sau đó chạy lại để xác nhận xanh.
- Chạy `pnpm verify` và kiểm tra Rust phù hợp trong project v2; rà diff để chắc chắn không có file DEV bị thay đổi.
- Xác minh cấu trúc workflow và quyền/tên secret bằng test tĩnh. Không tuyên bố đã ký hoặc publish thật: GitHub Secret không đọc được từ checkout và công việc này không chạy release.

## Quyết định đã được Owner xác nhận

- Nguồn release: `projects/software-factory/multi-ai-chat-desktop-v2` trong `IamLongLou/DevForge`.
- Host endpoint: chuyển sang `DevForge`.
- Migration app cũ: cài thủ công một lần; không tạo bridge về `Dev_Forge-`.
- Tạo updater manifest: dùng Tauri Action chính thức; publish manifest riêng chỉ sau khi versioned release được publish.