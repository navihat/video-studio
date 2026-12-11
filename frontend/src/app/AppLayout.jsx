import { Layout, Menu, Skeleton, Typography, theme } from "antd";
import { Suspense, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router";

import HealthStatus from "../modules/health/HealthStatus.jsx";
import { useColorScheme } from "../shared/hooks/useColorScheme.js";
import { modules } from "./modules.js";

const { Sider, Content } = Layout;

function BrandMark({ color }) {
  const heights = [8, 16, 22, 12, 6];
  return (
    <svg width="26" height="24" viewBox="0 0 26 24" aria-hidden="true">
      {heights.map((h, i) => (
        <rect key={i} x={i * 5.5} y={(24 - h) / 2} width="3" height={h} rx="1.5" fill={color} />
      ))}
    </svg>
  );
}

export default function AppLayout() {
  const { token } = theme.useToken();
  const { pathname } = useLocation();
  const scheme = useColorScheme();

  // Antd styles components only; the page behind them follows the theme too.
  useEffect(() => {
    document.body.style.background = token.colorBgLayout;
    document.documentElement.style.colorScheme = scheme;
  }, [token.colorBgLayout, scheme]);

  const items = modules.map((m) => ({ key: `/${m.path}`, icon: m.icon, label: <Link to={`/${m.path}`}>{m.label}</Link> }));

  return (
    <Layout style={{ minHeight: "100%" }}>
      <Sider breakpoint="md" collapsedWidth={0} zeroWidthTriggerStyle={{ top: 8 }} width={240} theme="light" style={{ borderRight: `1px solid ${token.colorBorderSecondary}` }}>
        <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, padding: 20, color: token.colorText }}>
          <BrandMark color={token.colorPrimary} />
          <Typography.Text strong style={{ fontSize: 18 }}>
            Xưởng video
          </Typography.Text>
        </Link>
        <Menu mode="inline" selectedKeys={[`/${pathname.split("/")[1]}`]} items={items} style={{ borderInlineEnd: 0 }} />
        <div style={{ padding: 20 }}>
          <HealthStatus />
          <Typography.Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>
            Chạy hoàn toàn trên máy bạn. Audio được gắn watermark giọng AI.
          </Typography.Paragraph>
        </div>
      </Sider>
      <Content style={{ padding: "32px 24px" }}>
        <main className="page" style={{ maxWidth: 760, margin: "0 auto" }}>
          <Suspense fallback={<Skeleton active />}>
            <Outlet />
          </Suspense>
        </main>
      </Content>
    </Layout>
  );
}
