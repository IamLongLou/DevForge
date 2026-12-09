# Hướng dẫn dùng công cụ minh họa trực quan

Công cụ tìm ý tưởng bằng hình ảnh chạy trên trình duyệt, dùng để trình bày bản mẫu, sơ đồ và các phương án.

## Khi nào nên dùng

Quyết định cho từng câu hỏi, không phải cho cả phiên. Hãy tự hỏi: **người dùng có hiểu rõ hơn khi xem trực quan thay vì đọc không?**

**Chỉ dùng bản xem trước trong trình duyệt** khi người dùng đồng ý và môi trường hiện tại có thể chạy bản xem trước, đồng thời giúp người dùng truy cập được. Nếu không, hãy dùng phác họa bằng văn bản, bảng hoặc sơ đồ. Dùng bản xem trước trình duyệt khi bản thân nội dung có tính trực quan:

- **Bản mẫu giao diện** — khung sườn, bố cục, cấu trúc điều hướng, thiết kế thành phần
- **Sơ đồ kiến trúc** — thành phần hệ thống, luồng dữ liệu, sơ đồ quan hệ
- **So sánh trực quan cạnh nhau** — so sánh hai bố cục, bảng màu hoặc hướng thiết kế
- **Tinh chỉnh thiết kế** — khi câu hỏi liên quan đến diện mạo, khoảng cách hoặc thứ bậc thị giác
- **Quan hệ không gian** — máy trạng thái, lưu đồ, quan hệ thực thể được thể hiện bằng sơ đồ

**Dùng cửa sổ dòng lệnh** khi nội dung là văn bản hoặc bảng:

- **Câu hỏi về yêu cầu và phạm vi** — “X có nghĩa là gì?”, “những tính năng nào nằm trong phạm vi?”
- **Lựa chọn khái niệm A/B/C** — chọn giữa các cách tiếp cận được mô tả bằng lời
- **Danh sách đánh đổi** — ưu/nhược điểm, bảng so sánh
- **Quyết định kỹ thuật** — thiết kế API, mô hình hóa dữ liệu, chọn hướng kiến trúc
- **Câu hỏi làm rõ** — câu hỏi cần trả lời bằng lời, không phải bằng sở thích trực quan

Câu hỏi *về* giao diện không mặc nhiên là câu hỏi trực quan. “Bạn muốn loại trình hướng dẫn nào?” là câu hỏi khái niệm — dùng cửa sổ dòng lệnh. “Bạn thích bố cục trình hướng dẫn nào trong các lựa chọn này?” là câu hỏi trực quan — dùng trình duyệt.

## Cách hoạt động

Máy chủ theo dõi một thư mục để tìm tệp HTML và cung cấp tệp mới nhất cho trình duyệt. Bạn ghi nội dung HTML vào `screen_dir`; người dùng xem nội dung đó trong trình duyệt và có thể nhấp để chọn phương án. Các lựa chọn được ghi vào `state_dir/events` để bạn đọc ở lượt tiếp theo.

**Đoạn nội dung và tài liệu HTML hoàn chỉnh:** Nếu tệp HTML bắt đầu bằng `<!DOCTYPE` hoặc `<html`, máy chủ sẽ cung cấp nguyên trạng (chỉ chèn thêm tập lệnh hỗ trợ). Nếu không, máy chủ tự bọc nội dung bằng mẫu khung — thêm đầu trang, giao diện CSS, trạng thái kết nối và toàn bộ hạ tầng tương tác. **Mặc định hãy viết các đoạn nội dung.** Chỉ viết tài liệu HTML hoàn chỉnh khi cần kiểm soát toàn bộ trang.

## Bắt đầu phiên

```bash
# Chỉ khởi chạy SAU KHI người dùng duyệt dùng công cụ. --open tự mở trình duyệt ở
# màn hình đầu tiên; --project-dir lưu bản mẫu và cho phép khởi động lại cùng cổng.
bash scripts/start-server.sh --project-dir /path/to/project --open

# Trả về: {"type":"server-started","port":52341,
#           "url":"http://localhost:52341/?key=ab12…",
#           "screen_dir":"/path/to/project/.superpowers/brainstorm/12345-1706000000/content",
#           "state_dir":"/path/to/project/.superpowers/brainstorm/12345-1706000000/state"}
```

Lưu `screen_dir` và `state_dir` từ kết quả trả về. Khi dùng `--open`, trình duyệt sẽ tự mở lúc bạn đưa màn hình đầu tiên lên — không cần yêu cầu người dùng tự mở, nhưng vẫn cung cấp URL dự phòng (môi trường không giao diện/điều khiển từ xa sẽ không tự mở).

