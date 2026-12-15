import { CheckOutlined } from "@ant-design/icons";
import { Button, Flex, Layout, Menu, Select, Skeleton, Typography, theme } from "antd";
import { Suspense, useCallback, useEffect, useRef } from "react";
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";

import HealthStatus from "../modules/health/HealthStatus.jsx";
import { getProject, listProjects } from "../modules/projects/api.js";
import { getCurrentProject, setCurrentProject } from "../shared/currentProject.js";
import { useAsync } from "../shared/hooks/useAsync.js";
import { useColorScheme } from "../shared/hooks/useColorScheme.js";
import { modules } from "./modules.js";

const { Sider, Content } = Layout;
const REFRESH_MS = 5000;
const PAGE_WIDTH = 1040;

const steps = modules.filter((m) => m.group === "workflow").sort((a, b) => a.step - b.step);
const tools = modules.filter((m) => m.group === "tools");
const stepLink = (m, id) => (m.step === 1 || !id ? `/${m.path}` : `/${m.path}?project=${id}`);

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

function StepBadge({ number, done, active }) {
  const { token } = theme.useToken();
  const base = {
    flex: "none",
    boxSizing: "border-box",
    width: 24,
    height: 24,
    borderRadius: "50%",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 12,
    fontWeight: 600,
    fontVariantNumeric: "tabular-nums",
  };
  if (done) {
    return (
      <span role="img" aria-label="Đã xong" style={{ ...base, background: token.colorSuccess, color: token.colorTextLightSolid }}>
        <CheckOutlined />
      </span>
    );
  }
  if (active) return <span style={{ ...base, background: token.colorPrimary, color: token.colorTextLightSolid }}>{number}</span>;
  return <span style={{ ...base, border: `1.5px solid ${token.colorBorder}`, color: token.colorTextSecondary }}>{number}</span>;
}

