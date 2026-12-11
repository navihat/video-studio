import { Alert, Button, Flex, Input, Typography } from "antd";
import { useState } from "react";

import { cloneVoice } from "../api.js";

// Uncontrolled: the browser owns the field values; we read them once, on submit.
export default function CloneForm({ onCloned }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!file?.size) return setError("Hãy chọn một file ghi âm.");
    if (!data.has("consent")) return setError("Bạn cần xác nhận đây là giọng của bạn hoặc bạn đã được chủ giọng đồng ý.");

    const body = new FormData();
    body.append("name", data.get("name").trim());
    body.append("consent", true);
    body.append("file", file);

    setError(null);
    setBusy(true);
    try {
      onCloned(await cloneVoice(body));
      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <Flex vertical gap="middle">
        <div>
          <label htmlFor="clone-name">Tên giọng</label>
          <Input id="clone-name" name="name" maxLength={60} required placeholder="Ví dụ: Giọng kể chuyện của tôi" />
        </div>
        <div>
          <label htmlFor="clone-file">File ghi âm</label>
          {/* Native input: antd's Input tries to set .value on file inputs, which browsers forbid. */}
          <input id="clone-file" name="file" type="file" accept="audio/*,.wav,.flac,.ogg,.mp3" required />
          <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
            Dài 3–8 giây (hệ thống chỉ dùng tối đa 8 giây đầu). Thu ở nơi yên tĩnh, micro cách miệng 15–20 cm, không nhạc nền.
            Đọc một câu tiếng Việt tự nhiên, đúng phong cách bạn muốn dùng cho video.
          </Typography.Paragraph>
        </div>
        <label style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
          <input type="checkbox" name="consent" style={{ marginTop: 5 }} />
          <span>Đây là giọng của tôi, hoặc tôi đã được chủ giọng đồng ý cho tạo giọng AI từ ghi âm này.</span>
        </label>
        {error && <Alert type="error" showIcon message={error} />}
        <div>
          <Button type="primary" htmlType="submit" loading={busy}>
            {busy ? "Đang nhân bản…" : "Nhân bản giọng"}
          </Button>
        </div>
      </Flex>
    </form>
  );
}