**URL có chứa khóa phiên (`?key=…`).** Máy chủ từ chối mọi yêu cầu không có khóa, vì vậy luôn cung cấp cho người dùng URL **đầy đủ** trong trường `url` — không bao giờ bỏ phần truy vấn và không bao giờ chỉ đưa địa chỉ dạng `http://host:port`. Khóa này kiểm soát quyền truy cập HTTP và WebSocket, ngăn thẻ trình duyệt ngoài ý muốn hoặc máy khác trong mạng đọc màn hình hay chèn sự kiện. Sau lần tải đầu tiên, trình duyệt ghi nhớ khóa bằng cookie nên có thể tải lại trang và tài nguyên `/files/*` mà không cần gửi lại khóa.

**Tìm thông tin kết nối:** Máy chủ ghi dữ liệu JSON lúc khởi động vào `$STATE_DIR/server-info`. Nếu khởi chạy máy chủ ở chế độ nền và không lưu đầu ra chuẩn, hãy đọc tệp đó để lấy URL và cổng. Khi dùng `--project-dir`, hãy tìm thư mục phiên trong `<project>/.superpowers/brainstorm/`.

**Lưu ý:** Truyền thư mục gốc của dự án qua `--project-dir` để bản mẫu được lưu trong `.superpowers/brainstorm/` và còn nguyên sau khi khởi động lại máy chủ. Nếu không, tệp được lưu trong `/tmp` và sẽ bị dọn. Nhắc người dùng thêm `.superpowers/` vào `.gitignore` nếu chưa có.

**Khởi chạy máy chủ:** Trình khởi chạy mẫu là tập lệnh Bash. Chỉ chạy khi Bash
và cơ chế quản lý tiến trình được hỗ trợ thực sự có sẵn; điều chỉnh lệnh cho
trình bao hiện tại thay vì dán cú pháp Bash vào một trình bao khác. Không cài
thêm trình bao hoặc giả định có công cụ chạy nền chỉ để phục vụ bản xem trước
tùy chọn này. Nếu không thể duy trì máy chủ một cách an toàn, hãy dùng phác họa
bằng văn bản. Nếu máy chủ đã chạy nhưng trợ lý không thể điều khiển trình duyệt,
hãy cung cấp cho người dùng URL phiên đầy đủ để họ tự mở.

Nếu trình duyệt không truy cập được URL (thường gặp trong môi trường từ xa hoặc vùng chứa), hãy liên kết với máy chủ không phải địa chỉ vòng lặp nội bộ:

```bash
bash scripts/start-server.sh \
  --project-dir /path/to/project \
  --host 0.0.0.0 \
  --url-host localhost
```

Dùng `--url-host` để chọn tên máy chủ được in trong JSON URL trả về.
Câu lệnh trong hướng dẫn này là ví dụ Bash; hãy chuyển đổi chúng cho trình bao
hiện tại và không bao giờ khẳng định bản xem trước đang hoạt động trước khi máy
chủ xác nhận.

## Quy trình lặp

1. **Kiểm tra máy chủ còn hoạt động**, sau đó **ghi HTML** vào tệp mới trong `screen_dir`:
   - **Bắt buộc: xác nhận máy chủ còn hoạt động trước khi nhắc đến URL hoặc đưa màn hình lên.** Kiểm tra `$STATE_DIR/server-info` có tồn tại và `$STATE_DIR/server-stopped` không tồn tại. Nếu máy chủ đã tắt, khởi động lại bằng `start-server.sh` với **cùng `--project-dir`** — máy chủ dùng lại cổng cũ, vì vậy thẻ đang mở của người dùng sẽ tự kết nối lại (hiện lớp phủ “tạm dừng” khi máy chủ ngừng hoạt động); không cần gửi URL mới. Máy chủ tự thoát sau 4 giờ không hoạt động (có thể cấu hình bằng `--idle-timeout-minutes`).
   - Dùng tên tệp có ý nghĩa: `platform.html`, `visual-style.html`, `layout.html`.
   - **Không bao giờ dùng lại tên tệp** — mỗi màn hình phải nằm trong một tệp mới.
   - Dùng công cụ tạo tệp — **không dùng cat/heredoc** (làm cửa sổ dòng lệnh rối).
   - Máy chủ tự động cung cấp tệp mới nhất.

