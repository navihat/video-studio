import { Alert, Flex, Skeleton, Typography } from "antd";
import { useState } from "react";

import { useVoices } from "../voices/useVoices.js";
import TtsForm from "./components/TtsForm.jsx";
import TtsResult from "./components/TtsResult.jsx";

export default function TtsPage() {
  const { data: voices, error, loading } = useVoices();
  const [result, setResult] = useState(null);

  return (
    <Flex vertical gap="large">
      <header>
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          Tạo giọng đọc
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          Dán lời thoại, chọn giọng, nhận file audio WAV 48 kHz để ghép vào video.
        </Typography.Paragraph>
      </header>

      {loading && <Skeleton active />}
      {error && <Alert type="error" showIcon message={error} />}
      {voices && <TtsForm voices={voices} onResult={setResult} />}
      {result && <TtsResult result={result} />}
    </Flex>
  );
}
