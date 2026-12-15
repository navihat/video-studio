---
name: "short-video-2d"
description: "Viết kịch bản và dựng video dọc 9:16 phong cách hoạt hình 2D phẳng (người que, thẻ nghiên cứu, nhãn cam, phụ đề theo từ) để review sách/sản phẩm affiliate. Dùng khi tạo ảnh cảnh hoặc video ngắn theo phong cách này."
---

# Short video 2D — phong cách hoạt hình phẳng cho video review sách / affiliate

Skill này mô tả **toàn bộ phong cách 2D** đã được duyệt qua nhiều vòng: cách viết kịch bản, quy chuẩn hình ảnh (SVG 1080x1920), chuyển động (Remotion), giọng đọc, phụ đề, kiểm tra chất lượng. Dùng nó làm "bản thiết kế" khi hệ thống tạo ảnh và video sinh nội dung mới.

Ngôn ngữ đầu ra: **tiếng Việt**. Trao đổi với người dùng: xưng "tôi" / "bạn", ngắn gọn, có cấu trúc.

---

## Áp dụng trong dự án này

Phần này đã chốt cho dự án `videos_generate` và **ưu tiên cao hơn** các mục bên dưới khi mâu thuẫn.

- **Chạy local hoàn toàn.** Giọng đọc, ảnh và dựng video chạy trên máy chủ của dự án; sản phẩm không dùng dịch vụ đám mây (edge-tts, v.v.). Đọc trang sản phẩm và kiểm tra nghiên cứu bằng web search là việc của Claude lúc soạn kịch bản, không nằm trong sản phẩm.
- **Một video = một dự án** ở `backend/data/projects/<id>/`, mô tả bằng `manifest.json` (`kind: "knowledge"` cho kiểu review sách/sản phẩm này). Các cảnh nối liền nhau, thời gian lấy từ giọng đọc. Cấu trúc đầy đủ ở README và `backend/app/modules/projects/schemas.py`.
- **Khung** 1080×1920, 30fps (`manifest.format`).
- **Giọng đọc:** VieNeu-TTS qua `/api/narrations`, gắn vào dự án bằng `PUT /api/projects/{id}/narration` (mục 4).
- **Ảnh:** `/api/images` (FLUX.2 klein), cỡ "Dọc 9:16" 576×1024 (mục 2).
- **Dựng:** thư mục `remotion/`, composition `Story`, lệnh `node render.mjs <id-dự-án>` (mục 3 và 5).
- **Font:** Be Vietnam Pro (`backend/assets/fonts`) cho chữ do Remotion vẽ. Không dùng Arial/Inter ở đó, không tải font từ CDN.
- **Vùng an toàn:** hook và nhãn ở y 0–440, hình chính 450–1300, phụ đề 1300–1560 (tâm y 1430), chữ nằm trong x 110–970. Khớp `remotion/src/Subtitles.jsx`.

---

## 0. Quy trình tổng

1. **Nhận đầu vào:** link sản phẩm (Shopee…) và ý tưởng (nếu có). Đọc trang sản phẩm: tên, tác giả, nội dung chính, ảnh thật.
2. **Gửi 3 ý tưởng, mỗi ý 1 dòng** (hook + tình huống). Người dùng chọn một.
3. **Viết kịch bản đầy đủ** theo mục 1, trình bày bằng bảng `# | Lời thoại | Hình / nhãn`. Chờ duyệt.
4. **Kiểm tra lại mọi nghiên cứu được trích dẫn** (tên, năm, kết quả) bằng web search trước khi dựng.
5. **Tạo hình từng cảnh** theo mục 2: nhập lời đọc và mô tả ảnh vào dự án, ảnh tạo qua `/api/images`.
6. **Tạo giọng đọc** và gắn vào dự án theo mục 4; thời gian từng cảnh và phụ đề tự có từ đó.
7. **Xem trước** 1 khung mỗi cảnh, ghép ngang thành 1 ảnh, kiểm tra theo checklist ở mục 6. Sửa xong mới render.
8. **Render, nén, viết caption** đăng bài theo mục 5.