2. **Cho người dùng biết điều gì sẽ xuất hiện rồi kết thúc lượt:**
   - Nhắc lại URL cho họ ở mỗi bước, không chỉ ở bước đầu.
   - Tóm tắt ngắn nội dung trên màn hình (ví dụ: “Đang hiển thị 3 phương án bố cục trang chủ”).
   - Đề nghị họ phản hồi trong cửa sổ dòng lệnh: “Hãy xem thử rồi cho tôi biết ý kiến. Nếu muốn, hãy nhấp để chọn một phương án.”

3. **Ở lượt kế tiếp** — sau khi người dùng phản hồi trong cửa sổ dòng lệnh:
   - Đọc `$STATE_DIR/events` nếu tệp tồn tại — tệp chứa tương tác của người dùng trong trình duyệt (nhấp, lựa chọn) theo từng dòng JSON.
   - Kết hợp nội dung này với tin nhắn trong cửa sổ dòng lệnh để có đủ thông tin.
   - Tin nhắn trong cửa sổ dòng lệnh là phản hồi chính; `state_dir/events` cung cấp dữ liệu tương tác có cấu trúc.

4. **Lặp lại hoặc chuyển tiếp** — nếu phản hồi khiến màn hình hiện tại cần thay đổi, hãy ghi vào tệp mới (ví dụ: `layout-v2.html`). Chỉ chuyển sang câu hỏi tiếp theo sau khi bước hiện tại đã được xác nhận.

5. **Dọn màn hình khi quay lại cửa sổ dòng lệnh** — nếu bước tiếp theo không cần trình duyệt (ví dụ: câu hỏi làm rõ, thảo luận về sự đánh đổi), hãy đưa màn hình chờ lên để xóa nội dung cũ:

   ```html
   <!-- tên tệp: waiting.html (hoặc waiting-2.html, v.v.) -->
   <div style="display:flex;align-items:center;justify-content:center;min-height:60vh">
     <p class="subtitle">Tiếp tục trong cửa sổ dòng lệnh...</p>
   </div>
   ```

   Việc này giúp người dùng không còn nhìn vào lựa chọn đã được chốt trong khi cuộc trò chuyện đã chuyển chủ đề. Khi có câu hỏi trực quan tiếp theo, hãy đưa tệp nội dung mới lên như thường lệ.

6. Lặp lại cho đến khi hoàn tất.

## Viết các đoạn nội dung

Chỉ viết nội dung sẽ nằm bên trong trang. Máy chủ tự động bọc nội dung bằng mẫu khung (đầu trang, giao diện CSS, trạng thái kết nối và toàn bộ hạ tầng tương tác).

**Ví dụ tối giản:**

```html
<h2>Bố cục nào phù hợp hơn?</h2>
<p class="subtitle">Hãy cân nhắc khả năng đọc và thứ bậc thị giác</p>

<div class="options">
  <div class="option" data-choice="a" onclick="toggleSelect(this)">
    <div class="letter">A</div>
    <div class="content">
      <h3>Một cột</h3>
      <p>Trải nghiệm đọc gọn gàng, tập trung</p>
    </div>
  </div>
  <div class="option" data-choice="b" onclick="toggleSelect(this)">
    <div class="letter">B</div>
    <div class="content">
      <h3>Hai cột</h3>
      <p>Thanh điều hướng bên cạnh nội dung chính</p>
    </div>
  </div>
</div>
```

Chỉ cần vậy. Không cần thẻ `<html>`, CSS hay `<script>`. Máy chủ cung cấp tất cả những thành phần đó.

## Các lớp CSS có sẵn

Mẫu khung cung cấp các lớp CSS sau cho nội dung:

### Phương án (lựa chọn A/B/C)

```html
<div class="options">
  <div class="option" data-choice="a" onclick="toggleSelect(this)">
    <div class="letter">A</div>
    <div class="content">
      <h3>Tiêu đề</h3>
      <p>Mô tả</p>
    </div>
  </div>
</div>
```

**Chọn nhiều phương án:** Thêm `data-multiselect` vào vùng chứa để cho phép người dùng chọn nhiều phương án. Mỗi lần nhấp sẽ bật/tắt kiểu hiển thị đã chọn của mục đó.

```html
<div class="options" data-multiselect>
  <!-- cùng cấu trúc phương án — người dùng có thể chọn/bỏ chọn nhiều mục -->
</div>
```

### Thẻ (thiết kế trực quan)

```html
<div class="cards">
  <div class="card" data-choice="design1" onclick="toggleSelect(this)">
    <div class="card-image"><!-- nội dung bản mẫu --></div>
    <div class="card-body">
      <h3>Tên</h3>
      <p>Mô tả</p>
    </div>
  </div>
</div>
```

### Vùng chứa bản mẫu

