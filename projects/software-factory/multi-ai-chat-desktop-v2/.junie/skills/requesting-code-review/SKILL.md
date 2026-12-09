---
name: requesting-code-review
description: Dùng khi hoàn tất nhiệm vụ, triển khai tính năng lớn hoặc trước khi gộp thay đổi để xác minh công việc đáp ứng yêu cầu
---

# Yêu cầu rà soát mã

Hãy dùng người rà soát mã độc lập nếu trợ lý hiện tại hỗ trợ và người dùng chưa chọn tự rà soát. Chỉ cung cấp ngữ cảnh cần thiết để đánh giá, không gửi toàn bộ lịch sử phiên. Nếu không có người rà soát độc lập, hãy tự đối chiếu thay đổi với yêu cầu và kiểm thử, đồng thời ghi rõ đây là tự rà soát.

**Nguyên tắc cốt lõi:** Rà soát sớm, rà soát thường xuyên.

## Khi nào cần yêu cầu rà soát

**Bắt buộc:**
- Sau mỗi nhiệm vụ khi phát triển theo mô hình tác nhân con.
- Sau khi hoàn tất tính năng lớn.
- Trước khi gộp vào nhánh chính.

**Tùy chọn nhưng hữu ích:**
- Khi gặp bế tắc (để có góc nhìn mới).
- Trước khi tái cấu trúc (để có mốc đối chiếu).
- Sau khi sửa lỗi phức tạp.

## Cách yêu cầu

**1. Lấy mã SHA của Git:**
```bash
BASE_SHA=$(git rev-parse HEAD~1)  # or: git merge-base origin/main HEAD
HEAD_SHA=$(git rev-parse HEAD)
```

**2. Yêu cầu rà soát độc lập nếu có hỗ trợ:**

Dùng cơ chế rà soát được tài liệu hóa của trợ lý và điền mẫu trong
[code-reviewer.md](code-reviewer.md). Nếu không có cơ chế này, đừng giả vờ đã điều phối người rà soát; hãy dùng phương án tự rà soát ở trên.

**Các chỗ cần điền:**
- `{DESCRIPTION}` — Tóm tắt ngắn nội dung đã xây dựng.
- `{PLAN_OR_REQUIREMENTS}` — Hành vi hoặc yêu cầu cần đáp ứng.
- `{BASE_SHA}` — Commit bắt đầu.
- `{HEAD_SHA}` — Commit kết thúc.

**3. Xử lý góp ý:**
- Sửa ngay vấn đề nghiêm trọng.
- Sửa vấn đề quan trọng trước khi tiếp tục.
- Ghi nhận vấn đề nhỏ để xử lý sau.
- Nếu người rà soát sai, hãy phản biện kèm lý do.

## Ví dụ

```
[Vừa hoàn tất Nhiệm vụ 2: Thêm hàm kiểm chứng]

Bạn: Để tôi yêu cầu rà soát mã trước khi tiếp tục.

BASE_SHA=$(git log --oneline | grep "Task 1" | head -1 | cut -d' ' -f1)
HEAD_SHA=$(git rev-parse HEAD)

[Chỉ yêu cầu rà soát độc lập nếu trợ lý cung cấp khả năng này]
  DESCRIPTION: Added verifyIndex() and repairIndex() with 4 issue types
  PLAN_OR_REQUIREMENTS: Task 2 from docs/superpowers/plans/deployment-plan.md
  BASE_SHA: a7981ec
  HEAD_SHA: 3df7661

[Tác nhân con trả kết quả]:
  Điểm tốt: Kiến trúc rõ ràng, có kiểm thử thực tế
  Vấn đề:
    Quan trọng: Thiếu chỉ báo tiến độ
    Nhỏ: Dùng số cố định (100) làm chu kỳ báo cáo
  Đánh giá: Có thể tiếp tục

Bạn: [Sửa chỉ báo tiến độ]
[Tiếp tục Nhiệm vụ 3]
```

## Những lý do ngụy biện thường gặp

| Lý do | Thực tế |
|--------|---------|
| “Tôi sẽ gọi người rà soát dù không có công cụ hỗ trợ” | Không bịa ra khả năng. Dùng phương án tự rà soát đã mô tả và nói rõ đây không phải rà soát độc lập. |
| “Người rà soát cần toàn bộ lịch sử phiên để hiểu thay đổi” | Chỉ cung cấp ngữ cảnh được chuẩn bị chính xác, không gửi lịch sử phiên. Như vậy người rà soát tập trung vào sản phẩm công việc thay vì quá trình suy nghĩ. |

## Dấu hiệu cảnh báo

**Không bao giờ:**
- Bỏ qua rà soát vì nghĩ “việc này đơn giản”.
- Phớt lờ vấn đề nghiêm trọng.
- Tiếp tục khi vấn đề quan trọng chưa được sửa.
- Tranh cãi với góp ý kỹ thuật hợp lý.

**Nếu người rà soát sai:**
- Phản biện bằng lý lẽ kỹ thuật.
- Đưa ra mã/kiểm thử chứng minh kết quả.
- Yêu cầu làm rõ.

Xem mẫu tại: [code-reviewer.md](code-reviewer.md)
