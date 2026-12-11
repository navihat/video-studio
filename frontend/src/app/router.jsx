import { Skeleton } from "antd";
import { createBrowserRouter, Navigate } from "react-router";

import AppLayout from "./AppLayout.jsx";
import { defaultPath, modules } from "./modules.js";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    HydrateFallback: () => <Skeleton active style={{ padding: 24 }} />,
    children: [
      { index: true, element: <Navigate to={defaultPath} replace /> },
      // Each page is its own chunk, loaded when first visited.
      ...modules.map((m) => ({
        path: m.path,
        lazy: async () => ({ Component: (await m.page()).default }),
      })),
      { path: "*", element: <Navigate to={defaultPath} replace /> },
    ],
  },
]);
