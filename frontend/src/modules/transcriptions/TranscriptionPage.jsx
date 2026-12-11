import { Flex, Typography } from "antd";
import { useState } from "react";

import { useJobPolling } from "../../shared/hooks/useJobPolling.js";
import { getTranscription } from "./api.js";
import TranscribeForm from "./components/TranscribeForm.jsx";
import TranscriptionResult from "./components/TranscriptionResult.jsx";

export default function TranscriptionPage() {
  const [job, setJob] = useState(null);
  useJobPolling(job, setJob, getTranscription);

  return (
    <Flex vertical gap="large">
      <header>
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          Chép lời
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          Chuyển giọng nói trong file âm thanh hoặc video thành văn bản có dấu câu, kèm mốc thời gian từng đoạn và từng từ.
        </Typography.Paragraph>
      </header>

      <TranscribeForm onJob={setJob} />
      {job && <TranscriptionResult job={job} />}
    </Flex>
  );
}
