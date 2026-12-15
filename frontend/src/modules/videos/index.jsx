import { VideoCameraOutlined } from "@ant-design/icons";

import { STATUS } from "../projects/status.js";

export default {
  path: "videos",
  label: "Dựng video",
  icon: <VideoCameraOutlined />,
  group: "workflow",
  step: 4,
  isDone: (project) => project?.status === "done",
  summary: (project) => (project ? STATUS[project.status].label : ""),
  page: () => import("./VideosPage.jsx"),
};
