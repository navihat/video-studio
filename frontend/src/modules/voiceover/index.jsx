import { SoundOutlined } from "@ant-design/icons";

const sec = (n) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

export default {
  path: "voiceover",
  label: "Giọng đọc",
  icon: <SoundOutlined />,
  group: "workflow",
  step: 3,
  isDone: (project) => Boolean(project?.audio),
  summary: (project) => (!project ? "" : project.audio ? `Dài ${sec(project.audio.duration_s)} giây` : "Chưa có giọng đọc"),
  hint: () => "Tạo giọng đọc khớp với lời hiện tại",
  page: () => import("./VoiceoverPage.jsx"),
};
