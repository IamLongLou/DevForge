---
name: executing-plans
description: Dùng khi tự mình thực hiện kế hoạch triển khai trong phiên hiện tại — người phối hợp chọn làm trực tiếp hoặc không có công cụ tác nhân con
---

# Thực hiện kế hoạch

Tự thực hiện kế hoạch theo từng nhiệm vụ trong phiên này. Chỉ yêu cầu rà soát độc lập toàn bộ nhánh khi người dùng chọn và trợ lý hiện tại hỗ trợ; nếu không, hãy tự rà soát riêng.

**Vì sao làm trực tiếp:** Cách làm này không cần giao việc cho tác nhân khác hoặc truy cập thêm mô hình. Đổi lại, không có rà soát độc lập; hãy bù đắp bằng kiểm thử và một lượt tự rà soát riêng, đồng thời nói rõ việc rà soát không độc lập.

**Nguyên tắc cốt lõi:** Kế hoạch đã bao quát phần suy nghĩ. Hãy thực hiện chính xác, chứng minh từng bước bằng kiểm thử mà bạn đã thấy thất bại rồi đạt, và lưu lại biên bản để có thể tiếp tục nếu quên mất tiến độ.

## Quy tắc thực hiện áp dụng rộng rãi

- Chỉ dùng các công cụ trợ lý hiện tại có. Nếu tập lệnh hỗ trợ không chạy được trong shell hiện tại, hãy tự thực hiện thủ công theo mục đích đã mô tả; đừng giả định có Bash, tác nhân con, mô hình trả phí hoặc công cụ rà soát cụ thể.
- Giữ nguyên các thay đổi hiện có của người dùng. Chỉ dùng worktree biệt lập khi có thể tạo mà không làm mất hoặc ghi đè các thay đổi đó; nếu không, hãy hỏi trước khi làm trực tiếp. Không bao giờ stash, reset, clean hoặc ghi đè công việc không liên quan.
- Không commit, merge, push, publish hoặc xóa nhánh trừ khi người dùng yêu cầu rõ ràng tác dụng phụ đó.
- Nếu không có người rà soát độc lập hoặc người dùng chọn tự làm, hãy tự rà soát riêng và nói rõ việc đó không độc lập.

**Tường thuật:** giữa các lần gọi công cụ, chỉ tường thuật tối đa một dòng ngắn — sổ theo dõi và kết quả công cụ là nơi lưu biên bản.

**Thực hiện liên tục:** Không dừng lại để hỏi ý kiến người phối hợp giữa các nhiệm vụ. Họ chọn làm trực tiếp để giảm chi phí, không phải để trả lời “tôi có nên tiếp tục không?” sau mỗi nhiệm vụ. Thực hiện toàn bộ nhiệm vụ trong kế hoạch mà không ngắt quãng.

**Đưa ra quyết định, không đình trệ.** Tự xử lý xung đột, điểm mơ hồ và thiếu sót trong kế hoạch. Đặc tả là căn cứ bắt buộc, kế hoạch là lập luận dựa trên đặc tả, còn nhận định của bạn giải quyết những điều cả hai chưa trả lời. Ghi mỗi quyết định vào sổ theo dõi theo mẫu `Ruling: <quyết định> — <lý do> — <cái giá nếu sai>`, rồi tiếp tục. Tự ý làm khác kế hoạch mà không ghi quyết định vào sổ là đưa ra quyết định trong bí mật.

Chỉ có bốn trường hợp cần dừng lại: thao tác không thể đảo ngược hoặc có tính phá hủy; hành động nhạy cảm về bảo mật; tác dụng phụ bên ngoài worktree mà quy ước yêu cầu phải hỏi trước (merge, push lên nhánh dùng chung, publish); và kế hoạch sai hỏng đến mức mọi hướng xử lý đều chỉ là phỏng đoán. Gặp các trường hợp đó, hãy dừng lại và hỏi.

## Khi nào dùng

