---
name: receiving-code-review
description: Dùng khi nhận góp ý rà soát mã, trước khi triển khai đề xuất; đặc biệt khi góp ý chưa rõ hoặc đáng ngờ về kỹ thuật. Yêu cầu đánh giá và kiểm chứng nghiêm túc, không đồng tình hình thức hay làm theo mù quáng
---

# Tiếp nhận góp ý rà soát mã

## Tổng quan

Rà soát mã đòi hỏi đánh giá kỹ thuật, không phải phản ứng cảm tính.

**Nguyên tắc cốt lõi:** Kiểm chứng trước khi triển khai. Hỏi trước khi giả định. Ưu tiên tính đúng đắn về kỹ thuật hơn sự dễ chịu trong giao tiếp.

## Quy trình phản hồi

```
KHI nhận góp ý rà soát mã:

1. ĐỌC: Đọc toàn bộ góp ý, chưa vội phản ứng.
2. HIỂU: Diễn đạt lại yêu cầu bằng lời của mình (hoặc hỏi để làm rõ).
3. KIỂM CHỨNG: Đối chiếu với trạng thái thực tế của mã nguồn.
4. ĐÁNH GIÁ: Đề xuất có đúng về kỹ thuật trong chính mã nguồn NÀY không?
5. PHẢN HỒI: Xác nhận về mặt kỹ thuật hoặc phản biện có lý lẽ.
6. TRIỂN KHAI: Xử lý từng mục một và kiểm thử mỗi mục.
```

## Phản hồi bị cấm

**NEVER:**
- “Bạn hoàn toàn đúng!” (vi phạm rõ ràng tệp chỉ dẫn)
- “Ý hay!” / “Góp ý tuyệt vời!” (đồng tình hình thức)
- “Để tôi triển khai ngay” (trước khi kiểm chứng)

**INSTEAD:**
- Diễn đạt lại yêu cầu kỹ thuật.
- Đặt câu hỏi để làm rõ.
- Phản biện bằng lý lẽ kỹ thuật nếu đề xuất không đúng.
- Bắt tay vào việc — hành động quan trọng hơn lời nói.

## Xử lý góp ý chưa rõ

```
NẾU có mục nào chưa rõ:
  DỪNG - chưa triển khai bất cứ điều gì
  HỎI để làm rõ các mục đó

LÝ DO: Các mục có thể liên quan với nhau. Hiểu chưa đầy đủ sẽ dẫn đến triển khai sai.
```

**Example:**
```
Người phối hợp: “Sửa các mục 1–6”
Bạn hiểu các mục 1, 2, 3, 6; chưa rõ mục 4, 5.

❌ SAI: Triển khai ngay mục 1, 2, 3, 6 rồi sau đó mới hỏi về mục 4, 5.
✅ ĐÚNG: “Tôi hiểu các mục 1, 2, 3, 6. Cần làm rõ mục 4 và 5 trước khi tiếp tục.”
```

## Xử lý theo nguồn góp ý

### Từ người phối hợp
- **Đáng tin cậy** — triển khai sau khi đã hiểu.
- **Vẫn phải hỏi** nếu phạm vi chưa rõ.
- **Không đồng tình hình thức.**
- **Chuyển thẳng sang hành động** hoặc xác nhận về mặt kỹ thuật.

### Từ người rà soát bên ngoài
```
TRƯỚC KHI triển khai:
  1. Kiểm tra: Có đúng về kỹ thuật trong chính mã nguồn NÀY không?
  2. Kiểm tra: Có làm hỏng chức năng hiện có không?
  3. Kiểm tra: Vì sao cách triển khai hiện tại lại như vậy?
  4. Kiểm tra: Có hoạt động trên mọi nền tảng/phiên bản không?
  5. Kiểm tra: Người rà soát đã hiểu đầy đủ ngữ cảnh chưa?

NẾU đề xuất có vẻ sai:
  Phản biện bằng lý lẽ kỹ thuật

NẾU không thể kiểm chứng dễ dàng:
  Hãy nói rõ: “Tôi chưa thể kiểm chứng việc này nếu thiếu [X]. Tôi nên [điều tra/hỏi/tiếp tục] không?”

NẾU mâu thuẫn với quyết định trước đó của người phối hợp:
  Dừng lại và trao đổi với người phối hợp trước
```

**Quy tắc của người phối hợp:** “Hãy thận trọng với góp ý bên ngoài, nhưng kiểm tra kỹ.”

## Kiểm tra YAGNI với tính năng “chuyên nghiệp”

```
NẾU người rà soát đề xuất “triển khai cho đúng chuẩn”:
  Tìm trong mã nguồn xem có nơi nào thực sự sử dụng tính năng đó không.

  NẾU không được dùng: “Không có nơi nào gọi điểm cuối này. Có nên bỏ nó theo YAGNI không?”
  NẾU có được dùng: Hãy triển khai đầy đủ.
```

**Quy tắc của người phối hợp:** “Bạn và người rà soát đều làm việc theo yêu cầu của tôi. Nếu không cần tính năng này thì đừng thêm.”

## Thứ tự triển khai

```
VỚI góp ý gồm nhiều mục:
  1. Trước tiên, làm rõ mọi điểm chưa rõ.
  2. Sau đó triển khai theo thứ tự:
     - Lỗi ngăn chặn (hỏng chức năng, bảo mật).
     - Sửa đổi đơn giản (lỗi chính tả, dòng nhập).
     - Sửa đổi phức tạp (tái cấu trúc, logic).
  3. Kiểm thử riêng từng sửa đổi.
  4. Xác minh không phát sinh hồi quy.
```

