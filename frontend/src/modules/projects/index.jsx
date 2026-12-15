import { FolderOpenOutlined } from "@ant-design/icons";

export default {
  path: "projects",
  label: "Dự án",
  icon: <FolderOpenOutlined />,
  group: "workflow",
  step: 1,
  isDone: (project) => Boolean(project),
  summary: (project) => project?.title ?? "Chọn hoặc tạo dự án",
  page: () => import("./ProjectsPage.jsx"),
};