- Bạn có kế hoạch và người dùng chọn thực hiện trực tiếp, hoặc không có khả năng điều phối tác nhân con thực sự.
- Dùng `SKILL.md` liên quan theo tên; đừng giả định có lệnh gạch chéo theo không gian tên.

Với kế hoạch đầy đủ, thực hiện trực tiếp là làm theo kế hoạch và kiểm thử. Dùng mô hình hiện có trừ khi người dùng chọn rõ một phương án miễn phí khác. Rà soát cuối độc lập là tùy chọn; nếu không có, hãy tự rà soát theo phương án dự phòng bên dưới và nêu rõ hạn chế đó.

Chỉ dùng `subagent-driven-development` khi người dùng yêu cầu và trợ lý có khả năng điều phối thật. Nếu không, hãy tự thực hiện và ghi tiến độ ngắn gọn để có thể tiếp tục kế hoạch sau này.

## Quy trình

```dot
digraph process {
    rankdir=TB;

    subgraph cluster_per_task {
        label="Theo từng nhiệm vụ";
        "task-start: tóm tắt + BASE; đọc yêu cầu" [shape=box];
        "Thực hiện lần lượt: TDD, chạy mọi bước xác minh, đọc mọi kết quả" [shape=box];
        "Kết quả bước có khớp Expected trong kế hoạch?" [shape=diamond];
        "Kế hoạch sai? Ra quyết định và ghi sổ. Mã sai? systematic-debugging" [shape=box];
        "Chỉ commit nếu người dùng yêu cầu" [shape=box];
        "Đã đáp ứng điều kiện hoàn tất?" [shape=diamond];
        "task-done: chạy kiểm thử, ghi kết quả vào sổ; đánh dấu todo hoàn tất" [shape=box];
    }

    "Thiết lập: worktree, không gian làm việc + sổ theo dõi, đọc kế hoạch + đặc tả, kiểm tra trước" [shape=box];
    "Còn nhiệm vụ nào không?" [shape=diamond];
    "Rà soát cuối (độc lập nếu được chọn và có thể; nếu không thì tự rà soát)" [shape=box];
    "Phân loại lại, rồi: Nghiêm trọng/Quan trọng → MỘT lượt sửa, mỗi lỗi ĐỎ→XANH + toàn bộ bộ kiểm thử đạt; Nhỏ → ghi sổ" [shape=box];
    "Rà soát cuối đạt: giữ nguyên các tệp không liên quan trong không gian làm việc" [shape=box];
    "Chỉ hoàn tất nếu người dùng yêu cầu tích hợp" [shape=box style=filled fillcolor=lightgreen];

    "Thiết lập: worktree, không gian làm việc + sổ theo dõi, đọc kế hoạch + đặc tả, kiểm tra trước" -> "task-start: tóm tắt + BASE; đọc yêu cầu";
    "task-start: tóm tắt + BASE; đọc yêu cầu" -> "Thực hiện lần lượt: TDD, chạy mọi bước xác minh, đọc mọi kết quả";
    "Thực hiện lần lượt: TDD, chạy mọi bước xác minh, đọc mọi kết quả" -> "Kết quả bước có khớp Expected trong kế hoạch?";
    "Kết quả bước có khớp Expected trong kế hoạch?" -> "Kế hoạch sai? Ra quyết định và ghi sổ. Mã sai? systematic-debugging" [label="không"];
    "Kế hoạch sai? Ra quyết định và ghi sổ. Mã sai? systematic-debugging" -> "Thực hiện lần lượt: TDD, chạy mọi bước xác minh, đọc mọi kết quả";
    "Kết quả bước có khớp Expected trong kế hoạch?" -> "Chỉ commit nếu người dùng yêu cầu" [label="có, bước cuối"];
    "Chỉ commit nếu người dùng yêu cầu" -> "Đã đáp ứng điều kiện hoàn tất?";
    "Đã đáp ứng điều kiện hoàn tất?" -> "Thực hiện lần lượt: TDD, chạy mọi bước xác minh, đọc mọi kết quả" [label="chưa - hoàn tất nhiệm vụ"];
    "Đã đáp ứng điều kiện hoàn tất?" -> "task-done: chạy kiểm thử, ghi kết quả vào sổ; đánh dấu todo hoàn tất" [label="rồi"];
    "task-done: chạy kiểm thử, ghi kết quả vào sổ; đánh dấu todo hoàn tất" -> "Còn nhiệm vụ nào không?";
    "Còn nhiệm vụ nào không?" -> "task-start: tóm tắt + BASE; đọc yêu cầu" [label="có"];
    "Còn nhiệm vụ nào không?" -> "Rà soát cuối (độc lập nếu được chọn và có thể; nếu không thì tự rà soát)" [label="không"];
    "Rà soát cuối (độc lập nếu được chọn và có thể; nếu không thì tự rà soát)" -> "Phân loại lại, rồi: Nghiêm trọng/Quan trọng → MỘT lượt sửa, mỗi lỗi ĐỎ→XANH + toàn bộ bộ kiểm thử đạt; Nhỏ → ghi sổ";
    "Phân loại lại, rồi: Nghiêm trọng/Quan trọng → MỘT lượt sửa, mỗi lỗi ĐỎ→XANH + toàn bộ bộ kiểm thử đạt; Nhỏ → ghi sổ" -> "Rà soát cuối đạt: giữ nguyên các tệp không liên quan trong không gian làm việc";
    "Rà soát cuối đạt: giữ nguyên các tệp không liên quan trong không gian làm việc" -> "Chỉ hoàn tất nếu người dùng yêu cầu tích hợp";
}
```