```html
<div class="mockup">
  <div class="mockup-header">Xem trước: Bố cục bảng điều khiển</div>
  <div class="mockup-body"><!-- mã HTML bản mẫu của bạn --></div>
</div>
```

### Chế độ xem chia đôi (cạnh nhau)

```html
<div class="split">
  <div class="mockup"><!-- bên trái --></div>
  <div class="mockup"><!-- bên phải --></div>
</div>
```

### Ưu/nhược điểm

```html
<div class="pros-cons">
  <div class="pros"><h4>Ưu điểm</h4><ul><li>Lợi ích</li></ul></div>
  <div class="cons"><h4>Nhược điểm</h4><ul><li>Bất lợi</li></ul></div>
</div>
```

### Thành phần mô phỏng (khối cấu tạo khung sườn)

```html
<div class="mock-nav">Logo | Trang chủ | Giới thiệu | Liên hệ</div>
<div style="display: flex;">
  <div class="mock-sidebar">Điều hướng</div>
  <div class="mock-content">Vùng nội dung chính</div>
</div>
<button class="mock-button">Nút thao tác</button>
<input class="mock-input" placeholder="Trường nhập liệu">
<div class="placeholder">Vùng giữ chỗ</div>
```

### Kiểu chữ và phân đoạn

- `h2` — tiêu đề trang
- `h3` — tiêu đề phân đoạn
- `.subtitle` — dòng chữ phụ bên dưới tiêu đề
- `.section` — khối nội dung có lề dưới
- `.label` — nhãn nhỏ viết hoa

## Định dạng sự kiện trình duyệt

Khi người dùng nhấp vào các phương án trong trình duyệt, tương tác của họ được ghi vào `$STATE_DIR/events` (mỗi dòng là một đối tượng JSON). Tệp sẽ tự động được xóa khi bạn đưa màn hình mới lên.

```jsonl
{"type":"click","choice":"a","text":"Phương án A - Bố cục đơn giản","timestamp":1706000101}
{"type":"click","choice":"c","text":"Phương án C - Lưới phức tạp","timestamp":1706000108}
{"type":"click","choice":"b","text":"Phương án B - Kết hợp","timestamp":1706000115}
```

Toàn bộ luồng sự kiện cho thấy quá trình người dùng xem xét các phương án — họ có thể nhấp vào nhiều phương án trước khi quyết định. Sự kiện `choice` cuối cùng thường là lựa chọn chốt, nhưng cách họ nhấp có thể cho thấy sự do dự hoặc sở thích đáng để hỏi thêm.

Nếu `$STATE_DIR/events` không tồn tại, người dùng chưa tương tác với trình duyệt — chỉ sử dụng nội dung họ gửi trong cửa sổ dòng lệnh.

## Mẹo thiết kế

- **Điều chỉnh độ hoàn thiện theo câu hỏi** — dùng khung sườn cho câu hỏi bố cục, dùng bản trau chuốt cho câu hỏi về độ trau chuốt.
- **Giải thích câu hỏi trên mỗi trang** — chẳng hạn “Bố cục nào trông chuyên nghiệp hơn?” thay vì chỉ nói “Hãy chọn một”.
- **Lặp lại trước khi chuyển tiếp** — nếu phản hồi làm thay đổi màn hình hiện tại, hãy tạo phiên bản mới.
- Mỗi màn hình tối đa **2–4 phương án**.
- **Dùng nội dung thật khi cần thiết** — với danh mục ảnh, hãy dùng ảnh thực tế (Unsplash). Nội dung giữ chỗ có thể che khuất vấn đề thiết kế.
- **Giữ bản mẫu đơn giản** — tập trung vào bố cục và cấu trúc, không cần chính xác đến từng điểm ảnh.

## Đặt tên tệp

- Dùng tên có ý nghĩa: `platform.html`, `visual-style.html`, `layout.html`.
- Không bao giờ dùng lại tên tệp — mỗi màn hình phải là một tệp mới.
- Với các lần lặp, thêm hậu tố phiên bản như `layout-v2.html`, `layout-v3.html`.
- Máy chủ cung cấp tệp có thời gian sửa đổi mới nhất.

## Dọn dẹp

```bash
bash scripts/stop-server.sh $SESSION_DIR
```

Nếu phiên dùng `--project-dir`, các tệp bản mẫu được lưu trong `.superpowers/brainstorm/` để tham khảo sau này. Chỉ các phiên trong `/tmp` mới bị xóa khi dừng.

## Tài liệu tham khảo

- Mẫu khung (tài liệu tham khảo CSS): `scripts/frame-template.html`
- Tập lệnh hỗ trợ (phía trình duyệt): `scripts/helper.js`
