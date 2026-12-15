import { Flex, Typography, theme } from "antd";

/** A bordered section. The title sits inside it, so there is no separate header bar. */
export default function Panel({ title, description, extra, children, style }) {
  const { token } = theme.useToken();
  return (
    <section
      style={{
        background: token.colorBgContainer,
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: token.borderRadiusLG,
        padding: 20,
        ...style,
      }}
    >
      {(title || extra) && (
        <Flex justify="space-between" align="start" gap="small" wrap style={{ marginBottom: 16 }}>
          <div>
            <Typography.Title level={4} style={{ margin: 0, fontSize: 16 }}>
              {title}
            </Typography.Title>
            {description && <Typography.Text type="secondary">{description}</Typography.Text>}
          </div>
          {extra}
        </Flex>
      )}
      {children}
    </section>
  );
}