---

## 1. Kịch bản

### 1.1 Nguyên tắc bắt buộc
- **Độ dài 1–2 phút** (khoảng 230–330 từ đọc, 10–16 cảnh). Mỗi cảnh 1–3 câu, dài 4–10 giây.
- **Hook mạnh trong 3 giây đầu.** Hook phải gây tò mò, đi ngược thói quen hoặc hứa một kết quả cụ thể. Không mở bằng việc dựng tình huống chậm rãi.
  - Tốt: "Có một kiểu câu hỏi khiến người cứng đầu nhất cũng phải tự nghi ngờ chính mình."
  - Tốt: "Cả team họp hai tiếng, chốt kế hoạch. Ai cũng gật đầu. Ba tuần sau, mọi thứ đổ bể."
- **Tình huống thực tế, phổ biến, cấp thiết**: công việc, giao tiếp, tình huống khó xử hằng ngày. Không dùng tình huống xa vời, phi lý hoặc coi thường người trong cuộc (ví dụ bị loại: "bố mẹ tin tin giả chữa bệnh").
- **Giải pháp phải đúng lõi của sách.** Sách tư duy → dạy *cách nghĩ*, không phải mẹo ứng xử. Sách về đặt câu hỏi → dạy *câu hỏi phản biện thật*, không phải cách nói khéo. Sách kỹ năng giao tiếp → mới được dạy cách nói.
- **Dạy cơ chế, không chỉ đưa mẹo.** Mỗi cách làm phải kèm *vì sao nó hiệu quả*. Giải pháp chung chung ("hãy bình tĩnh", "hãy làm CV đẹp hơn") bị coi là không hữu ích.
- **Dễ hiểu**, câu ngắn, ít con số. Nếu có số thì chỉ 1 số nổi bật mỗi cảnh.
- **Không khẳng định sách có nội dung cụ thể** khi chưa kiểm tra. Dùng: "Những cách nghĩ như vậy nằm trong cuốn…", "Nguyên tắc… nằm trong cuốn…".
- **Nghiên cứu phải thật và không phóng đại.** Ghi đúng tác giả, năm và kết quả. Nếu kết quả đã bị nghiên cứu sau thách thức, chỉ nói phần chắc chắn (ví dụ "bớt chắc chắn" thay vì "đổi quan điểm").
- **CTA cố định ở cảnh cuối:** "… Link mua ở góc trái màn hình."

### 1.2 Cấu trúc chuẩn (video sách)
| Phần | Cảnh | Nội dung | Nhãn trên màn hình |
|---|---|---|---|
| Hook | 1 | Câu gây tò mò hoặc khoảnh khắc gây sốc | (tiêu đề hook ở trên cùng) |
| Tình huống | 1–2 | Chuyện ai cũng từng gặp, có hệ quả cụ thể | — |
| Niềm tin sai | 1 | "Chúng ta hay tin rằng…" | `NIỀM TIN SAI` |
| Cơ chế | 1 | Giải thích *vì sao* bằng một hình ảnh so sánh (não như luật sư bào chữa; phản bác như tấn công khiến người ta dựng tường) | `CƠ CHẾ` |
| Nghiên cứu | 1–3 | Tên, năm, thí nghiệm, kết quả, viết dạng kể chuyện | `NGHIÊN CỨU` |
| Cách làm / cách nghĩ | 3–4 | Mỗi cách: hành động cụ thể + vì sao hiệu quả | `CÁCH 1: NGHĨ NGƯỢC`, `CÂU HỎI 2: TỪNG BƯỚC`… |
| Kết vòng | 1 | Quay lại tình huống mở đầu, giờ được giải quyết | — |
| Câu chốt + CTA | 1 | Câu đáng nhớ + "…nằm trong cuốn X. Link mua ở góc trái màn hình." | — |

