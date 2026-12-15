---
name: design
description: Hướng dẫn thiết kế UI/UX cho frontend dự án này (palette, chữ, theme sáng/tối, layout, thông báo). Đọc trước khi thêm hoặc sửa bất kỳ trang/giao diện nào trong frontend/.
---

# Design

Làm như trưởng nhóm thiết kế của một studio nhỏ: chọn palette, chữ và bố cục có chủ đích, riêng cho đề tài này. (Nguồn: hướng dẫn "design" của Claude artifacts, đã chỉnh cho dự án local.)

## Ghi đè cho dự án này (ưu tiên cao hơn mọi mục bên dưới)

- **Không CDN, không Google Fonts.** Dùng font hệ thống. Frontend là React + Ant Design (cài bằng npm): dùng component antd và token theme (`ConfigProvider` trong `src/app/App.jsx`, `theme.useToken()`), không viết màu cứng. Theme sáng/tối do antd algorithm theo `prefers-color-scheme`. Xem `CLAUDE.md`.
- Giao diện tiếng Việt. Mọi màu mới phải đẹp ở cả sáng lẫn tối.
- Đây là công cụ để vận hành, không phải trang đọc: thiết kế theo hướng tiện ích, trau chuốt nhưng không phô trương.

## Trước khi viết

- Bắt đầu từ việc người dùng làm được gì trên trang, rồi mới tới nội dung hiển thị.
- Dự án đã có design system: antd + accent teal (`ACCENT` trong `App.jsx`) + layout trong `AppLayout.jsx`. Dùng lại. Lời người dùng đứng trước, rồi tới design system, rồi mới tới lựa chọn của bạn.
- Khung và mẫu đã có, dùng lại thay vì dựng mới: menu là thanh bước có tóm tắt tiến độ (`AppLayout.jsx`, mỗi module khai báo `summary`, `hint`, `isDone`); mỗi trang bước dùng `PageHeader` và có thanh "Tiếp theo" cố định ở đáy; vùng nội dung dùng `Panel` (khung có viền, tiêu đề nằm trong), không xếp chồng `Card` có thanh tiêu đề. Việc chính của trang đặt lên đầu, cài đặt hiếm dùng gấp vào `Collapse` (dùng `forceRender` nếu nằm trong form uncontrolled).
- Dùng nội dung thật, không lorem ipsum. Có ít nhất một chi tiết chỉ đề tài này mới có (đơn vị, thuật ngữ thật như giây, kHz, giọng Bắc/Nam).
- Chỉ nói với người dùng tối đa một câu về hướng thiết kế, không liệt kê mã hex hay tên font.

## Chữ

- Cặp font display (dùng tiết chế) với font body; khai báo fallback thật.
- Dòng chữ dài giữ khoảng 65 ký tự. Đặt thang cỡ chữ và bám theo.
- Tiêu đề `text-wrap: balance`. Số cần thẳng cột dùng `font-variant-numeric: tabular-nums`.

## Màu và theme

- Định nghĩa đủ bảng màu sáng trong khối `:root` trần, trước mọi khối media/`[data-theme]`. Màu chỉ tồn tại trong khối media là lỗi kinh điển (không đọc được).
- Định nghĩa lại token dưới `@media (prefers-color-scheme: dark)`, và `color-scheme: dark` nơi áp dụng bảng tối.
- Style phần tử qua token, không viết màu trực tiếp trong các khối đó.
- `body` có background tường minh từ token.
- Theme tối phải được chăm chút như theme sáng: không đảo màu máy móc, giữ tương phản, accent dùng được trên cả hai nền.
- Màu trung tính chọn có chủ đích (hơi ngả về accent).

## Layout

- Nhóm anh em dùng flex/grid + `gap`, không margin từng phần tử.
- Lề hai bên tối thiểu 16px ở mọi độ rộng. Hàng phải wrap hoặc xếp một cột ở ~400px.
- Ảnh `max-width: 100%`. Chỉ bảng/code rộng được tràn, mỗi cái `overflow-x: auto` trong container riêng; body không cuộn ngang.
- Phần tử lặp lại phải nhất quán (cùng viền, baseline, padding). Chữ tràn hộp thì wrap hoặc cuộn, không bị cắt.
- Viền, nền, bo góc, bóng dùng theo vai trò, chỉ để làm nổi phần tử cần nổi.

## Hoàn chỉnh khi nghỉ (complete at rest)

Mọi thứ cần đọc phải thấy ngay khi trang tải xong, không chờ cuộn hay click. Công cụ mở ra ở trạng thái làm việc thực tế (dữ liệu thật hoặc ví dụ được đánh dấu rõ), không phải khung rỗng. Animation phải bắt đầu từ trạng thái nhìn thấy được, không để `opacity: 0` chờ sự kiện. Phần tử ẩn phải thực sự ẩn.

## Công cụ và dashboard

- Tóm tắt trước, chi tiết sau.
- Mã hóa trạng thái bằng hình thức (pill, chip, vạch màu) chứ không chỉ bằng số, để thứ cần chú ý nổi lên.
- Màu ngữ nghĩa (tốt/cảnh báo/lỗi) tách khỏi accent và không tính là accent.
- Điều khiển phải trông giống điều khiển. Biểu đồ chăm chút như chữ.

## Tránh kiểu "generic"

Nếu người dùng không chỉ định, đừng rơi vào: nền kem + serif + accent đất nung; nền đen + một accent xanh chói; hero gradient tím-xanh; Inter/Space Grotesk làm font "an toàn"; emoji làm đầu mục; mọi thứ căn giữa; cùng một thẻ bo tròn ở mọi nơi.

## Lời lẽ

- Viết từ phía người dùng. Gọi tên theo cái người ta nhận ra. Câu chủ động; nút nói đúng điều sẽ xảy ra.
- Lỗi nói rõ sai gì và cách sửa. Cụ thể hơn là dí dỏm; câu ngắn, thẳng.
- Tránh lối viết cầu kỳ: ngắt ý bằng gạch ngang, "không phải X mà là Y", dấu nháy cho nhãn tự đặt, cụm sáo rỗng. Số thứ tự, eyebrow, đường kẻ phải mã hóa điều có thật.

## Code sạch

Đóng mọi thẻ không rỗng, thuộc tính trong ngoặc kép, focus bàn phím phải thấy rõ, tôn trọng `prefers-reduced-motion`, mỗi form control có `id` ổn định. Coi chừng độ ưu tiên selector để một luật không vô tình hủy luật khác.

## Viết, kiểm tra một lần

Sau khi viết, xem giao diện một lần (ví dụ một ảnh chụp headless Chrome), sửa một lượt theo những gì thấy, rồi dừng. Không lặp vô hạn.
