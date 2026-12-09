---
name: verification-before-completion
description: Dùng trước khi tuyên bố công việc đã hoàn tất, đã sửa lỗi hoặc kiểm thử đạt, cũng như trước khi commit hoặc tạo PR; bắt buộc chạy bước kiểm chứng và xác nhận kết quả trước khi tuyên bố thành công
---

# Kiểm chứng trước khi hoàn tất

## Tổng quan

**Nguyên tắc cốt lõi:** Luôn có bằng chứng trước khi đưa ra kết luận.

**Vi phạm câu chữ của quy tắc cũng chính là vi phạm tinh thần của quy tắc.**

## Quy tắc bất di bất dịch

```
KHÔNG TUYÊN BỐ HOÀN TẤT NẾU CHƯA CÓ BẰNG CHỨNG KIỂM CHỨNG MỚI NHẤT
```

Nếu chưa chạy lệnh kiểm chứng trong lượt làm việc hiện tại, bạn không được tuyên bố kiểm tra đã đạt.

## Các bước bắt buộc trước khi kết luận

```
TRƯỚC KHI báo cáo trạng thái hoặc bày tỏ hài lòng:

1. XÁC ĐỊNH: Lệnh nào chứng minh được kết luận này?
2. CHẠY: Chạy toàn bộ lệnh từ đầu đến cuối.
3. ĐỌC: Đọc toàn bộ kết quả, kiểm tra mã thoát và đếm số lỗi.
4. KIỂM CHỨNG: Kết quả có xác nhận kết luận không?
   - Nếu KHÔNG: Nêu trạng thái thực tế kèm bằng chứng.
   - Nếu CÓ: Nêu kết luận KÈM bằng chứng.
5. CHỈ SAU ĐÓ mới đưa ra kết luận.

Bỏ qua bất kỳ bước nào = nói sai sự thật, không phải kiểm chứng.
```

## Những nhầm lẫn thường gặp

| Kết luận | Bằng chứng cần có | Chưa đủ |
|-------|----------|----------------|
| Kiểm thử đạt | Kết quả lệnh kiểm thử cho thấy 0 lỗi | Lần chạy trước, phỏng đoán “chắc sẽ đạt” |
| Linter không báo lỗi | Kết quả Linter cho thấy 0 lỗi | Chỉ kiểm tra một phần, suy diễn kết quả |
| Biên dịch thành công | Lệnh build trả mã thoát 0 | Linter đạt, nhật ký có vẻ ổn |
| Đã sửa lỗi | Kiểm thử triệu chứng ban đầu đã đạt | Đã sửa mã nên mặc định là hết lỗi |
| Kiểm thử hồi quy hoạt động | Đã xác minh chu trình đỏ-xanh | Kiểm thử chỉ đạt một lần |
| Agent hoàn tất | Diff trong hệ thống quản lý phiên bản cho thấy thay đổi | Agent tự báo “thành công” |
| Đáp ứng yêu cầu | Danh sách kiểm tra từng yêu cầu | Chỉ có kiểm thử đạt |

## Dấu hiệu cảnh báo — PHẢI DỪNG

- Dùng những từ như “chắc”, “có lẽ”, “có vẻ”.
- Bày tỏ hài lòng trước khi kiểm chứng (“Tuyệt!”, “Hoàn hảo!”, “Xong rồi!”...).
- Sắp commit, push, tạo PR hoặc tuyên bố hoàn tất khi chưa kiểm chứng.
- Tin vào báo cáo thành công của Agent mà không kiểm tra.
- Chỉ dựa vào kiểm chứng một phần.
- Nghĩ rằng “chỉ lần này thôi”.
- Mệt mỏi và muốn kết thúc công việc.
- **BẤT KỲ cách diễn đạt nào hàm ý thành công khi chưa chạy kiểm chứng.**

## Ngăn việc tự hợp lý hóa

| Lý do | Thực tế |
|--------|---------|
| “Giờ chắc chạy được rồi” | CHẠY kiểm chứng. |
| “Tôi tự tin mà” | Tự tin không phải bằng chứng. |
| “Chỉ lần này thôi” | Không có ngoại lệ. |
| “Linter đã đạt” | Linter không phải trình biên dịch. |
| “Agent báo thành công” | Tự kiểm chứng độc lập. |
| “Tôi mệt rồi” | Kiệt sức không phải lý do để bỏ qua. |
| “Kiểm tra một phần là đủ” | Kiểm tra một phần không chứng minh được gì. |
| “Dùng từ khác thì không vi phạm quy tắc” | Tinh thần của quy tắc quan trọng hơn cách diễn đạt. |

## Mẫu kiểm chứng quan trọng

**Kiểm thử:**
```
✅ [Chạy lệnh kiểm thử] [Kết quả: đạt 34/34] “Tất cả kiểm thử đều đạt”
❌ “Chắc giờ sẽ đạt” / “Trông có vẻ đúng”
```

**Kiểm thử hồi quy (chu trình đỏ-xanh của TDD):**
```
✅ Viết → Chạy (đạt) → Hoàn tác bản sửa → Chạy (BẮT BUỘC THẤT BẠI) → Khôi phục bản sửa → Chạy (đạt)
❌ “Tôi đã viết kiểm thử hồi quy” (nhưng chưa kiểm chứng chu trình đỏ-xanh)
```

**Build:**
```
✅ [Chạy build] [Mã thoát: 0] “Build thành công”
❌ “Linter đã đạt” (Linter không kiểm tra quá trình biên dịch)
```

**Yêu cầu:**
```
✅ Đọc lại kế hoạch → Lập danh sách kiểm tra → Xác minh từng mục → Báo cáo thiếu sót hoặc hoàn tất
❌ “Kiểm thử đạt, vậy là xong giai đoạn”
```

**Giao việc cho Agent:**
```
✅ Agent báo thành công → Kiểm tra diff trong hệ thống quản lý phiên bản → Xác minh thay đổi → Báo cáo trạng thái thực tế
❌ Tin ngay báo cáo của Agent
```

## Khi nào phải áp dụng

**LUÔN áp dụng trước khi:**
- Đưa ra BẤT KỲ tuyên bố nào về thành công hoặc hoàn tất.
- Bày tỏ BẤT KỲ sự hài lòng nào.
- Nói BẤT KỲ điều tích cực nào về trạng thái công việc.
- Commit, tạo PR hoặc hoàn tất nhiệm vụ.
- Chuyển sang nhiệm vụ tiếp theo.
- Giao việc cho Agent.

**Quy tắc áp dụng với:**
- Cụm từ nguyên văn.
- Cách diễn đạt lại và từ đồng nghĩa.
- Hàm ý rằng công việc đã thành công.
- BẤT KỲ phát ngôn nào gợi ý rằng công việc đã hoàn tất hoặc chính xác.
