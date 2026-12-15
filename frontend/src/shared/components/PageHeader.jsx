import { Flex, Tag, Typography } from "antd";
import { Link } from "react-router";

/** Title of a workflow step, with the project it belongs to above it. */
export default function PageHeader({ project, title, description, status }) {
  return (
    <header>
      <Typography.Text type="secondary">
        <Link to="/projects">Dự án</Link> / {project.title}
      </Typography.Text>
      <Flex align="center" gap="small" wrap style={{ margin: "4px 0 8px" }}>
        <Typography.Title level={2} style={{ margin: 0, textWrap: "balance" }}>
          {title}
        </Typography.Title>
        {status && <Tag color={status.color}>{status.label}</Tag>}
      </Flex>
      {description && (
        <Typography.Paragraph type="secondary" style={{ margin: 0, maxWidth: 680 }}>
          {description}
        </Typography.Paragraph>
      )}
    </header>
  );
}
