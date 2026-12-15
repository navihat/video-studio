import { Flex, Input, InputNumber, Radio, Typography } from "antd";

export const MAX_REFS = 3;
const SIZES = [
  { value: "512x512", label: "Vuông nhỏ 512" },
  { value: "768x768", label: "Vuông 768" },
  { value: "576x1024", label: "Dọc 9:16" },
  { value: "1024x576", label: "Ngang 16:9" },
  { value: "1024x1024", label: "Vuông lớn 1024" },
];

/** Settings shared by every scene. */
export default function SettingsCard({ defaults }) {
  return (
    <Flex vertical gap="middle">
        <div>
          <label htmlFor="image-system-prompt">System prompt: chủ đề và phong cách chung</label>
          <Input.TextArea
            id="image-system-prompt"
            name="system_prompt"
            defaultValue={defaults.systemPrompt}
            maxLength={500}
            showCount
            autoSize={{ minRows: 2, maxRows: 6 }}
            placeholder="Phong cách vẽ, bảng màu, bối cảnh, thời đại…"
            style={{ marginBottom: 20 }}
          />
          <Typography.Text type="secondary">
            Được ghép vào đầu mô tả của từng cảnh. Viết bằng tiếng Anh thường cho kết quả sát hơn. Sửa xong hãy tạo lại ảnh
            để áp dụng.
          </Typography.Text>
        </div>

        <div>
          <label htmlFor="image-refs">Ảnh mẫu (không bắt buộc)</label>
          {/* Native input: antd's Input tries to set .value on file inputs, which browsers forbid. */}
          <input id="image-refs" name="refs" type="file" accept="image/png,image/jpeg,image/webp" multiple />
          <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
            Tối đa {MAX_REFS} ảnh nhân vật hoặc sản phẩm cần giữ giống nhau giữa các cảnh. Trình duyệt không nhớ file, hãy
            chọn lại sau khi tải lại trang.
          </Typography.Paragraph>
        </div>

        <div>
          <label id="image-size-label">Cỡ ảnh</label>
          <Radio.Group name="size" defaultValue={defaults.size} options={SIZES} aria-labelledby="image-size-label" />
        </div>

        <div>
          <label htmlFor="image-seed">Seed (không bắt buộc)</label>
          <InputNumber
            id="image-seed"
            name="seed"
            defaultValue={defaults.seed || null}
            min={0}
            max={2147483647}
            precision={0}
            controls={false}
            placeholder="Ngẫu nhiên"
            style={{ width: 200 }}
          />
          <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
            Để trống để mỗi lần tạo ra một ảnh khác.
          </Typography.Paragraph>
        </div>
    </Flex>
  );
}
