import { AudioOutlined } from "@ant-design/icons";

export default {
  path: "tts",
  label: "Đọc nhanh một đoạn",
  icon: <AudioOutlined />,
  group: "tools",
  page: () => import("./TtsPage.jsx"),
};