Nếu cần đưa phản ứng sai (khi không có phần nghiên cứu), dùng cách viết tự nhiên sau, **không** đánh số "Cách 1/2/3" trong lời đọc:
- "Bạn định… nhưng…"
- "Nhiều người sẽ… nhưng…"
- "Có người khéo léo hơn sẽ… nhưng…"

### 1.3 Ví dụ kịch bản đã duyệt (rút gọn)
**Tư Duy Ngược + Tư Duy Mở (99 giây):** "Cả team họp hai tiếng, chốt kế hoạch… ba tuần sau đổ bể" → người thấy lỗi không dám nói → NIỀM TIN SAI: "kế hoạch kỹ + nhiều người đồng ý = chắc thắng" → CƠ CHẾ: não như luật sư bào chữa → NGHIÊN CỨU: Mitchell, Russo & Pennington (1989), tưởng tượng sự việc *đã* xảy ra giúp nghĩ ra nhiều lý do hơn khoảng 30%; Gary Klein và pre-mortem → CÁCH 1: "Giả sử 6 tháng nữa dự án thất bại, vì sao?" (biến luật sư thành thám tử) → CÁCH 2: "Làm sao để chắc chắn thất bại?" (cái sai dễ thấy hơn) → CÁCH 3: "Nếu người phản đối đúng, họ đúng ở đâu?" → kết vòng ở phòng họp → CTA.

**Phương Pháp Đặt Câu Hỏi Của Socrates (109 giây):** hook "Có một kiểu câu hỏi khiến người cứng đầu nhất cũng phải tự nghi ngờ chính mình" → sếp muốn chuyển hết sang chatbot AI, bạn phản bác thì sếp càng bảo vệ → NIỀM TIN SAI: lý lẽ mạnh hơn sẽ khiến người ta đổi ý → CƠ CHẾ: phản bác giống tấn công, người ta dựng tường → NGHIÊN CỨU: Rozenblit & Keil (2002, Yale) về ảo tưởng hiểu biết với ví dụ khóa kéo; Fernbach và cộng sự (2013): hỏi "vì sao bạn ủng hộ" thì người ta giữ nguyên, hỏi "nó chạy cụ thể thế nào" thì họ bớt chắc chắn → 4 CÂU HỎI: làm rõ, từng bước, soi giả định, hệ quả → sếp tự đề xuất thử nghiệm nhỏ → câu chốt "Không phải người nói hay nhất, mà là người hỏi đúng nhất" → CTA.

### 1.4 Kịch bản trong dự án
Kịch bản nằm trong `manifest.json` của dự án (ghi bằng `PUT /api/projects/{id}/storyboard`), không có file JSON riêng.

| Ý trong kịch bản | Trường trong manifest |
|---|---|
| Tiêu đề hook | `title` |
| Lời đọc của cảnh | `scenes[].text` |
| Mô tả hình (tiếng Anh, cho FLUX) | `scenes[].props.prompt` |
| Phong cách chung (bảng màu, kiểu vẽ, màu áo từng vai) | `images.system_prompt` |
| Nhãn trên màn hình (`label`) | chưa có trường; thêm `props.label` khi làm LabelChip |
| Giọng đọc | `scenes[].voice`, ghi khi gắn giọng đọc |

- `title` hiện thành khung hook ở đầu video. Viết ≤ 60 ký tự, dạng câu hỏi hoặc mệnh đề gây tò mò.
- `label` (khi có) VIẾT HOA, ≤ 22 ký tự.
- Lời đọc: viết số sao cho TTS đọc tự nhiên. Tránh ký hiệu lạ và ngoặc kép lồng nhau.

---

## 2. Hình ảnh: 2D phẳng 1080x1920 (đặc tả SVG)

