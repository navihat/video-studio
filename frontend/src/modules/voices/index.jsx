import { UserOutlined } from "@ant-design/icons";

export default {
  path: "voices",
  label: "Giọng của tôi",
  icon: <UserOutlined />,
  page: () => import("./VoicesPage.jsx"),
};
