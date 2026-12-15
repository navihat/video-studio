# Xưởng video

Website chạy hoàn toàn trên máy bạn để tạo video. Hiện có:

- **Tạo giọng đọc**: chuyển lời thoại tiếng Việt thành audio WAV 48 kHz (VieNeu-TTS v3 Turbo, giấy phép Apache 2.0).
- **Bài giảng & hội thoại**: đọc kịch bản dài bằng một giọng (bài giảng, audiobook) hoặc nhiều nhân vật đối thoại (`Tên: lời thoại`), ghép thành một file WAV kèm mốc thời gian từng đoạn. Chạy nền, có thanh tiến trình.
- **Chép lời**: chuyển giọng nói trong file âm thanh hoặc video thành văn bản có dấu câu, kèm mốc thời gian từng đoạn và từng từ (Whisper large-v3-turbo qua faster-whisper, giấy phép MIT). Chạy trên GPU, tự chuyển sang CPU nếu GPU không dùng được.
- **Tạo ảnh**: dựng chuỗi ảnh theo kịch bản (mỗi dòng một cảnh, mỗi cảnh một mô tả sửa được), với system prompt chung để giữ chủ đề và tối đa 3 ảnh mẫu để giữ nhân vật (FLUX.2 klein 4B chạy bằng stable-diffusion.cpp; model Apache 2.0, engine MIT). Chạy nền lần lượt từng ảnh, hủy được ảnh đang chờ; mỗi cảnh có lời đọc và mô tả ảnh, danh sách cảnh tự lưu vào dự án trên máy chủ. Bấm vào ảnh để tô lên một vật và xóa nó (FLUX.2 klein), hoặc phóng to 4× (Real-ESRGAN anime 6B, BSD-3; trọng số được huấn luyện trên dữ liệu có DIV2K, bộ dữ liệu ghi chỉ dùng cho nghiên cứu) có hoàn tác. API vẽ lại vùng đã tô (`/api/images/inpaints`) vẫn có nhưng đang ẩn trên giao diện.
- **Quy trình làm video**: menu bên trái chia theo bốn bước (Dự án → Cảnh & ảnh → Giọng đọc → Dựng video), có ô chọn dự án đang làm và dấu tích khi xong từng bước; các công cụ lẻ (đọc nhanh một đoạn, bài giảng & hội thoại, chép lời, giọng của tôi) nằm ở nhóm riêng.
- **Dự án**: mỗi dự án là một video dọc 9:16, lưu trên máy chủ trong `backend/data/projects/<id>/` gồm `manifest.json` (lời, giọng, thời gian và ảnh từng cảnh), âm thanh và ảnh. Từ trang dự án tạo giọng đọc cho cả video, ghi yêu cầu cho người dựng và xem/tải video sau khi dựng.
- **Skill phong cách**: ở trang Dự án, người dùng tải lên file `SKILL.md` mô tả phong cách video (tối đa 200 KB, cần `name` và `description` ở đầu file) và chọn skill cho từng dự án ở bước Dựng video. File chỉ được lưu ở `backend/data/skills/<id>/`, không tự nạp vào Claude Code: người dựng video xem qua rồi mới áp dụng, và coi nội dung đó là mô tả phong cách, không phải lệnh cần chạy.
- **Dựng video (Remotion)**: thư mục `remotion/` đọc `manifest.json` của một dự án và dựng thành MP4 1080×1920 (ảnh chuyển động nhẹ, chuyển cảnh mờ dần, phụ đề tô sáng theo từng từ).
- **Giọng của tôi**: nhân bản giọng từ một đoạn ghi âm 3–8 giây, rồi dùng như giọng có sẵn.

Không gọi dịch vụ đám mây. Chỉ model được tải về ở lần chạy đầu tiên. Audio luôn có watermark giọng AI.

## Yêu cầu

