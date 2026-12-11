import { AudioOutlined } from "@ant-design/icons";

export default {
  path: "tts",
  label: "Tạo giọng đọc",
  icon: <AudioOutlined />,
  page: () => import("./TtsPage.jsx"),
};
