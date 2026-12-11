import { Alert, Flex, Skeleton, Typography } from "antd";
import { useEffect, useMemo, useState } from "react";

import { useVoices } from "../voices/useVoices.js";
import { getNarration } from "./api.js";
import NarrationForm from "./components/NarrationForm.jsx";
import NarrationResult from "./components/NarrationResult.jsx";

const POLL_MS = 1000;

export default function NarrationPage() {
  const { data: voices, error, loading } = useVoices();
  const [job, setJob] = useState(null);

  // Poll while the job is queued or running.
  useEffect(() => {
    if (!job || job.status === "done" || job.status === "failed") return;
    const timer = setTimeout(async () => {
      try {
        setJob(await getNarration(job.id));
      } catch (err) {
        setJob({ ...job, status: "failed", error: err.message });
      }
    }, POLL_MS);
    return () => clearTimeout(timer);
  }, [job]);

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