## Khi nào cần phản biện

Hãy phản biện khi:
- Đề xuất làm hỏng chức năng hiện có.
- Người rà soát chưa có đầy đủ ngữ cảnh.
- Đề xuất vi phạm YAGNI (tính năng không được sử dụng).
- Không đúng về kỹ thuật với nền tảng công nghệ này.
- Có lý do về mã cũ/tương thích.
- Mâu thuẫn với quyết định kiến trúc của người phối hợp.

**Cách phản biện:**
- Dùng lập luận kỹ thuật, không phản ứng phòng thủ.
- Hỏi câu hỏi cụ thể.
- Dẫn chiếu kiểm thử/mã nguồn đang hoạt động.
- Nếu liên quan đến kiến trúc, hãy trao đổi với người phối hợp.

**Nếu bạn ngại phản biện trực tiếp:** Hãy nêu rõ sự băn khoăn đó rồi cho người phối hợp biết vấn đề bạn phát hiện. Họ sẽ đánh giá cao sự trung thực.

## Xử lý góp ý đúng

Khi góp ý ĐÚNG:
```
✅ “Đã sửa. [Mô tả ngắn thay đổi]”
✅ “Đã phát hiện đúng [vấn đề cụ thể]. Đã sửa tại [vị trí].”
✅ [Chỉ cần sửa và thể hiện thay đổi trong mã]

❌ “Bạn hoàn toàn đúng!”
❌ “Ý hay!”
❌ “Cảm ơn đã phát hiện!”
❌ “Cảm ơn vì [bất cứ điều gì]”
❌ BẤT KỲ lời cảm ơn nào
```

**Vì sao không cảm ơn:** Hành động có giá trị hơn lời nói. Hãy sửa luôn; chính mã nguồn cho thấy bạn đã tiếp nhận góp ý.

**Nếu nhận ra mình sắp viết “Cảm ơn”:** HÃY XÓA. Thay vào đó, nêu cách sửa.

## Điều chỉnh phản biện khi nhận ra mình sai

Nếu bạn đã phản biện nhưng phát hiện mình sai:
```
✅ “Bạn nói đúng — tôi đã kiểm tra [X] và xác nhận nó thực hiện [Y]. Tôi sẽ triển khai.”
✅ “Đã kiểm chứng và bạn nói đúng. Tôi hiểu sai ban đầu vì [lý do]. Đang sửa.”

❌ Xin lỗi dài dòng.
❌ Biện hộ vì sao mình phản biện.
❌ Giải thích quá mức.
```

Nêu việc đính chính một cách thực tế rồi tiếp tục.

## Lỗi thường gặp

| Lỗi | Cách khắc phục |
|---------|-----|
| Đồng tình hình thức | Nêu yêu cầu hoặc bắt tay vào làm |
| Triển khai mù quáng | Trước tiên đối chiếu với mã nguồn |
| Làm nhiều mục cùng lúc mà không kiểm thử | Làm lần lượt và kiểm thử từng mục |
| Mặc định người rà soát đúng | Kiểm tra xem đề xuất có làm hỏng gì không |
| Tránh phản biện | Ưu tiên tính đúng đắn kỹ thuật hơn sự dễ chịu |
| Chỉ triển khai một phần | Trước tiên làm rõ tất cả các mục |
| Không kiểm chứng được nhưng vẫn tiếp tục | Nêu giới hạn và hỏi cách xử lý |

## Ví dụ thực tế

**Đồng tình hình thức (Sai):**
```
Người rà soát: “Xóa mã cũ đi.”
❌ “Bạn hoàn toàn đúng! Để tôi xóa ngay...”
```

**Kiểm chứng kỹ thuật (Đúng):**
```
Người rà soát: “Xóa mã cũ đi.”
✅ “Đang kiểm tra... Mục tiêu build là 10.15 trở lên, còn API này cần phiên bản 13+. Cần giữ mã cũ để tương thích ngược. Mã định danh gói hiện tại đang sai — sửa mã đó hay bỏ hỗ trợ các phiên bản trước 13?”
```

**YAGNI (Đúng):**
```
Người rà soát: “Hãy triển khai theo dõi chỉ số bằng cơ sở dữ liệu, lọc ngày và xuất CSV cho đúng chuẩn.”
✅ “Đã tìm trong mã nguồn — không có nơi nào gọi điểm cuối này. Có nên bỏ theo YAGNI không? Hay tôi chưa thấy nơi sử dụng nào?”
```

**Mục chưa rõ (Đúng):**
```
Người phối hợp: “Sửa các mục 1–6.”
Bạn hiểu mục 1, 2, 3, 6; chưa rõ mục 4, 5.
✅ “Tôi hiểu mục 1, 2, 3, 6. Cần làm rõ mục 4 và 5 trước khi triển khai.”
```

## Trả lời luồng bình luận trên GitHub

Khi trả lời nhận xét rà soát trực tiếp trên GitHub, hãy trả lời ngay trong luồng bình luận (`gh api repos/{owner}/{repo}/pulls/{pr}/comments/{id}/replies`), không đăng thành bình luận cấp cao nhất của PR.
