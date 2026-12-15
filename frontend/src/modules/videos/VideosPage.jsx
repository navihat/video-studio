import { CheckCircleFilled, MinusCircleOutlined } from "@ant-design/icons";
import { Alert, Flex, Skeleton, theme } from "antd";
import { useCallback } from "react";
import { Link, useSearchParams } from "react-router";

import NeedProject from "../../shared/components/NeedProject.jsx";
import PageHeader from "../../shared/components/PageHeader.jsx";
import Panel from "../../shared/components/Panel.jsx";
import { formatSeconds } from "../../shared/format.js";
import { useAsync } from "../../shared/hooks/useAsync.js";
import { getProject } from "../projects/api.js";
import { STATUS } from "../projects/status.js";
import RequestCard from "./components/RequestCard.jsx";
import VideoCard from "./components/VideoCard.jsx";

export default function VideosPage() {
  const [params] = useSearchParams();
  const id = params.get("project");
  return id ? <Videos key={id} id={id} /> : <NeedProject />;
}

function Check({ ok, children, to, linkText }) {
  const { token } = theme.useToken();
  return (
    <Flex gap="small" align="center" wrap>
      {ok ? (
        <CheckCircleFilled aria-label="Đã xong" style={{ color: token.colorSuccess }} />
      ) : (
        <MinusCircleOutlined aria-label="Chưa xong" style={{ color: token.colorTextTertiary }} />
      )}
      <span>{children}</span>
      {!ok && <Link to={to}>{linkText}</Link>}
    </Flex>
  );
}

function Videos({ id }) {
  const load = useCallback(() => getProject(id), [id]);
  const { data: project, error, loading } = useAsync(load);

  if (loading) return <Skeleton active />;
  if (error) return <Alert type="error" showIcon message={error} />;

  const { scenes } = project;
  const withText = scenes.filter((s) => s.text).length;
  const withImage = scenes.filter((s) => s.props.image || s.props.bg).length;

  return (
    <Flex vertical gap="large">
      <PageHeader
        project={project}
        title="Dựng video"
        status={STATUS[project.status]}
        description="Kiểm tra dự án đã đủ nguyên liệu, ghi yêu cầu cho người dựng, rồi xem và tải video khi dựng xong."
      />

      <Flex wrap gap={24} align="start">
        <Flex vertical gap="middle" style={{ flex: "1 1 400px", minWidth: 0 }}>
          <Panel title="Đã sẵn sàng để dựng?">
            <Flex vertical gap="small">
              <Check ok={scenes.length > 0 && withText === scenes.length} to={`/images?project=${id}`} linkText="Soạn lời đọc">
                Lời đọc: {withText} / {scenes.length} cảnh
              </Check>
              <Check ok={scenes.length > 0 && withImage === scenes.length} to={`/images?project=${id}`} linkText="Tạo ảnh">
                Ảnh hoặc nhân vật: {withImage} / {scenes.length} cảnh
              </Check>
              <Check ok={Boolean(project.audio)} to={`/voiceover?project=${id}`} linkText="Tạo giọng đọc">
                Giọng đọc: {project.audio ? `dài ${formatSeconds(project.audio.duration_s)}` : "chưa có hoặc không còn khớp lời"}
              </Check>
            </Flex>
          </Panel>
          <RequestCard project={project} />
        </Flex>
        <div style={{ flex: "0 0 300px", margin: "0 auto" }}>
          <VideoCard project={project} />
        </div>
      </Flex>
    </Flex>
  );
}