> **Trong dự án này** hình cảnh do FLUX.2 klein vẽ qua `/api/images`, không phải SVG. Dùng mục 2.1–2.3 và 2.5–2.6 làm đặc tả bố cục, bảng màu và công thức cảnh: đưa bảng màu, kiểu vẽ, màu áo từng vai vào `images.system_prompt`, mô tả cảnh bằng tiếng Anh trong `props.prompt`, và dùng ảnh mẫu để giữ nhân vật nhất quán. Mô hình ảnh dễ vẽ sai dấu tiếng Việt, nên chữ (nhãn, thẻ nghiên cứu, câu chốt) để Remotion vẽ thay vì đưa vào prompt. Mục 2.4 (thông số người que) chỉ dùng khi tự vẽ SVG.
>
> **Chưa có đường đưa SVG hoặc ảnh thật vào dự án:** API chỉ nhận ảnh do `/api/images` tạo. Quy tắc ảnh sản phẩm ở mục 2.7 vẫn giữ nguyên; cần thêm chức năng tải ảnh lên trước khi dùng được.

### 2.1 Bố cục khung (bắt buộc)
| Vùng (y) | Dùng cho |
|---|---|
| 0–440 | Khung hook (2,5 giây đầu) và nhãn LabelChip (khoảng y 290–380). **Để trống.** |
| 450–1300 | **Vùng hình chính:** nhân vật, bảng, thẻ, biểu tượng |
| 1300–1560 | **Vùng phụ đề.** Không đặt chữ hoặc chi tiết quan trọng |
| 1560–1920 | Sàn, nền. Riêng cảnh CTA có mũi tên chỉ xuống góc trái |

Video có zoom Ken Burns tới 1.18 lần cộng punch 7%, nên **chữ phải nằm trong x 110–970**. Mặt đất (`ground`) đặt ở y=1300, chân nhân vật ở y=1290.

### 2.2 Bảng màu
| Tên | Mã | Dùng cho |
|---|---|---|
| INK | `#1f2937` | Nét vẽ, chữ chính |
| ORANGE | `#f97316` | Nhãn, điểm nhấn, mũi tên chú thích, ô từ đang đọc |
| RED | `#ef4444` | Sai, nguy hiểm, dấu X, gạch bỏ, con dấu |
| GREEN | `#16a34a` | Đúng, dấu check |
| YELLOW | `#facc15` | Khung hook, LINK MUA, dấu hỏi, kết quả chốt trên thẻ |
| GRAY | `#6b7280` | Chữ phụ, nhãn trung tính |
| Nền câu chuyện | gradient `#fffbeb` → `#fde68a`, sàn `#fcd34d` | Hầu hết các cảnh |
| Nền tối | gradient `#0f172a` → `#1e293b` | Thẻ nghiên cứu, cảnh suy nghĩ |
| Nền kết | gradient `#0f172a` → `#312e81` | Câu chốt, CTA |
| Nền thẻ | `#111827`, viền `#f97316` dày 8 | Thẻ nghiên cứu |

**Màu áo phân vai:** bạn (nhân vật chính) `#facc15`, đồng nghiệp hoặc người khác `#93c5fd`, sếp `#374151` kèm cà vạt đỏ, trẻ em `#f9a8d4`, người lạ đáng ngờ đội mũ trùm xám.

### 2.3 Chữ
- Chữ trong hình SVG: Arial/Helvetica, **đậm 800**, căn giữa. Chữ do Remotion vẽ dùng Be Vietnam Pro (mục 3).
- Cỡ chữ: tiêu đề trong cảnh 70–92; nội dung bảng 46–58; chữ trong bong bóng 54–64; chữ phụ 46–50.
- Mỗi dòng ≤ 26 ký tự. Mỗi cảnh tối đa khoảng 4 dòng chữ.
- **Luôn thoát ký tự XML**: `&` → `&amp;` (ví dụ "Rozenblit &amp; Keil"). Một ký tự `&` chưa thoát sẽ làm hỏng SVG và cảnh đó lỗi khi render.

