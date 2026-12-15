import { ConfigProvider, theme } from "antd";
import viVN from "antd/locale/vi_VN";
import { RouterProvider } from "react-router";

import { useColorScheme } from "../shared/hooks/useColorScheme.js";
import { router } from "./router.jsx";

const ACCENT = { light: "#0b6b6f", dark: "#5cc4c0" };

// Neutrals lean toward the accent so panels and page read as one family in both schemes.
const SURFACE = {
  light: { layout: "#f1f5f5", border: "#dbe4e3" },
  dark: { layout: "#0b1112", container: "#121a1b", elevated: "#172123", border: "#243230", onAccent: "#0b1112" },
};

export default function App() {
  const scheme = useColorScheme();
  const surface = SURFACE[scheme];
  return (
    <ConfigProvider
      locale={viVN}
      theme={{
        algorithm: scheme === "dark" ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: ACCENT[scheme],
          colorLink: ACCENT[scheme],
          borderRadius: 8,
          borderRadiusLG: 12,
          colorBgLayout: surface.layout,
          colorBorderSecondary: surface.border,
          ...(scheme === "dark" && {
            colorBgContainer: surface.container,
            colorBgElevated: surface.elevated,
            // Text on a light accent must be dark to stay readable.
            colorTextLightSolid: surface.onAccent,
          }),
        },
      }}
    >
      <RouterProvider router={router} />
    </ConfigProvider>
  );
}
