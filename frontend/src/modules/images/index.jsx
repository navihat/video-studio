import { PictureOutlined } from "@ant-design/icons";

export default {
  path: "images",
  label: "Cảnh & ảnh",
  icon: <PictureOutlined />,
  group: "workflow",
  step: 2,
  isDone: (project) => Boolean(project?.scenes.length) && project.scenes.every((s) => s.text && s.props.image),
  summary: (project) =>
    !project ? "" : project.scenes.length ? `${project.scenes.length} cảnh, ${project.scenes.filter((s) => s.props.image).length} có ảnh` : "Chưa có cảnh",
  hint(project) {
    if (!project?.scenes.length) return "Thêm ít nhất một cảnh";
    const noText = project.scenes.filter((s) => !s.text).length;
    if (noText) return `${noText} cảnh chưa có lời đọc`;
    const noImage = project.scenes.filter((s) => !s.props.image).length;
    return noImage ? `${noImage} cảnh chưa có ảnh` : "";
  },
  page: () => import("./ImagePage.jsx"),
};
