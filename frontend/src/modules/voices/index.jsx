import { UserOutlined } from "@ant-design/icons";

export default {
  path: "voices",
  label: "Giọng của tôi",
  icon: <UserOutlined />,
  group: "tools",
  page: () => import("./VoicesPage.jsx"),
};
