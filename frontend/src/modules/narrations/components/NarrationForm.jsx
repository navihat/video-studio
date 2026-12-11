import { Alert, Button, Card, Flex, InputNumber, Input } from "antd";
import { useState } from "react";

import CharCounter from "../../../shared/components/CharCounter.jsx";
import { createNarration } from "../api.js";
import { parseScript } from "../script.js";
import VoiceAssignment from "./VoiceAssignment.jsx";

export const MAX_CHARS = 15000;
const SAMPLE =
  "Chào mừng các bạn đến với bài học hôm nay.\n" +
  "Chúng ta sẽ tìm hiểu vì sao bầu trời có màu xanh.\n" +
  "Ánh sáng mặt trời gồm nhiều màu, và bầu khí quyển tán xạ ánh sáng xanh mạnh hơn các màu còn lại.";

// Uncontrolled like TtsForm: values are read from the form on submit.
export default function NarrationForm({ voices, onJob }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const segments = parseScript(data.get("text"), data.get("mode") === "multi");
    if (!segments.length) return setError("Hãy nhập kịch bản cần đọc.");

    const lines = segments.map((s) => ({ voice: data.get(`voice:${s.speaker}`), text: s.text }));
    setError(null);
    setBusy(true);
    try {
      onJob(await createNarration({ lines, pause_s: Number(data.get("pause")) || 0 }));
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
              <label htmlFor="narration-text">Kịch bản (mỗi dòng là một đoạn)</label>
              <CharCounter inputId="narration-text" max={MAX_CHARS} />
            </Flex>
            <Input.TextArea
              id="narration-text"
              name="text"
              defaultValue={SAMPLE}
              maxLength={MAX_CHARS}
              autoSize={{ minRows: 8, maxRows: 20 }}
              placeholder="Nhập hoặc dán nội dung…"
            />
          </div>

          <VoiceAssignment voices={voices} textId="narration-text" />

          <div>
            <label htmlFor="narration-pause">Khoảng nghỉ giữa các đoạn (giây)</label>
            <InputNumber id="narration-pause" name="pause" min={0} max={3} step={0.1} defaultValue={0.5} />
          </div>

          {error && <Alert type="error" showIcon message={error} />}
          <div>
            <Button type="primary" htmlType="submit" loading={busy}>
              Tạo audio
            </Button>
          </div>
        </Flex>
      </form>
    </Card>
  );
}
