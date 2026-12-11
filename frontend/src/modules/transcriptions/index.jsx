import { FileTextOutlined } from "@ant-design/icons";

export default {
  path: "transcriptions",
  label: "Chép lời",
  icon: <FileTextOutlined />,
  page: () => import("./TranscriptionPage.jsx"),
};
