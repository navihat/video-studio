import { DeleteOutlined, DownloadOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Input, Progress, Tag, Typography, theme } from "antd";
import { useCallback, useEffect, useState } from "react";

import { formatSeconds } from "../../../shared/format.js";
import { useJobPolling } from "../../../shared/hooks/useJobPolling.js";
import { getImage } from "../api.js";
import { isPending, MAX_PROMPT_CHARS, MAX_TEXT_CHARS } from "../storyboard.js";

const STATUS = {
  queued: { label: "Đang chờ", color: "default" },
  running: { label: "Đang vẽ", color: "processing" },
  done: { label: "Xong", color: "success" },
  failed: { label: "Lỗi", color: "error" },
  cancelled: { label: "Đã hủy", color: "warning" },
};
const THUMB_WIDTH = 108;

/** Counts up from the moment it appears, while the server is drawing this scene. */
function Stopwatch() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return <Typography.Text type="secondary">Đã chờ {formatSeconds(seconds)}</Typography.Text>;
}

/** One scene as a row: the picture as it appears in the video, then what is said and what is drawn. */
export default function SceneCard({ scene, number, busy, onJob, onGenerate, onRemove, onOpen }) {
  const { token } = theme.useToken();
  const { id, job, image } = scene;
  const setJob = useCallback((next) => onJob(id, next), [onJob, id]);
  useJobPolling(job, setJob, getImage);

  const pending = isPending(job);
  const status = STATUS[job?.status] ?? (image ? STATUS.done : { label: "Chưa tạo", color: "default" });

  return (
    <article
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 16,
        padding: 16,
        background: token.colorBgContainer,
        border: `1px solid ${token.colorBorderSecondary}`,
        borderRadius: token.borderRadiusLG,
      }}
    >
      <div style={{ width: THUMB_WIDTH, flex: "none" }}>
        {image ? (
          <Button type="text" onClick={() => onOpen(id)} aria-label={`Xem ảnh cảnh ${number}`} style={{ padding: 0, height: "auto", display: "block" }}>
            <img
              src={image.url}
              alt={`Ảnh cảnh ${number}`}
              style={{ display: "block", width: THUMB_WIDTH, aspectRatio: "9 / 16", objectFit: "cover", borderRadius: token.borderRadius }}
            />
          </Button>
        ) : (
          <Flex
            justify="center"
            align="center"
            style={{
              width: THUMB_WIDTH,
              aspectRatio: "9 / 16",
              border: `1px dashed ${token.colorBorder}`,
              borderRadius: token.borderRadius,
              textAlign: "center",
              padding: 8,
            }}
          >
            <Typography.Text type="secondary">Chưa có ảnh</Typography.Text>
          </Flex>
        )}
      </div>

      <Flex vertical gap={12} style={{ flex: "1 1 320px", minWidth: 0 }}>
        <Flex justify="space-between" align="center" gap="small">
          <Flex gap="small" align="center">
            <Typography.Text strong>Cảnh {number}</Typography.Text>
            <Tag color={status.color} style={{ margin: 0 }}>
              {status.label}
            </Tag>
          </Flex>
          <Flex gap={4}>
            {image && (
              <Button
                type="text"
                icon={<DownloadOutlined />}
                aria-label={`Tải ảnh cảnh ${number}`}
                href={image.url}
                download={`canh-${String(number).padStart(2, "0")}.png`}
              />
            )}
            <Button type="text" icon={<DeleteOutlined />} aria-label={`Xóa cảnh ${number}`} onClick={() => onRemove(scene)} />
          </Flex>
        </Flex>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12 }}>
          <div>
            <label htmlFor={`text-${id}`}>Lời đọc</label>
            <Input.TextArea
              name={`text:${id}`}
              id={`text-${id}`}
              defaultValue={scene.text}
              maxLength={MAX_TEXT_CHARS}
              autoSize={{ minRows: 3, maxRows: 8 }}
              placeholder="Câu người dẫn đọc ở cảnh này…"
            />
          </div>
          <div>
            <label htmlFor={`prompt-${id}`}>Mô tả ảnh</label>
            <Input.TextArea
              name={`prompt:${id}`}
              id={`prompt-${id}`}
              defaultValue={scene.prompt}
              maxLength={MAX_PROMPT_CHARS}
              autoSize={{ minRows: 3, maxRows: 8 }}
              placeholder="Nhân vật, hành động, bối cảnh của cảnh này…"
            />
          </div>
        </div>

        <Flex gap="small" align="center" wrap>
          <Button onClick={() => onGenerate([scene])} disabled={busy} loading={pending}>
            {image ? "Tạo lại ảnh này" : "Tạo ảnh này"}
          </Button>
          {job?.status === "running" && (
            <>
              <Progress percent={Math.round((job.done / job.total) * 100)} status="active" style={{ width: 140, margin: 0 }} />
              <Stopwatch />
            </>
          )}
          {image && !pending && (
            <Typography.Text type="secondary" style={{ fontSize: token.fontSizeSM }}>
              {image.width}×{image.height}
              {image.seed != null && `, seed ${image.seed}`}, tạo trong {formatSeconds(image.elapsed_s)}
            </Typography.Text>
          )}
        </Flex>
        {job?.status === "failed" && <Alert type="error" showIcon message={job.error} />}
      </Flex>
    </article>
  );
}