## Thiết lập

Ưu tiên không gian làm việc biệt lập nếu an toàn và được hỗ trợ. Áp dụng
`using-git-worktrees` bằng cách đọc `SKILL.md` của kỹ năng; nếu không thể giữ an toàn các thay đổi chưa commit hiện có, hãy hỏi trước khi làm trực tiếp. Không bao giờ bắt đầu trên nhánh main/master nếu chưa được người phối hợp đồng ý rõ ràng.

Khi ngữ cảnh được rút gọn, nội dung hội thoại có thể không còn. Người thực hiện trực tiếp bị mất vị trí có thể lặp lại nhiệm vụ đã xong hoặc bỏ sót thay đổi chưa commit. Theo dõi tiến độ trong tệp sổ hoặc kế hoạch đã duyệt, đồng thời kiểm tra cây làm việc trước khi tiếp tục; đừng giả định đã có commit.

Không gian làm việc và sổ theo dõi được dùng chung với superpowers:subagent-driven-development — cùng thư mục, cùng định dạng — để kế hoạch có thể đổi người thực hiện giữa chừng và người mới tiếp tục từ cùng một sổ.

- Mỗi kế hoạch cần có bản ghi tiến độ riêng. Chỉ chạy tập lệnh không gian làm việc được cung cấp nếu shell hiện tại thực thi an toàn; nếu không, dùng công cụ tệp sẵn có để lưu bản ghi cạnh kế hoạch. Không ghi vào không gian làm việc của kế hoạch khác.
- Tìm sổ theo dõi của kế hoạch này tại `<workspace>/progress.md`. Nếu dòng đầu tiên ghi tên tệp kế hoạch của bạn, các nhiệm vụ có dòng `Task <N>: complete` đã HOÀN TẤT — không làm lại; tiếp tục từ nhiệm vụ đầu tiên chưa được đánh dấu. Sau khi rút gọn ngữ cảnh, hãy tin vào sổ nhưng xác minh cây làm việc thay vì cho rằng công việc trước đó đã được commit. Nếu dòng đầu của sổ ghi tên kế hoạch khác, đó là tiến độ của kế hoạch khác: để nguyên và tạo sổ mới.
- Tạo sổ theo dõi, ghi định danh ở dòng đầu tiên:
  `# SDD ledger — plan: <đường dẫn tệp kế hoạch>`.
