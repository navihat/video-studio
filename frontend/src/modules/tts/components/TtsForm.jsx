import { Alert, Button, Card, Flex, Input } from "antd";
import { useState } from "react";

import { synthesize } from "../api.js";
import CharCounter from "../../../shared/components/CharCounter.jsx";
import VoiceField from "./VoiceField.jsx";

export const MAX_CHARS = 5000;
const SAMPLE_TEXT =
  "Chào mừng bạn quay trở lại kênh. Hôm nay chúng ta sẽ cùng khám phá năm điều thú vị về vũ trụ mà ít người biết đến. " +
  "Hãy nhớ đăng ký kênh để không bỏ lỡ video mới nhé!";

// Uncontrolled: typing never re-renders this component. Values are read from the
// form on submit; only CharCounter listens to the textarea, in its own subtree.
export default function TtsForm({ voices, onResult }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = data.get("text").trim();
    if (!text) return setError("Hãy nhập nội dung cần đọc.");

    const voiceId = data.get("voice");
    setError(null);
    setBusy(true);
    try {
      const out = await synthesize({ text, voice: voiceId });
      const voice = [...voices.custom, ...voices.preset].find((v) => v.id === voiceId);
      onResult({ ...out, voiceName: voice?.name ?? voiceId });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <form onSubmit={submit}>
        <Flex vertical gap="middle">
          <div>
            <Flex justify="space-between" align="end" wrap gap="small">
              <label htmlFor="tts-text">Lời thoại</label>
              <CharCounter inputId="tts-text" max={MAX_CHARS} />
            </Flex>
            <Input.TextArea
              id="tts-text"
              name="text"
              defaultValue={SAMPLE_TEXT}
              maxLength={MAX_CHARS}
              autoSize={{ minRows: 6, maxRows: 16 }}
              placeholder="Nhập nội dung cần đọc…"
            />
          </div>

          <VoiceField voices={voices} name="voice" />

          {error && <Alert type="error" showIcon message={error} />}
          <div>
            <Button type="primary" htmlType="submit" loading={busy}>
              {busy ? "Đang tạo…" : "Tạo giọng đọc"}
            </Button>
          </div>
        </Flex>
      </form>
    </Card>
  );
}
