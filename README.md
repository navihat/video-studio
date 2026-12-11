# Xưởng video

Website chạy hoàn toàn trên máy bạn để tạo video. Hiện có:

- **Tạo giọng đọc**: chuyển lời thoại tiếng Việt thành audio WAV 48 kHz (VieNeu-TTS v3 Turbo, giấy phép Apache 2.0).
- **Bài giảng & hội thoại**: đọc kịch bản dài bằng một giọng (bài giảng, audiobook) hoặc nhiều nhân vật đối thoại (`Tên: lời thoại`), ghép thành một file WAV kèm mốc thời gian từng đoạn. Chạy nền, có thanh tiến trình.
- **Chép lời**: chuyển giọng nói trong file âm thanh hoặc video thành văn bản có dấu câu, kèm mốc thời gian từng đoạn và từng từ (Whisper large-v3-turbo qua faster-whisper, giấy phép MIT). Chạy trên GPU, tự chuyển sang CPU nếu GPU không dùng được.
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

Lần đầu script tự cài thư viện Python (hơn 1 GB do thư viện CUDA), `npm ci` và tải model nên mất vài phút. Model chép lời (~1,6 GB) chỉ tải khi bạn dùng tính năng Chép lời lần đầu. Những lần sau server cần khoảng 1 phút để nạp model. Tài liệu API tự sinh tại `/docs`.

## Kiến trúc

Một tiến trình phục vụ tất cả: FastAPI trả API (`/api/...`), audio (`/media/output/...`) và giao diện React đã build (`frontend/dist`).

```
backend/app/
  main.py              tạo app, đăng ký router, ánh xạ lỗi -> HTTP, phục vụ frontend
  core/                dùng chung: config.py, errors.py, jobs.py (tác vụ nền), engine.py (TTS, nạp một lần), stt_engine.py (STT, nạp lúc dùng lần đầu)
  modules/<tính năng>/ router.py (HTTP) · service.py (logic) · schemas.py (Pydantic)
    health/  voices/  tts/  narrations/  transcriptions/
  data/                dữ liệu runtime (giọng nhân bản, audio tạo ra), không commit

frontend/src/
  main.jsx             điểm vào
  app/                 App (theme antd sáng/tối), router, AppLayout, modules.js (danh sách tính năng)
  shared/              api/client.js, hooks dùng chung, format.js
  modules/<tính năng>/ index.jsx (khai báo route + menu) · api.js · <Tên>Page.jsx · components/
    health/  voices/  tts/  narrations/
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
| GET | `/api/narrations/{id}` | Tiến trình tác vụ; khi xong có `url`, độ dài và `segments` (mốc bắt đầu/kết thúc từng đoạn) |

## Về các demo của VieNeu (Dubbing, Lecture, Reel…)

Các demo đó thuộc VieNeu App thương mại, không có trong thư viện mã nguồn mở (chỉ có TTS và nhân bản giọng). Dự án tự dựng lại từng phần trên nền TTS và STT: bài giảng/hội thoại và chép lời đã có. Video reel có phụ đề là bước tiếp theo (mốc thời gian từng đoạn đã sẵn). Dubbing còn thiếu model dịch; phần nhận dạng giọng nói (Chép lời) đã sẵn.

## Thêm một tính năng mới

Mỗi tính năng = 1 module backend (API) + 1 module frontend (trang). Chi tiết quy ước xem [CLAUDE.md](CLAUDE.md).

1. Backend: tạo `backend/app/modules/<tên>/` với `schemas.py`, `service.py`, `router.py`; thêm router vào `ROUTERS` trong `main.py`.
2. Frontend: tạo `frontend/src/modules/<tên>/` với `api.js`, `<Tên>Page.jsx`, `index.jsx`; thêm một dòng vào `src/app/modules.js`. Menu và route tự có.
3. Chạy thử bằng `curl` và mở giao diện.

## Giấy phép model

Chỉ dùng model cho phép thương mại (Apache 2.0, MIT…). VieNeu-TTS v3 Turbo: Apache 2.0. Các giọng có sẵn có điều kiện riêng: gắn nhãn là giọng AI, không mạo danh người thật. Nhân bản giọng luôn yêu cầu xác nhận đó là giọng của bạn hoặc bạn đã được đồng ý.