- `git clean -fdx` sẽ xóa không gian làm việc (vùng tạm bị Git bỏ qua); nếu điều đó xảy ra, khôi phục từ `git log`.

Đọc kế hoạch một lần, ghi lại ngữ cảnh và Ràng buộc Toàn cục, rồi tạo một todo cho mỗi nhiệm vụ. Nếu kế hoạch nêu Đặc tả, hãy đọc cả tài liệu đó: đặc tả là căn cứ mà kế hoạch dựa vào; nếu kế hoạch có điểm mâu thuẫn thì ưu tiên đặc tả. Nếu không tìm được đặc tả tương ứng, hãy ghi chú vào sổ theo dõi — các quyết định đưa ra khi thiếu đặc tả chỉ là tạm thời.

**KỸ NĂNG CON BẮT BUỘC:** tải superpowers:test-driven-development ngay,
trước Nhiệm vụ 1. Kỹ năng này chi phối mọi bước trong tất cả nhiệm vụ bên dưới; kế hoạch đã ghi “viết kiểm thử thất bại trước” cũng không miễn việc đọc kỹ năng này.

Trước Nhiệm vụ 1, quét kế hoạch để tìm xung đột giữa các nhiệm vụ. Các mục Interfaces trong kế hoạch cho biết cần tìm ở đâu: với mỗi nhiệm vụ sử dụng kết quả do nhiệm vụ trước tạo ra, ghi một dòng vào sổ — nêu hai nhiệm vụ, đầu ra của nhiệm vụ trước so với phần đầu vào mà nhiệm vụ sau cần, và phát hiện của bạn. Nhiệm vụ không chia sẻ gì thì không cần ghi dòng; nếu kế hoạch không có nhiệm vụ nào chia sẻ giao diện, ghi duy nhất dòng `Pre-flight: no shared interfaces`. Dùng đặc tả làm căn cứ bắt buộc để xử lý từng xung đột phát hiện được; ghi quyết định cạnh dòng tương ứng rồi bắt đầu Nhiệm vụ 1. Chỉ kiểm tra nội dung riêng của từng nhiệm vụ khi đọc yêu cầu chi tiết của nó, không phải ở bước này.

## Chu trình xử lý nhiệm vụ

Mọi nội dung bạn in ra và mọi kết quả công cụ đều nằm lại trong ngữ cảnh cho đến hết phiên. Chuyển kết quả kiểm thử dài vào một tệp trong không gian làm việc rồi chỉ đọc phần cuối; đọc yêu cầu chi tiết, không đọc lại toàn bộ kế hoạch.

### 1. Nhận nhiệm vụ

- Chạy `scripts/task-start PLAN_FILE N` nếu môi trường hiện tại có thể thực thi. Nếu không, đọc nguyên văn nhiệm vụ trong kế hoạch và ghi các điều kiện nghiệm thu vào bản ghi tiến độ.
- Theo dõi trạng thái nhiệm vụ trong kế hoạch hoặc danh sách todo sẵn có; không bắt buộc phải có công cụ todo chuyên dụng.

Mỗi lần gọi công cụ là một lượt đọc lại toàn bộ ngữ cảnh. Ghi kết quả thực tế của từng bước đã hoàn tất; không ám chỉ đã commit nếu chưa chạy lệnh commit.

### 2. Thực hiện các bước

Các bước trong kế hoạch đã theo thứ tự ĐỎ-XANH; hãy làm theo đúng thứ tự này và áp dụng superpowers:test-driven-development đã tải ở bước thiết lập. Với bước kiểm thử, trước tiên viết mã kiểm thử rồi chạy nó. Quan sát kiểm thử thất bại là một bước thực sự, không phải thủ tục — nếu kiểm thử đạt trước khi có phần triển khai, đó là phát hiện về chính kiểm thử.