### 2.4 Nhân vật người que (thông số để tái tạo)
Hàm `figure(x, yf, h, pose, face, face_dir, apron, …)`: `x` là tâm, `yf` là mặt đất, `h` là chiều cao (thường 290–460).
- Đầu: bán kính `r = 0.13h`, tâm ở `yf - h + r`, màu `#fff7ed`, viền INK dày `w = max(9, 0.03h)`.
- Cổ ở đáy đầu. Hông ở `yf - 0.40h`. Vai nằm cách cổ 18% đoạn cổ–hông.
- Chân dài `0.40h`, góc lệch so với phương thẳng đứng (độ): stand ±18, walk −28/22, run −45/40.
- Tay dài `A = 0.30h`, gồm 2 góc (độ, 0 = ngang về phía mặt nhìn, nhân với `face_dir`):
  - stand 115/65
  - walk 130/50
  - run 160/20
  - point 120/−5 (×1.15)
  - wave 120/−55
  - arms_up −130/−50
  - talk 115/−20
  - sad 100/80 (×0.9)
  - shrug −150/−30 (×0.8)
  - hug 20/5
  - read 30/10 (×0.8)
- Áo: hình thang từ vai tới hông, rộng `±0.10h` ở vai và `±0.14h` ở hông, độ trong 0.85, màu theo vai trò.
- Mắt: 2 chấm bán kính `max(4, 0.11r)`, cách tâm `±0.38r`, cao hơn tâm `0.12r`, lệch `0.12r` theo hướng nhìn.
- Miệng:
  - `smile`: cung cong lên
  - `sad`: cung cong xuống
  - `o`: chấm tròn, dùng cho ngạc nhiên hoặc hốt hoảng
  - `flat`: gạch ngang, dùng cho bối rối hoặc nghiêm
- Phụ kiện: `pigtails` (bím tóc 2 bên), `cap` (mũ lưỡi trai), `hood` (mũ trùm, đầu xám, mắt trắng), `backpack` (cặp), `tie` (cà vạt đỏ cho sếp).
- Biểu cảm theo nội dung: nỗi lo → `sad` hoặc `flat`; bị bất ngờ → `o`; đã giải quyết → `smile` kèm `wave` hoặc `arms_up`.

### 2.5 Thư viện biểu tượng
- **Bong bóng thoại:** chữ nhật bo góc 40, nền trắng, viền 6, có đuôi tam giác chỉ vào miệng người nói.
- **Thẻ nghiên cứu:** chữ nhật 900x660 tại x=90, y=540, bo 34, nền `#111827`, viền cam 8. Bên trong: năm (cam, 60) → tên tác giả (trắng, 58) → đường kẻ `#374151` → 2 dòng phát hiện (`#e5e7eb`, 48) → 1 dòng kết quả chốt (vàng, 48).
- **Niềm tin sai:** "A" / "+" / "B" / "= KẾT QUẢ?" (cam) bị gạch đỏ dày 16, bên dưới là chữ **SAI** đỏ cỡ 110.
- **Câu chốt:** "Không phải người" / ~~NÓI HAY NHẤT~~ (xám, gạch đỏ) / "mà là người" / **HỎI ĐÚNG NHẤT** (vàng 92), trên nền kết.
- **Khung câu hỏi đánh số:** chữ nhật trắng 860x420 tại y=480, có vòng tròn cam đánh số ở góc trái trên, 3 dòng câu hỏi cỡ 50. Bên dưới là "bạn" (talk) và người nghe.
- **Con dấu:** chữ nhật xoay −14°, nền trắng mờ 0.92, viền đỏ 14, chữ đỏ 90 (ĐỔ BỂ, THẤT BẠI…).
- **Danh sách có tick:** bảng trắng, tiêu đề 2 dòng (dòng 2 màu đỏ), mỗi dòng có ô vuông với tick đỏ ("đang mắc phải") hoặc tick xanh.
- **Các biểu tượng khác:** dấu hỏi (tròn vàng), X đỏ dày 34, check (tròn xanh, tick trắng), tam giác cảnh báo vàng có "!", kính lúp, mũi tên (nét liền hoặc đứt), tường gạch đỏ (ẩn dụ phòng thủ, bế tắc), biểu đồ cột, bảng trắng kế hoạch, bàn họp, ghế, điện thoại có tin nhắn và chấm đỏ thông báo, đồng hồ, nhà, trái tim.
- **Lưới check có 1 X khoanh cam:** ẩn dụ "cái sai dễ thấy hơn".

