import { DownloadOutlined } from "@ant-design/icons";
import { Alert, Button, Flex, Typography, theme } from "antd";

import { formatSeconds } from "../../../shared/format.js";
import { projectFileUrl } from "../../projects/api.js";

/** The video in a 9:16 frame, as it will look on a phone. */
export default function VideoCard({ project }) {
  const { token } = theme.useToken();
  const { output } = project;
  const url = output && projectFileUrl(project.id, output.file);

  return (
    <Flex vertical gap="small" align="center">
      {output && project.status === "draft" && (
        <Alert type="warning" showIcon message="Dự án đã đổi sau lần dựng này" description="Video bên dưới là bản cũ. Hãy nhờ dựng lại." style={{ width: "100%" }} />
      )}
      {!output && project.status === "failed" && (
        <Alert type="error" showIcon message="Dựng video không thành công" description={project.error} style={{ width: "100%" }} />
      )}
      <div
        style={{
          width: 270,
          maxWidth: "100%",
          aspectRatio: "9 / 16",
          overflow: "hidden",
          borderRadius: 28,
          border: `5px solid ${token.colorBorder}`,
          background: output ? "#000" : token.colorFillQuaternary,
        }}
      >
        {output ? (
          <video key={url} controls src={url} style={{ display: "block", width: "100%", height: "100%", objectFit: "contain" }} />
        ) : (
          <Flex justify="center" align="center" style={{ height: "100%", padding: 24, textAlign: "center" }}>
            <Typography.Text type="secondary">Video xuất hiện ở đây sau khi được dựng.</Typography.Text>
          </Flex>
        )}
      </div>
      {output && (
        <>
          <Typography.Text type="secondary">Dài {formatSeconds(output.duration_s)}, 1080×1920</Typography.Text>
          <Button icon={<DownloadOutlined />} href={url} download={`${project.title}.mp4`}>
            Tải video
          </Button>
        </>
      )}
    </Flex>
  );
}