Mỗi bước chạy lệnh đều có dòng `Expected:`. Chạy lệnh, đọc đầu ra và đối chiếu. Có ba khả năng:

- **Khớp.** Chuyển sang bước tiếp theo.
- **Mã có lỗi.** Dùng superpowers:systematic-debugging. Tìm nguyên nhân; không bao giờ vá triệu chứng chỉ để đầu ra khớp với dự kiến.
- **Kế hoạch sai** — một bước mâu thuẫn với đặc tả, giao diện do nhiệm vụ trước tạo ra không khớp với đầu vào nhiệm vụ này, hoặc lệnh không thể chạy. Quyết định thay đổi nhỏ nhất để đáp ứng đặc tả, ghi vào sổ theo mẫu `Task <N>: Ruling: <phát hiện> — <quyết định và lý do>`, rồi tiếp tục. Hãy lưu quyết định trong sổ thay vì chỉ ghi nhớ: các nhiệm vụ sau có tác động đến cùng giao diện phải xem lại quyết định này.

Chỉ commit khi người dùng yêu cầu rõ ràng. Nếu không, để các thay đổi chưa commit và báo cáo bằng chứng kiểm thử.

### 3. Điều kiện hoàn tất

Trước khi ghi dòng hoàn tất nhiệm vụ vào sổ, mọi điều sau đây phải được chứng minh trong phiên này — không được suy ra chỉ vì diff có vẻ đúng:

- Mọi kiểm thử được nêu trong yêu cầu chi tiết đều tồn tại, đã chạy trong nhiệm vụ này và bạn đã đọc đầu ra.
- Lần chạy kiểm thử cuối của nhiệm vụ đã đạt. Chỉ dùng `task-done` nếu môi trường hiện tại chạy được; nếu không, ghi lệnh và kết quả bằng công cụ tệp sẵn có.
- Mọi dòng `Expected:` trong yêu cầu chi tiết đều đã được đối chiếu với đầu ra thực tế.
- Mọi sai khác so với yêu cầu chi tiết đều có dòng `Ruling:` trong sổ.

**KỸ NĂNG CON BẮT BUỘC:** superpowers:verification-before-completion quy định cách xác nhận hoàn tất. Nếu thiếu bất kỳ mục nào, nhiệm vụ chưa hoàn tất: hãy xử lý xong.

### 4. Hoàn tất nhiệm vụ

Nếu được hỗ trợ, chạy `scripts/task-done PLAN_FILE N BASE -- <lệnh kiểm thử>` của kỹ năng này từ cây làm việc. Nếu không, hãy chạy trực tiếp lệnh kiểm thử được chỉ định và ghi kết quả thực tế. Tập lệnh chỉ ghi dòng hoàn tất sau khi kiểm thử chạy đạt:

`Task <N>: complete (working-tree changes, tests: <command> → <result>)`

Lần chạy thất bại không ghi nhận gì; nhiệm vụ chưa hoàn tất. Khi đã ghi nhận, đánh dấu todo hoàn tất và chuyển sang nhiệm vụ tiếp theo.

## Rà soát cuối

Tạo gói diff/phục vụ rà soát có phạm vi rõ ràng nếu môi trường hiện tại hỗ trợ. Nếu không, hãy đối chiếu trực tiếp các tệp đã thay đổi với kế hoạch và đặc tả.

**Nếu có khả năng rà soát độc lập thực sự và được người dùng chấp thuận:** yêu cầu rà soát theo
`code-reviewer.md` của superpowers:requesting-code-review
[tại đây](../requesting-code-review/code-reviewer.md), đồng thời cung cấp đường dẫn gói rà soát, kế hoạch và đặc tả; nguyên văn mục Review Focus trong kế hoạch nếu có (những nhóm đầu vào và kiểu lỗi mà kiểm thử trong kế hoạch không bao quát — người rà soát sẽ kiểm tra từng mục); cùng đường dẫn đến các dòng `Ruling:` trong sổ để họ cân nhắc các quyết định bạn đưa ra. Chỉ dùng mô hình khả dụng mà người dùng cho phép; không gọi API trả phí hoặc bịa tên mô hình.

