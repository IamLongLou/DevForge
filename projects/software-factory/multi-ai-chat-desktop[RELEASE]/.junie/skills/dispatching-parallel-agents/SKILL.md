---
name: dispatching-parallel-agents
description: Dùng khi có từ hai nhiệm vụ độc lập trở lên, có thể xử lý mà không dùng chung trạng thái hoặc phụ thuộc tuần tự
---

# Điều phối tác nhân song song

## Tổng quan

Bạn giao nhiệm vụ cho các tác nhân chuyên biệt có ngữ cảnh tách biệt. Hãy soạn chỉ dẫn và ngữ cảnh chính xác để họ tập trung và hoàn thành nhiệm vụ. Họ không được kế thừa ngữ cảnh hoặc lịch sử phiên của bạn — bạn cần cung cấp chính xác phần họ cần. Cách này cũng giữ lại ngữ cảnh của bạn cho việc điều phối.

Khi có nhiều lỗi không liên quan (ở các tệp kiểm thử, hệ thống con hoặc nguyên nhân khác nhau), điều tra tuần tự sẽ mất thời gian. Mỗi cuộc điều tra độc lập và có thể diễn ra song song.

**Nguyên tắc cốt lõi:** Điều phối một tác nhân cho mỗi miền vấn đề độc lập. Để họ làm việc đồng thời.

## Điều kiện về khả năng

Chỉ dùng quy trình này khi trợ lý hiện tại thực sự hỗ trợ điều phối tác nhân độc lập và người dùng chưa chọn xử lý trực tiếp. Không giả lập công việc song song bằng cách viết ra các lượt điều phối không có thật. Nếu không có khả năng này, áp dụng `executing-plans` và xử lý tuần tự từng miền độc lập trong phiên này; giới hạn phạm vi từng cuộc điều tra và ghi rõ rằng chúng chưa được rà soát độc lập.

## Khi nào nên dùng

```dot
digraph when_to_use {
    "Nhiều lỗi?" [shape=diamond];
    "Có độc lập không?" [shape=diamond];
    "Một tác nhân điều tra tất cả" [shape=box];
    "Mỗi miền vấn đề một tác nhân" [shape=box];
    "Có thể làm song song?" [shape=diamond];
    "Điều phối tuần tự" [shape=box];
    "Điều phối song song" [shape=box];

    "Nhiều lỗi?" -> "Có độc lập không?" [label="có"];
    "Có độc lập không?" -> "Một tác nhân điều tra tất cả" [label="không - có liên quan"];
    "Có độc lập không?" -> "Có thể làm song song?" [label="có"];
    "Có thể làm song song?" -> "Điều phối song song" [label="có"];
    "Có thể làm song song?" -> "Điều phối tuần tự" [label="không - dùng chung trạng thái"];
}
```

**Nên dùng khi:**
- Có từ ba tệp kiểm thử trở lên thất bại do các nguyên nhân gốc khác nhau.
- Nhiều hệ thống con gặp lỗi độc lập.
- Có thể hiểu từng vấn đề mà không cần ngữ cảnh của các vấn đề khác.
- Các cuộc điều tra không dùng chung trạng thái.

**Không nên dùng khi:**
- Các lỗi có liên quan (sửa một lỗi có thể khắc phục các lỗi còn lại).
- Cần hiểu trạng thái toàn hệ thống.
- Các tác nhân có thể ảnh hưởng lẫn nhau.

## Quy trình thực hiện

### 1. Xác định các miền độc lập

Nhóm các lỗi theo phần bị hỏng:
- Kiểm thử tệp A: Luồng phê duyệt công cụ.
- Kiểm thử tệp B: Hành vi hoàn tất lô.
- Kiểm thử tệp C: Chức năng hủy.

Mỗi miền độc lập — sửa quy trình phê duyệt công cụ không ảnh hưởng đến kiểm thử chức năng hủy.

### 2. Tạo nhiệm vụ có phạm vi rõ ràng

Mỗi tác nhân cần được cung cấp:
- **Phạm vi cụ thể:** Một tệp kiểm thử hoặc hệ thống con.
- **Mục tiêu rõ ràng:** Làm cho các kiểm thử này đạt.
- **Ràng buộc:** Không sửa mã khác.
- **Kết quả mong đợi:** Tóm tắt phát hiện và nội dung đã sửa.

### 3. Điều phối song song

Khi thực sự có khả năng điều phối tác nhân song song, hãy giao nhiệm vụ bằng cơ chế được trợ lý tài liệu hóa. Nếu không, dừng ở đây và dùng phương án tuần tự trong `executing-plans`.

Ví dụ mô tả nhiệm vụ (không phải lệnh công cụ):

- Fix `agent-tool-abort.test.ts` failures.
- Fix `batch-completion-behavior.test.ts` failures.
- Fix `tool-approval-race-conditions.test.ts` failures.

Nhiều lượt điều phối trong cùng một phản hồi nghĩa là thực thi song song. Mỗi phản hồi chỉ có một lượt điều phối nghĩa là thực thi tuần tự.

### 4. Rà soát và tích hợp