### 2.6 Công thức cảnh thường dùng
| Loại cảnh | Bố cục |
|---|---|
| Hook phòng họp | Bảng KẾ HOẠCH ở y 450–850, con dấu đỏ đè lên, bàn ở y 1150, 4 người que ngồi gật |
| Người cô lập | Nhóm cười bên trái, "bạn" buồn ở góc phải, bong bóng có tam giác cảnh báo |
| Đối đầu | Bạn chỉ tay và đưa tờ SỐ LIỆU → mũi tên cam → sếp khoanh tay (hug) nói "Không đâu!" (bong bóng chữ đỏ) |
| Cơ chế | Nhân vật ẩn dụ (luật sư áo xám có cà vạt đỏ ôm tập "KẾ HOẠCH") + bong bóng nói câu cố chấp |
| Chuyển đổi | Hình trái (trạng thái cũ, chú thích xám) → mũi tên cam → hình phải (trạng thái mới, chú thích cam) |
| Đổi góc nhìn | 2 ghế, 2 người, mũi tên cong cam, bong bóng "Nếu họ ĐÚNG thì sao?" |
| Trước/sau | 2 thanh dọc: TRƯỚC (xanh, cao), SAU (đỏ, thấp), có mũi tên vàng nối hai thanh |
| Kết vòng | Lặp lại bố cục cảnh mở đầu, "bạn" giơ tay (wave), bong bóng chứa câu hỏi then chốt |

### 2.7 Ảnh sản phẩm: quy tắc cứng
- **Không bao giờ vẽ phiên bản minh hoạ hoặc cách điệu của sản phẩm** (bìa sách, hộp, đồ dùng).
- Chỉ dùng **ảnh thật** lấy từ trang bán, nhúng vào SVG dạng base64 (`<image href='data:image/png;base64,…'>`). Nếu không lấy được, hỏi người dùng xin ảnh, hoặc làm khung kết chỉ có chữ và mũi tên, không hiện sản phẩm.
- Cắt ảnh để bỏ chữ quảng cáo của shop khi có thể. Đặt ảnh trong khung trắng bo 24.
- **Khung CTA:** nền kết, dòng tiêu đề (`#e0e7ff`, 52) ở y=520, ảnh thật khoảng 570x570 ở giữa (y 575–1145), khung vàng **LINK MUA** (390x96 tại x=150, y=1240) và mũi tên vàng dày 24 chỉ xuống góc trái (tới khoảng x 140, y 1820).

---

## 3. Chuyển động (Remotion 4, React)

Composition `Story` (`remotion/src/Story.jsx`), 1080x1920, 30fps. Props là chính `manifest.json` của dự án: `{title, format, audio, scenes:[{id, start_s, end_s, speech_end_s, text, props:{image}}]}`. Độ dài video bằng `audio.duration_s`. Ảnh và âm thanh lấy theo đường dẫn tương đối trong thư mục dự án (`staticFile`).

Các mục dưới là **đặc tả đích**. Trạng thái hiện tại của `remotion/`:

| Thành phần | Trạng thái |
|---|---|
| Ken Burns xen kẽ cảnh chẵn/lẻ | Có, zoom 1 ↔ 1.12; đặc tả muốn 1.05 ↔ 1.18 kèm trượt ngang |
| Chuyển cảnh | Chỉ fade 10 frame; xoay slide/fade/wipe cần `@remotion/transitions` (chưa cài) |
| Hook | Tiêu đề chữ trắng 3 giây đầu ở y 300; hộp vàng rơi xuống chưa có |
| Phụ đề | Có, tô vàng từng từ, tối đa 6 từ một trang; ô cam và hiệu ứng nảy chưa có |
| Âm thanh | Một file audio cho cả video, không cần `<Series>` riêng |
| Punch-in, LabelChip, lớp tối dưới, thanh tiến trình | Chưa có |
| Nền dự phòng khi thiếu ảnh | Gradient tối, chưa phải gradient màu như đặc tả |

- **Chuyển cảnh:** `@remotion/transitions` TransitionSeries, mỗi lần 10 frame, xoay vòng theo thứ tự slide (từ phải), fade, wipe (từ trái), slide (từ dưới). Mỗi cảnh hình được kéo dài thêm 10 frame để bù phần chồng. Giọng đọc là một file liền mạch của dự án, nên không bị chồng khi cảnh chồng nhau.
- **Ken Burns:** cảnh chẵn zoom 1.05 → 1.18, cảnh lẻ 1.18 → 1.05, đồng thời trượt ngang ±20px (đổi chiều theo `index % 3`).
- **Punch-in:** nhân thêm hệ số `1 + 0.07 × (1 − spring(damping 14, stiffness 140))` lúc vào cảnh.
- **Lớp tối dưới:** `linear-gradient(to bottom, transparent 45%, rgba(0,0,0,0.65) 100%)`.
- **LabelChip:** căn giữa, paddingTop 290, nền cam, chữ trắng 60/900, letterSpacing 2, padding 16x36, bo 22, viền trắng 5, đổ bóng. Hiệu ứng spring (damping 10, stiffness 160) bắt đầu ở frame 6, scale từ 0→1 và xoay từ −8°→0.
- **Hook:** 2,5 giây đầu, paddingTop 220, nền `#facc15`, chữ `#0b1220` 68/900, padding 22x40, bo 24, rộng tối đa 86%. Rơi từ trên xuống −120px (spring damping 12, stiffness 120) kèm xoay −4°, mờ dần trong 8 frame cuối.
- **Phụ đề:** gộp từ thành trang ngắn (hiện tối đa 6 từ một trang; muốn gộp theo thời gian thì dùng `@remotion/captions`, chưa cài). Tâm ở y 1430, chữ trắng Be Vietnam Pro 700 cỡ 68–76, lineHeight 1.15, rộng tối đa 86%, viền đen 2px, bóng `0 4px 18px rgba(0,0,0,.85)`.
  - **Từ đang đọc:** nền cam `#f97316`, bo 14, padding 0 8px, không viền.
  - Dấu cách đầu từ đặt **ngoài** ô cam.
  - Mỗi trang phụ đề nảy nhẹ từ scale 0.9→1 trong 6 frame.
  - Mốc bắt đầu/kết thúc mỗi trang tính bằng frame tuyệt đối rồi trừ nhau, để 2 trang không chồng lên nhau.
- **Thanh tiến trình:** cao 10px, màu `#facc15`, chạy ở mép trên.
- **Nền dự phòng** khi thiếu ảnh: gradient 160° `#0f766e`/`#c2410c`/`#4338ca` → `#1e293b`.

---

## 4. Giọng đọc và phụ đề
- **Giọng:** VieNeu-TTS chạy local. Mặc định một giọng cho cả video (chọn ở bước giọng đọc); `manifest` vẫn cho mỗi cảnh một giọng.
  1. Lời các cảnh → `POST /api/narrations` (`lines[{voice, text}]`, `pause_s` 0,5). Đây là tác vụ nền: hỏi `GET /api/narrations/{id}` đến khi xong.
  2. `PUT /api/projects/{id}/narration` với `audio_id`: server chép audio vào dự án và ghi `start_s`, `end_s`, `speech_end_s` cho từng cảnh. Lời phải khớp từng chữ với audio; sửa lời sau đó thì audio bị bỏ và phải tạo lại.