**Nếu không có khả năng rà soát độc lập hoặc người dùng chọn làm trực tiếp:** đọc
`code-reviewer.md` rồi tự rà soát gói như một lượt riêng sau dòng sổ của nhiệm vụ cuối. Ghi `Final review: self-review (no subagent tool)` vào sổ và nêu trong phản hồi cuối: người viết tự rà soát không hiệu quả bằng một người rà soát mới; người phối hợp sẽ quyết định mức này đã đủ trước khi merge hay chưa.

Trước khi xử lý, hãy phân loại các phát hiện. Mức độ nghiêm trọng do người rà soát gán chỉ mang tính tham khảo; quyết định cuối cùng thuộc về bạn. Danh sách “Declined to judge” cũng do bạn xử lý: mỗi dòng là một quyết định cần ghi vào sổ như khi gặp xung đột trong kế hoạch — `Final: Ruling: <hành vi người rà soát không đánh giá> — <kết quả đối với người dùng hợp lý và lý do chấp nhận hoặc xem đây là phát hiện> — <cái giá nếu sai>`. Trước tiên, phân loại lại dựa trên tác động: đặc tả là tài liệu định hướng; mức độ của phát hiện phụ thuộc vào trải nghiệm thực tế nếu phát hành, không phải đặc tả có nêu đầu vào gây ra vấn đề hay không. Nếu người rà soát đánh dấu Nhỏ chỉ vì đặc tả không đề cập, họ đã đánh giá sự im lặng của đặc tả chứ không phải tác động. Sau đó:

- **Nghiêm trọng và Quan trọng** được đưa vào lượt sửa.
- **Nhỏ** được ghi trong sổ theo mẫu `Final: minor (deferred): <tóm tắt một dòng>`
  và trong phản hồi cuối dưới mục “Vấn đề nhỏ để sau”. Vấn đề nhỏ không bao giờ được đưa vào lượt sửa hay biến thành quyết định — quyết định là cách xử lý xung đột, không phải ghi chú về đề xuất cải thiện mà bạn từ chối.

Tự sửa các phát hiện Nghiêm trọng và Quan trọng trong MỘT lượt — bạn là người triển khai. Xác minh mỗi bản sửa bằng TDD, không phải bằng người rà soát thứ hai: viết kiểm thử tái hiện phát hiện, quan sát kiểm thử thất bại, sửa để kiểm thử đạt, rồi chạy toàn bộ bộ kiểm thử. Ghi từng mục vào sổ theo mẫu `Final: fixed <phát hiện> — <tên kiểm thử> ĐỎ→XANH, bộ kiểm thử <N>/<N>`. Bản sửa không có kiểm thử đã thất bại trước đó thì chưa được xác minh; nếu toàn bộ bộ kiểm thử không đạt sau lượt sửa, lượt này chưa hoàn tất. Không yêu cầu rà soát lại: việc đó chỉ xem lại diff mà kiểm thử bao phủ đã xác nhận là “đã xử lý”, còn lần chạy toàn bộ bộ kiểm thử đã xác nhận là “không làm hỏng gì”.

Phát hiện mà bạn quyết định không sửa là một quyết định — `Final: Ruling: <phát hiện> — <lý do giữ nguyên mã> — <cái giá nếu sai>` — và phải được báo cho người phối hợp trong danh sách quyết định. Không có lượt sửa thứ hai.

## Hoàn tất

Trước khi xóa bất cứ thứ gì, hãy tập hợp mọi dòng trong sổ có `Ruling:` vào phản hồi cuối, dưới mục “Các quyết định tôi đã đưa ra”, theo đúng thứ tự và kèm cái giá nếu sai; tập hợp mọi dòng `minor (deferred)` dưới mục “Vấn đề nhỏ để sau”. Hai danh sách phải đầy đủ. Phản hồi cuối là nơi duy nhất người phối hợp biết các quyết định bạn đưa ra thay họ và các phát hiện bạn chọn không xử lý.

