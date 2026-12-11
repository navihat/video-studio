import { Alert, Flex, Skeleton, Typography } from "antd";
import { useMemo, useState } from "react";

import { useJobPolling } from "../../shared/hooks/useJobPolling.js";
import { useVoices } from "../voices/useVoices.js";
import { getNarration } from "./api.js";
import NarrationForm from "./components/NarrationForm.jsx";
import NarrationResult from "./components/NarrationResult.jsx";

export default function NarrationPage() {
  const { data: voices, error, loading } = useVoices();
  const [job, setJob] = useState(null);

  useJobPolling(job, setJob, getNarration);

  const voiceNames = useMemo(
    () => Object.fromEntries([...(voices?.custom ?? []), ...(voices?.preset ?? [])].map((v) => [v.id, v.name])),
    [voices],
  );

  return (
    <Flex vertical gap="large">
      <header>
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          Bài giảng & hội thoại
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          Đọc một kịch bản dài bằng một giọng, hoặc cho nhiều nhân vật đối thoại. Mỗi dòng là một đoạn; kết quả là một file WAV kèm mốc thời gian từng đoạn.
        </Typography.Paragraph>
      </header>

      {loading && <Skeleton active />}
      {error && <Alert type="error" showIcon message={error} />}
      {voices && <NarrationForm voices={voices} onJob={setJob} />}
      {job && <NarrationResult job={job} voiceNames={voiceNames} />}
    </Flex>
  );
}