- **Tốc độ đọc** không chỉnh được qua API: muốn video ngắn hơn thì rút lời.
- **Phụ đề:** chữ lấy từ lời của kịch bản (đúng chính tả). TTS **không trả mốc thời gian từng từ**: `Subtitles.jsx` chia các từ trong khoảng `start_s` đến `speech_end_s` của cảnh theo độ dài chữ. Cần khớp chính xác hơn thì chạy `/api/transcriptions` trên audio để lấy mốc từng từ (chưa nối vào dựng).
- Số và ký hiệu: viết sao cho TTS đọc tự nhiên, viết số bằng chữ khi nghi ngờ. Nghe thử trước khi dựng.

---

## 5. Render, nén, caption đăng bài
- **Xem trước** (trong `remotion/`, `<id>` là mã dự án): `npx remotion still src/index.js Story out.png --frame=N --props=../backend/data/projects/<id>/manifest.json --public-dir=../backend/data/projects/<id> --scale=0.25`. Lấy khung ở 60–80% thời lượng mỗi cảnh, ghép ngang bằng `ffmpeg … -filter_complex hstack=inputs=K`.
- **Render:** `node render.mjs <id>` trong `remotion/`. Ghi `output/video.mp4` vào thư mục dự án và cập nhật `status` trong `manifest.json`. Thiếu lời, ảnh hoặc giọng đọc khớp thì báo lỗi rõ và không render. Remotion tải Chrome headless ở lần dựng đầu tiên.
- **Nén để tải lên** (giới hạn khoảng 3,8 MB):
  `ffmpeg -i backend/data/projects/<id>/output/video.mp4 -vf scale=720:1280:flags=lanczos -c:v libx264 -preset veryslow -crf 30 -tune animation -pix_fmt yuv420p -c:a aac -b:a 64k -ac 1 -movflags +faststart out.mp4`
  Video khoảng 100 giây thì dùng CRF 31.
- **Caption đăng bài:**
  ```
  <Hook ngắn + emoji>
  <1–2 câu tóm ý, có chi tiết gây tò mò> … có ngay trong video 👆

  👉 <Câu hỏi kéo bình luận: "Bạn từng…? Kể mình nghe nhé!">
  📚 <Tên sách/sản phẩm>: <link affiliate>

  #<6 hashtag: chủ đề, tên sách, sachhay, phattrienbanthan, …, BookTok>
  ```

---

## 6. Checklist trước khi render
- [ ] 3 giây đầu có hook mạnh; tiêu đề hook ≤ 60 ký tự
- [ ] Tình huống thực tế; giải pháp đúng lõi của sách; mỗi cách làm có lý do *vì sao*
- [ ] Nghiên cứu đã được kiểm tra; không phóng đại; không khẳng định nội dung sách khi chưa kiểm tra
- [ ] Không có hình vẽ sản phẩm; cảnh CTA dùng ảnh thật hoặc chỉ có chữ
- [ ] Không có gì đè nhau: nhãn LabelChip vs hình (hình bắt đầu từ y ≥ 450), phụ đề vs chữ (không có chữ trong y 1300–1560), chữ nằm trong x 110–970
- [ ] Tất cả SVG parse XML hợp lệ (`&` đã thoát)
- [ ] Biểu cảm nhân vật khớp lời đọc; màu áo nhất quán xuyên suốt video
- [ ] Cảnh cuối nói "Link mua ở góc trái màn hình" và có mũi tên chỉ góc trái
- [ ] Dự án đủ lời, ảnh cho mọi cảnh và giọng đọc khớp lời (`node render.mjs` báo lỗi nếu thiếu)
- [ ] Tổng thời lượng 60–120 giây; file nén < 3,8 MB nếu cần tải lên qua trình duyệt