Khi hoàn tất, chỉ xóa các tệp tạm do kế hoạch này tạo ra nếu thao tác an toàn và được hỗ trợ. Không đụng đến không gian làm việc của dự án cùng cấp hoặc thư mục chưa rõ quyền sở hữu.

Chỉ áp dụng `finishing-a-development-branch` khi người dùng yêu cầu tích hợp hoặc dọn dẹp nhánh; nếu không, báo cáo kết quả xác minh và giữ nguyên trạng thái Git.

## Những lời ngụy biện thường gặp

| Lý do | Thực tế |
|--------|---------|
| “Tôi nhớ Nhiệm vụ N nói gì” | Bạn nhớ bản tóm tắt. Yêu cầu chi tiết có các giá trị chính xác. Hãy đọc nó. |
| “Mã trong kế hoạch đúng rồi, khỏi cần xem kiểm thử thất bại” | Kiểm thử mà bạn chưa từng thấy thất bại thì không chứng minh được gì. Quan sát nó là một bước cần làm. |
| “Tôi sẽ chạy toàn bộ bộ kiểm thử vào cuối thay vì chạy sau từng bước” | Chạy từng bước giúp bạn biết bước nào gây lỗi. Lần chạy cuối nhiệm vụ là điều kiện bắt buộc, không thay thế các lần chạy trước đó. |
| “Kế hoạch sai ở đây, tôi cứ làm điều đúng là được” | Hãy làm điều đúng và ghi quyết định vào sổ. Sai khác không được ghi lại là quyết định trong bí mật. |
| “Để tôi ghi sổ sau vài nhiệm vụ nữa” | Ngữ cảnh có thể bị rút gọn bất cứ lúc nào. Mỗi nhiệm vụ ghi một dòng, cùng lúc với commit. |
| “Để tôi hỏi ý kiến trước khi làm nhiệm vụ tiếp theo” | Họ chọn làm trực tiếp để tiết kiệm. Việc hỏi tiến độ làm mất thời gian của họ. Chỉ bốn trường hợp nêu trên mới khiến bạn phải dừng. |
| “Tôi đã đọc kỹ diff của mình; rà soát cuối là thừa” | Cùng một tác giả thì cũng có cùng điểm mù. Người rà soát là góc nhìn mới duy nhất trong lượt này. |
| “Kiểm thử chắc sẽ đạt, thay đổi này đơn giản mà” | “Chắc sẽ đạt” không phải bằng chứng. Điều kiện hoàn tất yêu cầu lệnh đã chạy và đầu ra của nó. |
| “Tác nhân con chậm và tốn kém, tôi cũng bỏ qua rà soát cuối” | Cách làm trực tiếp đã bỏ qua người rà soát từng nhiệm vụ. Rà soát toàn nhánh một lần là mức tối thiểu, không phải tối đa. |
| “Người rà soát nói Nhỏ thì vấn đề chỉ là Nhỏ” | Nhãn đó đánh giá việc đặc tả không đề cập. Hãy đánh giá tác động lên người dùng, phân loại lại rồi quyết định. |
| “Cách sửa quá rõ, không cần kiểm thử thất bại trước” | Kiểm thử thất bại là bằng chứng duy nhất cho thấy phát hiện là có thật và đã được xử lý. Nếu không có nó, bạn chỉ có diff và hy vọng. |
| “Tôi sẽ sửa luôn các lỗi nhỏ khi đang làm” | Mỗi lỗi nhỏ bạn sửa đều cần một kiểm thử, một bản sửa và một lần chạy toàn bộ bộ kiểm thử mà người phối hợp chưa yêu cầu. Ghi lại để họ quyết định. |
