# MultiAiChat — AI for Everyone

**Mục tiêu:** Mang đến cho mọi người một môi trường làm việc với nhiều AI cùng lúc, nhiều tính năng hữu ích và trải nghiệm tốt nhất.

## Sáu nguyên tắc sản phẩm

| Nguyên tắc | Định hướng |
|---|---|
| **Free-first** | Miễn phí là định hướng cốt lõi. |
| **Multi-AI** | Khai thác nhiều AI cùng lúc, hạn chế phụ thuộc vào một nhà cung cấp duy nhất. |
| **Feature-rich** | Cung cấp nhiều tính năng hữu ích miễn phí hoặc với chi phí thấp nhất có thể. |
| **User-first** | Ưu tiên người dùng có điều kiện tài chính hạn chế. |
| **Best Experience** | Tối ưu trải nghiệm, hiệu suất, giao diện và tính dễ sử dụng. |
| **Open & Sustainable** | Ưu tiên công nghệ mở, chi phí vận hành thấp và phát triển bền vững. |

> Đây là định hướng sản phẩm, không phải cam kết rằng mọi tính năng hoặc dịch vụ AI bên thứ ba đều miễn phí. Phí, giới hạn sử dụng và điều khoản của từng nhà cung cấp vẫn được áp dụng.

## Dành cho nhà phát triển và coding agent

Ứng dụng đóng gói trên GitHub Releases dành cho người dùng thông thường. Nếu làm việc trực tiếp trên mã nguồn với coding agent, hãy đọc [hợp đồng Agent-Ready Source Release](docs/AGENT-READY-SOURCE-RELEASE.md) và manifest máy đọc được [agent-release.json](agent-release.json) trước khi chạy lệnh; việc mở repository không tự khởi chạy ứng dụng.

Quy trình khởi chạy phải được yêu cầu rõ ràng, ví dụ `node scripts/agent/launch.mjs --wait --timeout-ms 600000 --json`. Kênh mã nguồn cần Node.js ^22.13.0 || >=24.0.0, pnpm hoặc Corepack, Rust và phiên đồ họa trên máy. Kênh này không hỗ trợ Docker vì ứng dụng cần WebView desktop native và phiên đồ họa cục bộ.