Khi các tác nhân độc lập trả kết quả:
- Đọc từng bản tóm tắt.
- Xác minh các bản sửa không xung đột.
- Chạy toàn bộ bộ kiểm thử.
- Tích hợp mọi thay đổi.

## Cấu trúc yêu cầu giao cho tác nhân

Yêu cầu giao việc tốt cần:
1. **Tập trung** — Một miền vấn đề rõ ràng.
2. **Tự đầy đủ** — Có mọi ngữ cảnh cần thiết để hiểu vấn đề.
3. **Nêu rõ kết quả** — Tác nhân cần trả lại điều gì?

```markdown
Sửa 3 kiểm thử thất bại trong src/agents/agent-tool-abort.test.ts:

1. "should abort tool with partial output capture" - expects 'interrupted at' in message
2. "should handle mixed completed and aborted tools" - fast tool aborted instead of completed
3. "should properly track pendingToolCount" - expects 3 results but gets 0

Đây là các vấn đề về thời gian/điều kiện tranh chấp. Nhiệm vụ của bạn:

1. Đọc tệp kiểm thử và hiểu mỗi kiểm thử xác minh điều gì.
2. Xác định nguyên nhân gốc — vấn đề thời gian hay lỗi thực sự?
3. Khắc phục bằng cách:
   - Thay thời gian chờ tùy ý bằng cơ chế chờ dựa trên sự kiện.
   - Sửa lỗi trong phần triển khai chức năng hủy nếu phát hiện.
   - Điều chỉnh kỳ vọng của kiểm thử nếu hành vi đã thay đổi.

ĐỪNG chỉ tăng thời gian chờ — hãy tìm đúng vấn đề.

Kết quả cần trả lại: Tóm tắt phát hiện và nội dung đã sửa.
```

## Lỗi thường gặp

**❌ Quá rộng:** “Sửa tất cả kiểm thử” — tác nhân dễ mất phương hướng.
**✅ Cụ thể:** “Sửa agent-tool-abort.test.ts” — phạm vi tập trung.

**❌ Thiếu ngữ cảnh:** “Sửa điều kiện tranh chấp” — tác nhân không biết lỗi ở đâu.
**✅ Có ngữ cảnh:** Cung cấp thông báo lỗi và tên kiểm thử.

**❌ Không có ràng buộc:** Tác nhân có thể tái cấu trúc mọi thứ.
**✅ Có ràng buộc:** “KHÔNG sửa mã sản phẩm” hoặc “Chỉ sửa kiểm thử”.

**❌ Kết quả mơ hồ:** “Sửa đi” — bạn không biết điều gì đã thay đổi.
**✅ Kết quả cụ thể:** “Trả lại bản tóm tắt nguyên nhân gốc và các thay đổi”.

## Khi KHÔNG nên dùng

**Các lỗi có liên quan:** Sửa một lỗi có thể khắc phục lỗi khác — hãy điều tra cùng nhau. first
**Cần ngữ cảnh đầy đủ:** Muốn hiểu vấn đề thì phải xem toàn bộ hệ thống.
**Gỡ lỗi thăm dò:** Chưa biết phần nào bị hỏng.
**Dùng chung trạng thái:** Các tác nhân có thể ảnh hưởng lẫn nhau (sửa cùng mã hoặc dùng cùng tài nguyên).

## Ví dụ thực tế từ một phiên

**Tình huống:** Có 6 kiểm thử thất bại ở 3 tệp sau một đợt tái cấu trúc lớn.

**Các lỗi:**
- agent-tool-abort.test.ts: 3 failures (timing issues)
- batch-completion-behavior.test.ts: 2 failures (tools not executing)
- tool-approval-race-conditions.test.ts: 1 failure (execution count = 0)

**Quyết định:** Các miền độc lập — logic hủy, hoàn tất lô và điều kiện tranh chấp tách biệt nhau.

**Điều phối:**
```
Agent 1 → Fix agent-tool-abort.test.ts
Agent 2 → Fix batch-completion-behavior.test.ts
Agent 3 → Fix tool-approval-race-conditions.test.ts
```

**Kết quả:**
- Tác nhân 1: Thay thời gian chờ bằng cơ chế chờ dựa trên sự kiện.
- Tác nhân 2: Sửa lỗi cấu trúc sự kiện (`threadId` đặt sai vị trí).
- Tác nhân 3: Thêm bước chờ công cụ bất đồng bộ chạy xong.

**Tích hợp:** Các bản sửa đều độc lập, không xung đột; toàn bộ bộ kiểm thử đều đạt.

## Kiểm chứng

Sau khi các tác nhân trả kết quả:
1. **Rà soát từng bản tóm tắt** — Hiểu những gì đã thay đổi.
2. **Kiểm tra xung đột** — Các tác nhân có sửa cùng đoạn mã không?
3. **Chạy toàn bộ bộ kiểm thử** — Xác minh mọi bản sửa hoạt động cùng nhau.
4. **Kiểm tra chọn mẫu** — Tác nhân có thể mắc lỗi có tính hệ thống.
