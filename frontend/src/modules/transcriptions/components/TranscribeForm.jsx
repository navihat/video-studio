import { Alert, Button, Card, Flex, Select, Typography } from "antd";
import { memo, useState } from "react";

import { createTranscription } from "../api.js";

const LANGUAGES = [
  { value: "", label: "Tự nhận dạng" },
  { value: "vi", label: "Tiếng Việt" },
  { value: "en", label: "Tiếng Anh" },
  { value: "zh", label: "Tiếng Trung" },
  { value: "ja", label: "Tiếng Nhật" },
  { value: "ko", label: "Tiếng Hàn" },
  { value: "fr", label: "Tiếng Pháp" },
  { value: "de", label: "Tiếng Đức" },
  { value: "es", label: "Tiếng Tây Ban Nha" },
  { value: "ru", label: "Tiếng Nga" },
  { value: "th", label: "Tiếng Thái" },
  { value: "id", label: "Tiếng Indonesia" },
];

/** Select whose value reaches the form through a hidden input. */
const LanguageField = memo(function LanguageField() {
  const [value, setValue] = useState("");
  return (
    <div>
      <label htmlFor="stt-language">Ngôn ngữ trong file</label>
      <Select id="stt-language" style={{ width: "100%" }} options={LANGUAGES} value={value} onChange={setValue} />
      <input type="hidden" name="language" value={value} />
      <Typography.Text type="secondary">Chọn đúng ngôn ngữ sẽ chính xác hơn tự nhận dạng, nhất là với file ngắn.</Typography.Text>
    </div>
  );
});

// Uncontrolled: the file input and hidden language input are read from the form on submit.
export default function TranscribeForm({ onJob }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!data.get("file")?.size) return setError("Hãy chọn một file âm thanh hoặc video.");

    setError(null);
    setBusy(true);
    try {
      onJob(await createTranscription(data));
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
            <label htmlFor="stt-file">File âm thanh hoặc video</label>
            {/* Native input: antd's Input tries to set .value on file inputs, which browsers forbid. */}
            <input id="stt-file" name="file" type="file" accept="audio/*,video/*,.mp3,.wav,.m4a,.flac,.ogg,.mp4,.mkv,.mov,.webm" required />
            <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0" }}>
              Tối đa 500MB. Video chỉ dùng phần tiếng.
            </Typography.Paragraph>
          </div>
          <LanguageField />
          {error && <Alert type="error" showIcon message={error} />}
          <div>
            <Button type="primary" htmlType="submit" loading={busy}>
              Chép lời
            </Button>
          </div>
        </Flex>
      </form>
    </Card>
  );
}
