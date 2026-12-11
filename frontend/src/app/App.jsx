import { ConfigProvider, theme } from "antd";
import viVN from "antd/locale/vi_VN";
import { RouterProvider } from "react-router";

import { useColorScheme } from "../shared/hooks/useColorScheme.js";
import { router } from "./router.jsx";

const ACCENT = { light: "#0b6b6f", dark: "#5cc4c0" };

export default function App() {
  const scheme = useColorScheme();
  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        algorithm: scheme === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: { colorPrimary: ACCENT[scheme], colorLink: ACCENT[scheme], borderRadius: 8 },
      }}
    >
      <RouterProvider router={router} />
    </ConfigProvider>
  );
}
