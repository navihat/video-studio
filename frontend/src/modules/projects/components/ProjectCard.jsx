import { DeleteOutlined } from "@ant-design/icons";
import { Button, Flex, Popconfirm, Tag, Typography, theme } from "antd";
import { Link } from "react-router";

import { formatDate } from "../../../shared/format.js";
import { STATUS } from "../status.js";

/** Four segments, one per workflow step; filled once that step is done. */
function Progress({ done }) {
  const { token } = theme.useToken();
  return (
    <Flex gap={4} aria-hidden="true">
      {done.map((ok, i) => (
        <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: ok ? token.colorSuccess : token.colorBorderSecondary }} />
      ))}
    </Flex>
  );
}

export default function ProjectCard({ project: p, current, onDelete }) {
  const { token } = theme.useToken();
  const status = STATUS[p.status];
  const scenesDone = p.scene_count > 0 && p.images_done === p.scene_count;
  const meta = [
    p.scene_count ? `${p.scene_count} cảnh, ${p.images_done} có ảnh` : "Chưa có cảnh",
    p.has_audio ? "có giọng đọc" : "chưa có giọng đọc",
  ].join(" · ");

  return (
    <article
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 12,
        padding: 20,
        background: token.colorBgContainer,
        border: `1px solid ${current ? token.colorPrimary : token.colorBorderSecondary}`,
        borderRadius: token.borderRadiusLG,
      }}
    >
      <Flex justify="space-between" align="start" gap="small">
        <Typography.Title level={4} style={{ margin: 0, fontSize: 17, textWrap: "balance" }}>
          <Link to={`/images?project=${p.id}`}>{p.title}</Link>
        </Typography.Title>
        <Tag color={status.color} style={{ margin: 0 }}>
          {status.label}
        </Tag>
      </Flex>
      <div>
        <Progress done={[true, scenesDone, p.has_audio, p.status === "done"]} />
        <Typography.Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 13 }}>
          {meta}
        </Typography.Text>
      </div>
      <Flex justify="space-between" align="center" style={{ marginTop: "auto" }}>
        <Typography.Text type="secondary" style={{ fontSize: 13 }}>
          {current ? <Tag color="processing">Đang mở</Tag> : formatDate(p.created_at)}
        </Typography.Text>
        <Flex gap={4}>
          <Popconfirm
            title="Xóa dự án này cùng ảnh và giọng đọc của nó?"
            okText="Xóa"
            cancelText="Giữ lại"
            onConfirm={() => onDelete(p.id)}
          >
            <Button type="text" icon={<DeleteOutlined />} aria-label={`Xóa dự án ${p.title}`} />
          </Popconfirm>
          <Link to={`/images?project=${p.id}`}>
            <Button type={current ? "primary" : "default"}>{current ? "Làm tiếp" : "Mở dự án"}</Button>
          </Link>
        </Flex>
      </Flex>
    </article>
  );
}
