import { ReadOutlined } from "@ant-design/icons";

export default {
  path: "narrations",
  label: "Bài giảng & hội thoại",
  icon: <ReadOutlined />,
  group: "tools",
  page: () => import("./NarrationPage.jsx"),
};
