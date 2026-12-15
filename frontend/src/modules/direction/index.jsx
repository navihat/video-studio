import { TeamOutlined } from "@ant-design/icons";

export default {
  path: "direction",
  label: "Nhân vật que",
  icon: <TeamOutlined />,
  group: "tools",
  page: () => import("./DirectionPage.jsx"),
};