- Linux/macOS, [uv](https://docs.astral.sh/uv/) (tự tạo môi trường Python 3.12), Node.js 20+.
- Chạy được bằng CPU. Máy dev: GTX 1650 4GB, 14GB RAM; TTS chạy gần thời gian thực trên CPU. Chép lời dùng GPU NVIDIA nếu có (cần driver; thư viện CUDA đã nằm trong `requirements.txt`), không thì tự dùng CPU.

## Chạy

```bash
./run.sh          # build giao diện nếu cần, rồi chạy API + UI tại http://127.0.0.1:8000
./run.sh dev      # backend + Vite dev server (hot reload) tại http://localhost:5173
PORT=9000 ./run.sh
```

Lần đầu script tự cài thư viện Python (hơn 1 GB do thư viện CUDA), `npm ci` và tải model nên mất vài phút. Model chép lời (~1,6 GB) chỉ tải khi bạn dùng tính năng Chép lời lần đầu. Engine tạo ảnh (bản Vulkan dựng sẵn, ~46 MB, chỉ Linux x86_64) và model phóng to (~18 MB) được `./run.sh` tải vào `backend/data/sd-cpp/`; model tạo ảnh (~5 GB) tải khi bạn tạo ảnh lần đầu. Những lần sau server cần khoảng 1 phút để nạp model. Tài liệu API tự sinh tại `/docs`.

## Kiến trúc

Một tiến trình phục vụ tất cả: FastAPI trả API (`/api/...`), audio (`/media/output/...`) và giao diện React đã build (`frontend/dist`).

```
backend/app/
  main.py              tạo app, đăng ký router, ánh xạ lỗi -> HTTP, phục vụ frontend
  core/                dùng chung: config.py, errors.py, jobs.py (tác vụ nền), engine.py (TTS, nạp một lần), stt_engine.py (STT, nạp lúc dùng lần đầu), image_engine.py (tạo ảnh, mỗi ảnh một tiến trình sd-cli)
  modules/<tính năng>/ router.py (HTTP) · service.py (logic) · schemas.py (Pydantic)
    health/  voices/  tts/  narrations/  transcriptions/  images/  projects/  skills/
  data/                dữ liệu runtime (giọng nhân bản, audio tạo ra), không commit

frontend/src/
  main.jsx             điểm vào
  app/                 App (theme antd sáng/tối), router, AppLayout, modules.js (danh sách tính năng)
  shared/              api/client.js, hooks dùng chung, format.js
  modules/<tính năng>/ index.jsx (khai báo route + menu) · api.js · <Tên>Page.jsx · components/
    health/  voices/  tts/  narrations/  transcriptions/  images/  projects/  voiceover/  videos/
```

Stack frontend: React, React Router (mỗi trang là một chunk tải khi vào), Ant Design (layout và component), Vite. Form dùng uncontrolled component: trình duyệt giữ giá trị ô nhập, code đọc bằng `FormData` lúc gửi, nên gõ phím không làm render lại form.

## API hiện có

| Method | Đường dẫn | Mô tả |
| --- | --- | --- |
| GET | `/api/health` | Trạng thái server và model |
| GET | `/api/voices` | Giọng có sẵn và giọng đã nhân bản |
| POST | `/api/voices/clone` | Nhân bản giọng (multipart: `name`, `consent`, `file`) |
| DELETE | `/api/voices/{id}` | Xóa giọng đã nhân bản |
| POST | `/api/tts` | Tạo audio từ `text` và `voice` |
| POST | `/api/narrations` | Tạo audio từ nhiều đoạn `lines[{voice,text}]` và `pause_s`; trả về tác vụ nền (202) |
| POST | `/api/transcriptions` | Chép lời từ file âm thanh/video (multipart: `file`, `language` tùy chọn); trả về tác vụ nền (202) |
| GET | `/api/transcriptions/{id}` | Tiến trình; khi xong có `text`, `segments` và `words` kèm mốc thời gian |
| POST | `/api/images` | Tạo một ảnh (multipart: `prompt`; `system_prompt`, `size`, `seed`, `refs` tùy chọn); trả về tác vụ nền (202) |
| POST | `/api/images/batches` | Tạo chuỗi ảnh (multipart: nhiều trường `prompts`, tối đa 50; các trường còn lại dùng chung); trả về danh sách tác vụ (202) |
| POST | `/api/images/upscales` | Phóng to 4× một ảnh đã tạo (multipart: `source` là URL `/media/output/…`, cạnh tối đa 1024); trả về tác vụ nền (202) |
| POST | `/api/images/erasures` | Xóa vật trong vùng đã tô (multipart: `source`, `mask` là PNG trắng ở vùng cần xóa); trả về tác vụ nền (202) |
| POST | `/api/images/inpaints` | Vẽ lại vùng đã tô (multipart: `source`, `prompt`, `mask` là PNG trắng ở vùng cần sửa; `system_prompt`, `seed` tùy chọn); trả về tác vụ nền (202) |
| DELETE | `/api/images/{id}` | Hủy ảnh đang chờ (204) |
| GET | `/api/images/{id}` | Tiến trình; khi xong có `url`, `seed` và thời gian tạo (`elapsed_s`, `encode_s`, `sample_s`, `decode_s`) |
| POST | `/api/projects` | Tạo dự án (`title`); trả về `manifest` (201) |
| GET | `/api/projects` | Danh sách dự án kèm trạng thái và tiến độ |
| GET | `/api/projects/{id}` | `manifest.json` đầy đủ của dự án |
| PATCH | `/api/projects/{id}` | Sửa `title`, `request` (yêu cầu cho người dựng video) hoặc `skill_id` (skill đã tải lên; `null` để bỏ) |
| PUT | `/api/projects/{id}/storyboard` | Thay toàn bộ cảnh (`text`, `prompt`, `image`) và cài đặt ảnh; ảnh được sao vào thư mục dự án. Sửa lời đọc làm giọng đọc đã gắn mất hiệu lực |
| PUT | `/api/projects/{id}/direction` | Lưu danh sách nhân vật que (`cast`) và việc từng nhân vật làm trong mỗi cảnh (`actors`, `label`, `bg`, `overlay`); cảnh khớp theo `id`. Remotion vẽ và làm chuyển động, cảnh có `bg` không cần ảnh |
| PUT | `/api/projects/{id}/narration` | Gắn audio từ `/api/narrations` (`audio_id`) làm giọng đọc; lời phải khớp với các cảnh, thời gian từng cảnh lấy từ audio |
| DELETE | `/api/projects/{id}` | Xóa dự án cùng ảnh và audio (204) |
| POST | `/api/skills` | Tải lên một file `SKILL.md` (multipart: `file`); kiểm tra UTF-8, kích thước và khối `name`/`description`; trả về 201 |
| GET | `/api/skills` | Danh sách skill đã tải lên |
| GET | `/api/skills/{id}` | Thông tin một skill |
| DELETE | `/api/skills/{id}` | Xóa skill (204) |
| GET | `/api/narrations/{id}` | Tiến trình tác vụ; khi xong có `url`, độ dài và `segments` (mốc bắt đầu/kết thúc từng đoạn) |

## Về các demo của VieNeu (Dubbing, Lecture, Reel…)

Các demo đó thuộc VieNeu App thương mại, không có trong thư viện mã nguồn mở (chỉ có TTS và nhân bản giọng). Dự án tự dựng lại từng phần trên nền TTS và STT: bài giảng/hội thoại và chép lời đã có. Video reel có phụ đề được dựng bằng Remotion từ dự án (mục Dựng video). Dubbing còn thiếu model dịch; phần nhận dạng giọng nói (Chép lời) đã sẵn.

## Thêm một tính năng mới

Mỗi tính năng = 1 module backend (API) + 1 module frontend (trang). Chi tiết quy ước xem [CLAUDE.md](CLAUDE.md).

1. Backend: tạo `backend/app/modules/<tên>/` với `schemas.py`, `service.py`, `router.py`; thêm router vào `ROUTERS` trong `main.py`.
2. Frontend: tạo `frontend/src/modules/<tên>/` với `api.js`, `<Tên>Page.jsx`, `index.jsx`; thêm một dòng vào `src/app/modules.js`. Route tự có; menu tự có theo `group` trong `index.jsx`: `"workflow"` kèm `step` và `isDone(project)` cho một bước của quy trình, `"tools"` cho công cụ lẻ.
3. Chạy thử bằng `curl` và mở giao diện.

## Dựng video bằng Remotion

Trạng thái dự án: `draft` → `rendering` → `done` hoặc `failed`; chỉ bước dựng đổi trạng thái này và ghi `output` vào `manifest.json`. Dựng từ thư mục `remotion/`:

```bash
cd remotion
npm install                     # lần đầu; Remotion tải thêm Chrome headless khi dựng lần đầu
node render.mjs <id-dự-án>      # ghi backend/data/projects/<id>/output/video.mp4
npm run studio                  # xem và chỉnh mẫu video (không bắt buộc)
```

Dự án cần đủ lời đọc, ảnh cho mọi cảnh và giọng đọc khớp lời, nếu thiếu thì dựng báo lỗi rõ trong trang dự án. Remotion có giấy phép riêng: miễn phí cho cá nhân và công ty tối đa 3 người, tổ chức lớn hơn cần mua giấy phép công ty.

## Giấy phép model

Chỉ dùng model cho phép thương mại (Apache 2.0, MIT…). VieNeu-TTS v3 Turbo: Apache 2.0. Các giọng có sẵn có điều kiện riêng: gắn nhãn là giọng AI, không mạo danh người thật. Nhân bản giọng luôn yêu cầu xác nhận đó là giọng của bạn hoặc bạn đã được đồng ý.

## Video nhân vật que (kiểu 2)

Nhân vật que do Remotion vẽ bằng code (`remotion/src/Figure.jsx`), không cần upload ảnh. Mọi nhân vật dùng chung một bộ xương, khác nhau ở áo, dáng (`slim`/`round`/`broad`), chiều cao, tóc, mũ, kính, cà vạt và đồ vật cầm tay. Mỗi cảnh liệt kê `actors` với tư thế và biểu cảm theo giây (`keys`) và lời thoại (`say`).

Từ file kịch bản đạo diễn (mẫu: `scripts/examples/meeting.json`), một lệnh làm hết các bước còn lại, cần server đang chạy:

```bash
python3 scripts/make_video.py script.json --preview   # tạo dự án + giọng đọc, xuất ảnh xem trước mỗi cảnh
python3 scripts/make_video.py script.json --project <id> --render   # sửa đạo diễn rồi dựng, giữ nguyên giọng đọc
```
