import { ReadOutlined } from "@ant-design/icons";

export default {
  path: "narrations",
  label: "Bài giảng & hội thoại",
  icon: <ReadOutlined />,
  page: () => import("./NarrationPage.jsx"),
};