/** The steps of making a video, each with a line of progress. Later steps wait for a project. */
function Stepper({ id, project, activePath }) {
  const { token } = theme.useToken();
  return (
    <nav aria-label="Quy trình làm video">
      <ol style={{ listStyle: "none", margin: 0, padding: "0 12px" }}>
        {steps.map((m, i) => {
          const enabled = m.step === 1 || Boolean(id);
          const active = activePath === m.path;
          const done = Boolean(m.isDone(project));
          const inner = (
            <>
              <StepBadge number={m.step} done={done} active={active} />
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontWeight: active ? 600 : 500, color: token.colorText }}>{m.label}</span>
                <span
                  style={{
                    display: "block",
                    fontSize: 12,
                    color: token.colorTextSecondary,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {enabled ? m.summary(project) : "Chọn dự án trước"}
                </span>
              </span>
            </>
          );
          const style = {
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
            padding: "10px 12px",
            borderRadius: token.borderRadiusLG,
            background: active ? `color-mix(in srgb, ${token.colorPrimary} 12%, ${token.colorBgContainer})` : "transparent",
          };
          return (
            <li key={m.path} style={{ position: "relative", opacity: enabled ? 1 : 0.55 }}>
              {enabled ? (
                <Link to={stepLink(m, id)} aria-current={active ? "step" : undefined} style={style}>
                  {inner}
                </Link>
              ) : (
                <div aria-disabled="true" style={style}>
                  {inner}
                </div>
              )}
              {i < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: 23,
                    top: 38,
                    bottom: -8,
                    width: 2,
                    background: done ? token.colorSuccess : token.colorBorderSecondary,
                  }}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Back and next for the step on screen, with what is still missing before moving on. */
function StepFooter({ index, id, project }) {
  const { token } = theme.useToken();
  const navigate = useNavigate();
  const current = steps[index];
  const prev = steps[index - 1];
  const next = steps[index + 1];
  const done = Boolean(current.isDone(project));
  const hint = !done && project ? current.hint?.(project) : "";

  return (
    <div
      style={{
        position: "sticky",
        bottom: 0,
        zIndex: 10,
        margin: "32px -24px -32px",
        padding: "12px 24px",
        background: token.colorBgContainer,
        borderTop: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <Flex justify="space-between" align="center" gap="small" wrap style={{ maxWidth: PAGE_WIDTH, margin: "0 auto" }}>
        <Flex gap="middle" align="center" wrap>
          <Button onClick={() => navigate(stepLink(prev, id))}>← {prev.label}</Button>
          <Typography.Text type="secondary">
            Bước {current.step} / {steps.length}
            {hint && <>. Còn thiếu: {hint.charAt(0).toLowerCase() + hint.slice(1)}</>}
          </Typography.Text>
        </Flex>
        {next && (
          <Button type={done ? "primary" : "default"} onClick={() => navigate(stepLink(next, id))}>
            Tiếp theo: {next.label} →
          </Button>
        )}
      </Flex>
    </div>
  );
}

/** The project the steps work on, kept fresh while its steps change it. */
function useCurrentProject() {
  const [params] = useSearchParams();
  const { pathname, search } = useLocation();
  const fromUrl = params.get("project");
  const id = fromUrl ?? getCurrentProject();
  useEffect(() => {
    if (fromUrl) setCurrentProject(fromUrl);
  }, [fromUrl]);

  const load = useCallback(() => (id ? getProject(id) : Promise.resolve(null)), [id]);
  const { data: project, reload } = useAsync(load);
  const { data: projects, reload: reloadList } = useAsync(listProjects);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else {
      reload();
      reloadList();
    }
  }, [pathname, search, reload, reloadList]);
  useEffect(() => {
    const timer = setInterval(() => {
      reload();
      reloadList();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload, reloadList]);

  return { id, project, projects };
}

export default function AppLayout() {
  const { token } = theme.useToken();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const scheme = useColorScheme();
  const { id, project, projects } = useCurrentProject();

  // Antd styles components only; the page behind them follows the theme too.
  useEffect(() => {
    document.body.style.background = token.colorBgLayout;
    document.documentElement.style.colorScheme = scheme;
  }, [token.colorBgLayout, scheme]);

  const activePath = pathname.split("/")[1];
  const stepIndex = steps.findIndex((m) => m.path === activePath);
  // Switching project keeps the step you are on; from step 1 or a tool it opens the first working step.
  const onStep = steps[stepIndex] && stepIndex > 0 ? steps[stepIndex] : steps[1];
  const toolItems = tools.map((m) => ({ key: `/${m.path}`, icon: m.icon, label: <Link to={`/${m.path}`}>{m.label}</Link> }));

  return (
    <Layout style={{ minHeight: "100%" }}>
      <Sider
        breakpoint="md"
        collapsedWidth={0}
        zeroWidthTriggerStyle={{ top: 8 }}
        width={272}
        theme="light"
        style={{
          position: "sticky",
          top: 0,
          height: "100vh",
          overflow: "auto",
          background: token.colorBgContainer,
          borderRight: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <Flex vertical style={{ minHeight: "100%" }}>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 10, padding: "20px 24px 16px", color: token.colorText }}>
            <BrandMark color={token.colorPrimary} />
            <Typography.Text strong style={{ fontSize: 18 }}>
              Xưởng video
            </Typography.Text>
          </Link>

          <div style={{ padding: "0 24px 16px" }}>
            <label htmlFor="current-project" style={{ fontSize: 12, color: token.colorTextSecondary }}>
              Dự án đang làm
            </label>
            <Select
              id="current-project"
              style={{ width: "100%" }}
              placeholder="Chọn dự án"
              value={projects?.some((p) => p.id === id) ? id : undefined}
              options={(projects ?? []).map((p) => ({ value: p.id, label: p.title }))}
              notFoundContent="Chưa có dự án. Tạo ở bước 1."
              onChange={(next) => navigate(`/${onStep.path}?project=${next}`)}
            />
          </div>

          <Stepper id={id} project={project} activePath={activePath} />

          <Typography.Text type="secondary" style={{ display: "block", fontSize: 12, padding: "20px 24px 4px" }}>
            Công cụ lẻ
          </Typography.Text>
          <Menu
            mode="inline"
            selectedKeys={[`/${activePath}`]}
            items={toolItems}
            style={{ borderInlineEnd: 0, background: "transparent", padding: "0 12px" }}
          />

          <div style={{ marginTop: "auto", padding: 24 }}>
            <HealthStatus />
            <Typography.Paragraph type="secondary" style={{ margin: "8px 0 0", fontSize: 12 }}>
              Chạy hoàn toàn trên máy bạn. Audio được gắn watermark giọng AI.
            </Typography.Paragraph>
          </div>
        </Flex>
      </Sider>

      <Content style={{ padding: "32px 24px", display: "flex", flexDirection: "column", minWidth: 0 }}>
        <main
          className="page"
          style={{ width: "100%", maxWidth: stepIndex >= 0 ? PAGE_WIDTH : 760, margin: "0 auto", flex: 1 }}
        >
          <Suspense fallback={<Skeleton active />}>
            <Outlet />
          </Suspense>
        </main>
        {stepIndex > 0 && id && <StepFooter index={stepIndex} id={id} project={project} />}
      </Content>
    </Layout>
  );
}
