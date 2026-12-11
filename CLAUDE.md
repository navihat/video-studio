# CLAUDE.md

Website chạy hoàn toàn local để tạo video. Hiện có: giọng đọc tiếng Việt (TTS) và nhân bản giọng.

## Quy tắc quan trọng nhất

**Mỗi lần chốt một tính năng mới, phải đóng gói nó thành 1 API mới (backend) và thêm 1 chức năng tương ứng lên front-end.** Tính năng chưa có cả hai thì chưa được coi là xong.

Khi thêm tính năng `xyz`:
1. Backend: `services/xyz.py` (logic) → `routers/xyz.py` (API) → khai báo schema trong `schemas.py` → `include_router` trong `main.py`.
2. Frontend: thêm hàm vào `js/api.js` → trang mới `js/pages/xyz.js` → đăng ký trong `routes` ở `js/app.js` và thêm link vào nav ở `index.html`.
3. Chạy thử API bằng `curl` và mở giao diện kiểm tra một lần trước khi báo xong.

## Ràng buộc dự án

- **Chạy local hoàn toàn.** Không gọi dịch vụ đám mây, không tải font/thư viện từ CDN. Chỉ model tải về lần đầu là ngoại lệ.
- **Chỉ dùng model và dữ liệu cho phép thương mại** (Apache 2.0, MIT…). Không dùng CC-BY-NC, Coqui CPML hay giấy phép tương tự. Kiểm tra giấy phép trước khi thêm model mới.
- TTS: VieNeu-TTS v3 Turbo (Apache 2.0). Giữ watermark mặc định của audio, không tắt `apply_watermark`.
- Nhân bản giọng luôn yêu cầu người dùng xác nhận (`consent`) là giọng của mình hoặc đã được đồng ý.
- Máy dev: GTX 1650 4GB, 14GB RAM. Ưu tiên model chạy được bằng CPU hoặc ≤ 4GB VRAM.

## Chạy dự án

```bash
./run.sh
```

Script tự tạo môi trường và cài thư viện ở lần chạy đầu, rồi khởi động server (đổi cổng bằng `PORT=9000 ./run.sh`). Mở http://127.0.0.1:8000. Một lệnh phục vụ cả API (`/api/...`) lẫn giao diện (thư mục `frontend/`). Tài liệu API tự sinh tại `/docs`. Server mất khoảng 1 phút để nạp model trước khi nhận request.

## Cấu trúc

```
backend/
  app/
    main.py          # tạo app, gắn router, mount frontend (luôn mount "/" cuối cùng)
    config.py        # đường dẫn và hằng số
    schemas.py       # Pydantic model cho request/response
    routers/         # mỗi tính năng một file, chỉ làm việc với HTTP
    services/        # logic nghiệp vụ, không import FastAPI
  data/              # dữ liệu runtime (giọng nhân bản, audio tạo ra), không phải mã nguồn
frontend/
  index.html         # khung trang + nav
  css/styles.css     # design tokens ở :root, hỗ trợ sáng/tối
  js/api.js          # mọi lời gọi backend nằm ở đây
  js/app.js          # router theo hash (#/tts, #/voices)
  js/pages/          # mỗi chức năng một module, export render(root)
```

## Quy ước code

Chung
- Giữ code đơn giản, tối thiểu. Không thêm tính năng, tùy chọn hay lớp trừu tượng chưa được yêu cầu.
- Tên biến/hàm/file bằng tiếng Anh. Thông báo hiển thị cho người dùng bằng tiếng Việt, nói rõ lỗi gì và cách sửa.
- Chỉ viết comment khi giải thích *tại sao*, không mô tả *cái gì*.

Backend (Python 3.12, FastAPI)
- Có type hint cho mọi hàm. `snake_case` cho hàm/biến, `PascalCase` cho class.
- Router mỏng: nhận request, gọi service, trả response. Không đặt logic nghiệp vụ trong router.
- Endpoint đặt dưới `/api/<tính-năng>`, danh từ số nhiều cho tài nguyên, dùng đúng HTTP method và status code (201 khi tạo, 204 khi xóa, 404/422 cho lỗi).
- Lỗi nghiệp vụ: service ném `VoiceError`-kiểu exception riêng, `main.py` ánh xạ sang HTTP status. Không bắt `Exception` rộng trừ khi log lại và ném lỗi có nghĩa.
- Model nặng chỉ nạp một lần (singleton trong `services/`), gọi tuần tự bằng lock nếu engine không thread-safe.
- Thêm thư viện mới thì ghim phiên bản trong `requirements.txt`.

Frontend (JS thuần, ES modules, không bước build)
- `const`/`let`, không `var`. Tên `camelCase`; file `kebab-case` hoặc chữ thường một từ.
- Không gọi `fetch` trực tiếp trong trang; thêm hàm vào `js/api.js`.
- Mọi text do người dùng nhập khi đưa vào `innerHTML` phải qua `esc()` (`js/dom.js`).
- Màu, font, bo góc lấy từ biến CSS ở `:root`; không viết màu cứng trong component. Mọi màu mới phải có cả bản sáng lẫn tối.
- Nút bấm có trạng thái đang xử lý và hiển thị lỗi bằng `.alert-error`. Điều khiển phải dùng được bằng bàn phím và có focus rõ.
