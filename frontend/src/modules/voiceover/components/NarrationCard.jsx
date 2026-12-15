import { Alert, Button, Flex, Progress, Typography } from "antd";
import { useEffect, useState } from "react";

import Panel from "../../../shared/components/Panel.jsx";
import VoiceSelect from "../../../shared/components/VoiceSelect.jsx";
import { formatSeconds } from "../../../shared/format.js";
import { useJobPolling } from "../../../shared/hooks/useJobPolling.js";
import { createNarration, getNarration } from "../../narrations/api.js";
import { getSelectedVoice, setSelectedVoice } from "../../voices/selectedVoice.js";
import { attachNarration, projectFileUrl } from "../../projects/api.js";

const PAUSE_S = 0.5;

/** Reads every scene's lines aloud in one voice and ties the recording to the project. */
export default function NarrationCard({ project, voices, onAttached }) {
  const all = [...voices.custom, ...voices.preset];
  const [voice, setVoice] = useState(() => {
    const saved = project.scenes[0]?.voice || getSelectedVoice();
    return all.some((v) => v.id === saved) ? saved : all[0].id;
  });
  const [job, setJob] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useJobPolling(job, setJob, getNarration);

  // A finished recording is attached right away; the page then shows the project's own copy.
  useEffect(() => {
    if (job?.status !== "done") return;
    attachNarration(project.id, job.result.audio_id)
      .then(onAttached, (err) => setError(err.message))
      .finally(() => setJob(null));
  }, [job, project.id, onAttached]);

  async function submit(event) {
    event.preventDefault();
    const voiceId = new FormData(event.currentTarget).get("voice");
    const empty = project.scenes.findIndex((s) => !s.text);
    if (!project.scenes.length) return setError("Dự án chưa có cảnh. Hãy soạn cảnh ở trang Tạo ảnh.");
    if (empty >= 0) return setError(`Cảnh ${empty + 1} chưa có lời đọc. Hãy nhập lời đọc ở trang Tạo ảnh.`);

    setError(null);
    setBusy(true);
    try {
      setJob(await createNarration({ lines: project.scenes.map((s) => ({ voice: voiceId, text: s.text })), pause_s: PAUSE_S }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const running = job?.status === "queued" || job?.status === "running" || job?.status === "done";
  const { audio } = project;

  return (
    <Panel title="Giọng đọc" description="Một giọng đọc lời của tất cả cảnh, ghép thành một bản thu.">
      <form onSubmit={submit}>
        <Flex vertical gap="middle">
          <div>
            <label htmlFor="project-voice">Giọng đọc cho cả video</label>
            <VoiceSelect
              id="project-voice"
              voices={voices}
              value={voice}
              onChange={(id) => {
                setVoice(id);
                setSelectedVoice(id);
              }}
            />
            <input type="hidden" name="voice" value={voice} />
          </div>

          {audio && (
            <div>
              <audio key={audio.duration_s} controls src={projectFileUrl(project.id, audio.file)} style={{ width: "100%" }} />
              <Typography.Text type="secondary">
                Giọng đọc dài {formatSeconds(audio.duration_s)}. Tạo lại sẽ thay bản này. Sửa lời đọc của cảnh cũng làm bản này mất hiệu lực.
              </Typography.Text>
            </div>
          )}

          {running && (
            <div>
              <Progress percent={job.total ? Math.round((job.done / job.total) * 100) : 0} status="active" />
              <Typography.Text type="secondary">
                {job.status === "queued" ? "Đang chờ tới lượt…" : `Đã đọc ${job.done} / ${job.total} cảnh.`}
              </Typography.Text>
            </div>
          )}
          {job?.status === "failed" && <Alert type="error" showIcon message="Không tạo được giọng đọc" description={job.error} />}
          {error && <Alert type="error" showIcon message={error} />}

          <div>
            <Button type="primary" htmlType="submit" loading={busy || running} disabled={!project.scenes.length}>
              {audio ? "Tạo lại giọng đọc" : "Tạo giọng đọc"}
            </Button>
          </div>
        </Flex>
      </form>
    </Panel>
  );
}
