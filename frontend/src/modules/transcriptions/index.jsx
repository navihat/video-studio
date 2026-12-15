import { FileTextOutlined } from "@ant-design/icons";

export default {
  path: "transcriptions",
  label: "Chép lời",
  icon: <FileTextOutlined />,
  group: "tools",
  page: () => import("./TranscriptionPage.jsx"),
};
